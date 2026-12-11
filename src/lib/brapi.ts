import { supabase } from './supabase';

export interface BrapiQuote {
  symbol: string;
  shortName: string;
  longName?: string;
  currency: string;
  regularMarketPrice: number;
  regularMarketChangePercent: number;
}

export interface BrapiResponse {
  results?: BrapiQuote[];
  error?: boolean;
  message?: string;
}

const BRAPI_TOKEN = import.meta.env.VITE_BRAPI_TOKEN;
const BASE_URL = 'https://brapi.dev/api/quote';

// Cache em memória + localStorage para evitar tempestade de requisições e HTTP 429
const memoryQuoteCache = new Map<string, { quote: BrapiQuote; timestamp: number }>();
const CLIENT_CACHE_TTL_MS = 1000 * 60 * 15; // 15 minutos
const LOCAL_STORAGE_KEY = 'afic_brapi_quotes_v1';
const EDGE_COOLDOWN_KEY = 'afic_brapi_edge_disabled_until';
const RATE_LIMIT_COOLDOWN_KEY = 'afic_brapi_429_until';
const EDGE_COOLDOWN_MS = 1000 * 60 * 30; // 30 min sem insistir se Edge Function não estiver publicada
const RATE_LIMIT_COOLDOWN_MS = 1000 * 60 * 10; // 10 min de pausa após 429

// Apenas tickers da B3 (terminam com dígito, ex: ITUB4, BTLG11, BOVA11) existem na Brapi
const isB3Ticker = (ticker: string) => /^[A-Z]{4}\d{1,2}[A-Z]?$/.test(ticker);

function hydrateLocalCache() {
  if (memoryQuoteCache.size > 0 || typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, { quote: BrapiQuote; timestamp: number }>;
    const now = Date.now();
    for (const [k, v] of Object.entries(parsed)) {
      if (v?.quote && now - v.timestamp < CLIENT_CACHE_TTL_MS) {
        memoryQuoteCache.set(k, v);
      }
    }
  } catch {
    // ignore storage errors
  }
}

function persistLocalCache() {
  if (typeof window === 'undefined') return;
  try {
    const obj: Record<string, { quote: BrapiQuote; timestamp: number }> = {};
    for (const [k, v] of memoryQuoteCache.entries()) {
      obj[k] = v;
    }
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(obj));
  } catch {
    // ignore quota errors
  }
}

function isCoolingDown(storageKey: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const until = Number(window.sessionStorage.getItem(storageKey) || '0');
    return Date.now() < until;
  } catch {
    return false;
  }
}

function setCooldown(storageKey: string, durationMs: number) {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(storageKey, String(Date.now() + durationMs));
  } catch {
    // ignore
  }
}

/**
 * Busca cotações de múltiplos ativos com estratégia de resiliência multicamadas:
 * 1. Cache local (memória + localStorage por 15 minutos)
 * 2. Tabela 'stock_quotes_cache' no Supabase (rápida, sem CORS e sem rate-limit)
 * 3. Edge Function 'brapi-proxy' (com circuit-breaker caso não esteja publicada)
 * 4. Fallback final direto à Brapi apenas para tickers B3, sequencial com circuit-breaker 429
 */
export const fetchMultipleQuotes = async (tickers: string[]): Promise<BrapiQuote[]> => {
  if (!tickers || tickers.length === 0) return [];

  hydrateLocalCache();

  const normalized = [...new Set(tickers.map((t) => t.trim().toUpperCase()))].filter(Boolean);
  const now = Date.now();
  const missingTickers: string[] = [];
  const resolvedQuotes: BrapiQuote[] = [];

  // 1. Verificar cache local
  for (const ticker of normalized) {
    const cached = memoryQuoteCache.get(ticker);
    if (cached && now - cached.timestamp < CLIENT_CACHE_TTL_MS) {
      resolvedQuotes.push(cached.quote);
    } else {
      missingTickers.push(ticker);
    }
  }

  if (missingTickers.length === 0) {
    return resolvedQuotes;
  }

  // 2. Ler diretamente da tabela de cache no PostgreSQL (evita chamadas externas desnecessárias)
  try {
    const { data: dbRows, error: dbErr } = await supabase
      .from('stock_quotes_cache')
      .select('ticker, price, change_percent, short_name')
      .in('ticker', missingTickers);

    if (!dbErr && dbRows && dbRows.length > 0) {
      for (const row of dbRows) {
        if (Number(row.price) > 0) {
          const fallbackQuote: BrapiQuote = {
            symbol: row.ticker,
            shortName: row.short_name || row.ticker,
            currency: 'BRL',
            regularMarketPrice: Number(row.price),
            regularMarketChangePercent: Number(row.change_percent || 0),
          };
          memoryQuoteCache.set(row.ticker, { quote: fallbackQuote, timestamp: now });
          resolvedQuotes.push(fallbackQuote);
        }
      }
      persistLocalCache();
    }
  } catch {
    // Tabela opcional; segue para próximo fallback
  }

  const afterDbMissing = normalized.filter((t) => !resolvedQuotes.some((r) => r.symbol === t) && isB3Ticker(t));
  if (afterDbMissing.length === 0) {
    return resolvedQuotes;
  }

  // 3. Tentar via Supabase Edge Function 'brapi-proxy' (respeitando circuit-breaker)
  if (!isCoolingDown(EDGE_COOLDOWN_KEY)) {
    try {
      const { data, error } = await supabase.functions.invoke('brapi-proxy', {
        body: { tickers: afterDbMissing },
      });

      if (error) {
        setCooldown(EDGE_COOLDOWN_KEY, EDGE_COOLDOWN_MS);
      } else if (data?.quotes && typeof data.quotes === 'object') {
        const edgeQuotes = Object.values(data.quotes) as BrapiQuote[];
        for (const q of edgeQuotes) {
          if (q?.symbol && typeof q.regularMarketPrice === 'number') {
            memoryQuoteCache.set(q.symbol, { quote: q, timestamp: now });
            resolvedQuotes.push(q);
          }
        }
        persistLocalCache();
      }
    } catch {
      setCooldown(EDGE_COOLDOWN_KEY, EDGE_COOLDOWN_MS);
    }
  }

  // 4. Fallback final: chamada direta à Brapi (somente B3 e respeitando circuit-breaker 429)
  const stillMissing = normalized.filter((t) => !resolvedQuotes.some((r) => r.symbol === t) && isB3Ticker(t));
  if (stillMissing.length > 0 && BRAPI_TOKEN && !isCoolingDown(RATE_LIMIT_COOLDOWN_KEY)) {
    for (const ticker of stillMissing) {
      if (isCoolingDown(RATE_LIMIT_COOLDOWN_KEY)) break;
      try {
        const response = await fetch(`${BASE_URL}/${encodeURIComponent(ticker)}?token=${BRAPI_TOKEN}`);
        if (response.status === 429) {
          setCooldown(RATE_LIMIT_COOLDOWN_KEY, RATE_LIMIT_COOLDOWN_MS);
          break;
        }
        if (!response.ok) continue;
        const data: BrapiResponse = await response.json();
        if (!data.results || data.results.length === 0) continue;

        const q = data.results[0];
        const quoteObj: BrapiQuote = {
          symbol: ticker,
          shortName: q.shortName || ticker,
          longName: q.longName,
          currency: q.currency || 'BRL',
          regularMarketPrice: q.regularMarketPrice || 0,
          regularMarketChangePercent: q.regularMarketChangePercent || 0,
        };
        memoryQuoteCache.set(ticker, { quote: quoteObj, timestamp: now });
        resolvedQuotes.push(quoteObj);
      } catch {
        // Silencioso para não poluir console em modo offline
      }
    }
    persistLocalCache();
  }

  return resolvedQuotes;
};

/**
 * Busca cotação de um único ativo com cache e fallback
 */
export const fetchAssetQuote = async (ticker: string): Promise<BrapiQuote | null> => {
  if (!ticker) return null;
  const quotes = await fetchMultipleQuotes([ticker]);
  return quotes[0] || null;
};
