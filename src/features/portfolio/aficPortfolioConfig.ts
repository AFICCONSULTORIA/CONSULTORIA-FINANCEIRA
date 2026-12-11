export type AssetCategory = 'Renda Fixa' | 'Ações' | 'Internacional' | 'FIIs' | 'Cripto';

export interface RecommendedAsset {
  id: string;
  ticker: string;
  name: string;
  category: AssetCategory;
  sector?: string;
  /** Nota do ativo dentro da classe (base do cálculo proporcional de peso) */
  note?: number;
  /** Peso percentual dentro da própria classe (0 a 100) */
  classWeight?: number;
  currentPrice: number;
  maxPrice: number;
  dy: number; // Dividend Yield %
  plPvP: string; // Indexador, P/L ou P/VP
  targetWeight: number; // Peso Alvo na carteira total (%)
  riskLevel: 'Baixo' | 'Médio' | 'Alto';
  status: 'COMPRAR' | 'AGUARDAR' | 'MANTER';
  thesis: string;
  highlights?: string[];
}

export interface ClassAllocationTarget {
  category: AssetCategory;
  label: string;
  weight: number; // % na carteira (soma = 100)
}

export interface PortfolioProfile {
  id: 'conservador' | 'moderado' | 'arrojado';
  name: string;
  badge: string;
  badgeBg: string;
  badgeColor: string;
  description: string;
  classTargets: ClassAllocationTarget[];
  assets: RecommendedAsset[];
}

interface BaseAssetSeed {
  key: string;
  ticker: string;
  name: string;
  category: AssetCategory;
  sector: string;
  /** Nota dentro da classe (peso = nota / soma das notas da classe) */
  note: number;
  currentPrice: number;
  maxPrice: number;
  dy: number;
  plPvP: string;
  riskLevel: 'Baixo' | 'Médio' | 'Alto';
  thesis: string;
}

/**
 * Universo oficial de ativos da Carteira Recomendada AFIC.
 * Metodologia de pesos proporcionais por nota dentro de cada classe.
 * - Ações Brasil: 13 ativos ativos (soma das notas = 41; PRIO3 fora por ora)
 * - Internacional (ETFs UCITS): 5 ativos (soma das notas = 7; IGLN para ouro UCITS)
 * - Fundos Imobiliários: 6 FIIs de tijolo (soma das notas = 22)
 * - Renda Fixa: 3 indexadores (40% IPCA+, 30% CDI, 30% Prefixado → notas 4, 3, 3)
 * - Criptoativos: BTC (nota 2) + ETH (nota 1) → 2/3 e 1/3 da classe
 */
const AFIC_ASSET_UNIVERSE: BaseAssetSeed[] = [
  // ── Renda Fixa (40% IPCA+ | 30% CDI | 30% Prefixado) ──
  {
    key: 'rf_ipca',
    ticker: 'IPCA+',
    name: 'Títulos Atrelados ao IPCA',
    category: 'Renda Fixa',
    sector: 'Inflação (IPCA+)',
    note: 4,
    currentPrice: 1000,
    maxPrice: 0,
    dy: 6.5,
    plPvP: 'IPCA + juros reais',
    riskLevel: 'Baixo',
    thesis: 'Emissores de primeira linha com prêmio de crédito moderado. Proteção real contra a inflação no longo prazo.',
  },
  {
    key: 'rf_cdi',
    ticker: 'PÓS-CDI',
    name: 'Títulos Pós-Fixados (CDI)',
    category: 'Renda Fixa',
    sector: 'Liquidez & CDI',
    note: 3,
    currentPrice: 1000,
    maxPrice: 0,
    dy: 10.5,
    plPvP: '100%+ CDI',
    riskLevel: 'Baixo',
    thesis: 'Emissores de primeira linha atrelados ao CDI. Estabilidade de caixa e oportunidade para rebalanceamentos.',
  },
  {
    key: 'rf_pre',
    ticker: 'PREFIXADO',
    name: 'Títulos Prefixados',
    category: 'Renda Fixa',
    sector: 'Taxa Prefixada',
    note: 3,
    currentPrice: 1000,
    maxPrice: 0,
    dy: 12.0,
    plPvP: 'Taxa fixa a.a.',
    riskLevel: 'Médio',
    thesis: 'Emissores de primeira linha com taxa travada para capturar fechamento da curva de juros.',
  },

  // ── Ações Brasil (13 ativos · soma das notas = 41) ──
  {
    key: 'ac_egie3',
    ticker: 'EGIE3',
    name: 'Engie Brasil',
    category: 'Ações',
    sector: 'Energia elétrica',
    note: 5,
    currentPrice: 41.5,
    maxPrice: 46.0,
    dy: 7.4,
    plPvP: 'Nota 5 • Energia',
    riskLevel: 'Baixo',
    thesis: 'Maior geradora privada de energia limpa do país, receitas previsíveis indexadas à inflação e histórico consistente de dividendos.',
  },
  {
    key: 'ac_alup11',
    ticker: 'ALUP11',
    name: 'Alupar',
    category: 'Ações',
    sector: 'Energia elétrica',
    note: 4,
    currentPrice: 30.2,
    maxPrice: 34.0,
    dy: 6.2,
    plPvP: 'Nota 4 • Transmissão',
    riskLevel: 'Baixo',
    thesis: 'Foco em transmissão de energia com contratos longos de RAP reajustados pela inflação e disciplina de capital.',
  },
  {
    key: 'ac_pssa3',
    ticker: 'PSSA3',
    name: 'Porto',
    category: 'Ações',
    sector: 'Seguradoras',
    note: 4,
    currentPrice: 36.8,
    maxPrice: 42.0,
    dy: 5.8,
    plPvP: 'Nota 4 • Seguros',
    riskLevel: 'Baixo',
    thesis: 'Liderança em seguros, ecossistema diversificado (Saúde, Bank, Serviços) e forte geração de caixa financeiro.',
  },
  {
    key: 'ac_sapr4',
    ticker: 'SAPR4',
    name: 'Sanepar',
    category: 'Ações',
    sector: 'Saneamento',
    note: 4,
    currentPrice: 5.9,
    maxPrice: 6.8,
    dy: 7.5,
    plPvP: 'Nota 4 • Saneamento',
    riskLevel: 'Médio',
    thesis: 'Serviço essencial regulado com margens elevadas, valuations descontados e fluxo previsível de proventos.',
  },
  {
    key: 'ac_bbas3',
    ticker: 'BBAS3',
    name: 'Banco do Brasil',
    category: 'Ações',
    sector: 'Bancos',
    note: 3,
    currentPrice: 28.5,
    maxPrice: 33.0,
    dy: 9.8,
    plPvP: 'Nota 3 • Bancos',
    riskLevel: 'Médio',
    thesis: 'Forte carteira de agronegócio, ROE elevado e múltiplos atrativos com distribuição recorrente de dividendos.',
  },
  {
    key: 'ac_itub4',
    ticker: 'ITUB4',
    name: 'Itaú Unibanco',
    category: 'Ações',
    sector: 'Bancos',
    note: 3,
    currentPrice: 34.0,
    maxPrice: 39.0,
    dy: 7.2,
    plPvP: 'Nota 3 • Bancos',
    riskLevel: 'Baixo',
    thesis: 'Referência em rentabilidade e qualidade de crédito no setor bancário latino-americano.',
  },
  {
    key: 'ac_bbdc4',
    ticker: 'BBDC4',
    name: 'Bradesco',
    category: 'Ações',
    sector: 'Bancos',
    note: 3,
    currentPrice: 14.2,
    maxPrice: 17.5,
    dy: 7.8,
    plPvP: 'Nota 3 • Bancos',
    riskLevel: 'Médio',
    thesis: 'Banco tradicional com operação seguradora robusta e tese de recuperação gradual de rentabilidade.',
  },
  {
    key: 'ac_cpfe3',
    ticker: 'CPFE3',
    name: 'CPFL Energia',
    category: 'Ações',
    sector: 'Energia elétrica',
    note: 3,
    currentPrice: 34.5,
    maxPrice: 39.0,
    dy: 8.6,
    plPvP: 'Nota 3 • Energia',
    riskLevel: 'Baixo',
    thesis: 'Distribuição e geração de energia com alta eficiência operacional e payout consistente.',
  },
  {
    key: 'ac_sbsp3',
    ticker: 'SBSP3',
    name: 'Sabesp',
    category: 'Ações',
    sector: 'Saneamento',
    note: 3,
    currentPrice: 88.0,
    maxPrice: 98.0,
    dy: 3.4,
    plPvP: 'Nota 3 • Saneamento',
    riskLevel: 'Médio',
    thesis: 'Maior empresa de saneamento da América Latina, com agenda de eficiência pós-privatização.',
  },
  {
    key: 'ac_vivt3',
    ticker: 'VIVT3',
    name: 'Vivo (Telefônica Brasil)',
    category: 'Ações',
    sector: 'Telecomunicações',
    note: 3,
    currentPrice: 52.0,
    maxPrice: 58.0,
    dy: 7.5,
    plPvP: 'Nota 3 • Telecom',
    riskLevel: 'Baixo',
    thesis: 'Líder em fibra óptica e telefonia móvel pós-paga, com forte geração de caixa livre.',
  },
  {
    key: 'ac_klbn11',
    ticker: 'KLBN11',
    name: 'Klabin',
    category: 'Ações',
    sector: 'Papel e celulose',
    note: 3,
    currentPrice: 21.5,
    maxPrice: 25.0,
    dy: 6.4,
    plPvP: 'Nota 3 • Papel/Celulose',
    riskLevel: 'Médio',
    thesis: 'Receita parcialmente dolarizada, integração florestal e líder em embalagens sustentáveis.',
  },
  {
    key: 'ac_bbse3',
    ticker: 'BBSE3',
    name: 'BB Seguridade',
    category: 'Ações',
    sector: 'Seguradoras',
    note: 2,
    currentPrice: 35.5,
    maxPrice: 40.0,
    dy: 9.6,
    plPvP: 'Nota 2 • Seguros',
    riskLevel: 'Baixo',
    thesis: 'Modelo asset-light com margens elevadas e forte distribuição de dividendos via canal bancário.',
  },
  {
    key: 'ac_vale3',
    ticker: 'VALE3',
    name: 'Vale',
    category: 'Ações',
    sector: 'Mineração',
    note: 1,
    currentPrice: 60.0,
    maxPrice: 72.0,
    dy: 8.5,
    plPvP: 'Nota 1 • Mineração',
    riskLevel: 'Alto',
    thesis: 'Exposição global ao minério de ferro de alta qualidade com proteção cambial natural.',
  },

  // ── Internacional — ETFs UCITS (5 ativos · soma das notas = 7) ──
  {
    key: 'int_iucs',
    ticker: 'IUCS',
    name: 'ETF Consumo Básico S&P 500 (UCITS)',
    category: 'Internacional',
    sector: 'Consumo Básico EUA',
    note: 2,
    currentPrice: 78.0,
    maxPrice: 0,
    dy: 0,
    plPvP: 'Nota 2 • UCITS Acum.',
    riskLevel: 'Médio',
    thesis: 'Exposição defensiva às maiores empresas de consumo básico dos EUA com eficiência tributária irlandesa (UCITS).',
  },
  {
    key: 'int_vfea',
    ticker: 'VFEA',
    name: 'ETF Mercados Emergentes (UCITS)',
    category: 'Internacional',
    sector: 'Emergentes Globais',
    note: 2,
    currentPrice: 62.0,
    maxPrice: 0,
    dy: 0,
    plPvP: 'Nota 2 • UCITS Acum.',
    riskLevel: 'Alto',
    thesis: 'Diversificação em economias emergentes (Ásia, América Latina e Europa Emergente) em estrutura de acumulação.',
  },
  {
    key: 'int_spxs',
    ticker: 'SPXS',
    name: 'ETF S&P 500 (UCITS)',
    category: 'Internacional',
    sector: 'S&P 500',
    note: 1,
    currentPrice: 1050.0,
    maxPrice: 0,
    dy: 0,
    plPvP: 'Nota 1 • UCITS Acum.',
    riskLevel: 'Médio',
    thesis: 'Acesso às 500 maiores empresas americanas com reinvestimento automático de dividendos.',
  },
  {
    key: 'int_wsml',
    ticker: 'WSML',
    name: 'ETF Small Caps Globais (UCITS)',
    category: 'Internacional',
    sector: 'Small Caps Globais',
    note: 1,
    currentPrice: 7.8,
    maxPrice: 0,
    dy: 0,
    plPvP: 'Nota 1 • UCITS Acum.',
    riskLevel: 'Alto',
    thesis: 'Prêmio de crescimento de empresas de menor capitalização em mercados desenvolvidos.',
  },
  {
    key: 'int_igln',
    ticker: 'IGLN',
    name: 'iShares Physical Gold (UCITS)',
    category: 'Internacional',
    sector: 'Ouro Físico',
    note: 1,
    currentPrice: 52.0,
    maxPrice: 0,
    dy: 0,
    plPvP: 'Nota 1 • UCITS Ouro',
    riskLevel: 'Médio',
    thesis: 'Reserva de valor descorrelacionada lastreada em ouro físico, em estrutura UCITS (substituto irlandês do IAU).',
  },

  // ── Fundos Imobiliários — Somente Tijolo (6 ativos · soma das notas = 22) ──
  {
    key: 'fii_xplg11',
    ticker: 'XPLG11',
    name: 'XP Log',
    category: 'FIIs',
    sector: 'Logística (Tijolo)',
    note: 4,
    currentPrice: 102.0,
    maxPrice: 112.0,
    dy: 9.2,
    plPvP: 'Nota 4 • Logística',
    riskLevel: 'Baixo',
    thesis: 'Galpões logísticos de alto padrão com locatários de primeira linha e contratos atípicos.',
  },
  {
    key: 'fii_hglg11',
    ticker: 'HGLG11',
    name: 'CSHG Logística',
    category: 'FIIs',
    sector: 'Logística (Tijolo)',
    note: 4,
    currentPrice: 158.0,
    maxPrice: 170.0,
    dy: 8.8,
    plPvP: 'Nota 4 • Logística',
    riskLevel: 'Baixo',
    thesis: 'Um dos maiores e mais líquidos fundos logísticos do país, com gestão ativa e vacância controlada.',
  },
  {
    key: 'fii_btlg11',
    ticker: 'BTLG11',
    name: 'BTG Logística',
    category: 'FIIs',
    sector: 'Logística (Tijolo)',
    note: 4,
    currentPrice: 99.5,
    maxPrice: 108.0,
    dy: 9.4,
    plPvP: 'Nota 4 • Logística',
    riskLevel: 'Baixo',
    thesis: 'Portfólio concentrado no raio 30km de São Paulo com alta liquidez e dividendos estáveis.',
  },
  {
    key: 'fii_knri11',
    ticker: 'KNRI11',
    name: 'Kinea Renda Imobiliária',
    category: 'FIIs',
    sector: 'Híbrido (Tijolo)',
    note: 4,
    currentPrice: 142.0,
    maxPrice: 158.0,
    dy: 8.6,
    plPvP: 'Nota 4 • Híbrido',
    riskLevel: 'Baixo',
    thesis: 'Portfólio consolidado combinando lajes corporativas AAA e galpões logísticos sob gestão Kinea.',
  },
  {
    key: 'fii_xpml11',
    ticker: 'XPML11',
    name: 'XP Malls',
    category: 'FIIs',
    sector: 'Shoppings (Tijolo)',
    note: 3,
    currentPrice: 106.0,
    maxPrice: 118.0,
    dy: 10.1,
    plPvP: 'Nota 3 • Shoppings',
    riskLevel: 'Médio',
    thesis: 'Participações em shoppings dominantes de alta renda em grandes centros urbanos.',
  },
  {
    key: 'fii_visc11',
    ticker: 'VISC11',
    name: 'Vinci Shopping Centers',
    category: 'FIIs',
    sector: 'Shoppings (Tijolo)',
    note: 3,
    currentPrice: 104.0,
    maxPrice: 116.0,
    dy: 9.6,
    plPvP: 'Nota 3 • Shoppings',
    riskLevel: 'Médio',
    thesis: 'Diversificação geográfica em shoppings consolidados com forte geração de NOI.',
  },

  // ── Criptoativos (BTC 2/3 + ETH 1/3 → no Balanceado 3% = 2% BTC + 1% ETH) ──
  {
    key: 'cr_btc',
    ticker: 'BTC',
    name: 'Bitcoin',
    category: 'Cripto',
    sector: 'Reserva Digital',
    note: 2,
    currentPrice: 520000,
    maxPrice: 0,
    dy: 0,
    plPvP: 'Nota 2 • 66,7% da classe',
    riskLevel: 'Alto',
    thesis: 'Ativo digital mais líquido e consolidado do mercado, com escassez programada e tese de reserva assimétrica.',
  },
  {
    key: 'cr_eth',
    ticker: 'ETH',
    name: 'Ethereum',
    category: 'Cripto',
    sector: 'Smart Contracts',
    note: 1,
    currentPrice: 18500,
    maxPrice: 0,
    dy: 0,
    plPvP: 'Nota 1 • 33,3% da classe',
    riskLevel: 'Alto',
    thesis: 'Principal infraestrutura de contratos inteligentes, tokenização e finanças descentralizadas.',
  },
];

const round3 = (n: number) => Math.round(n * 1000) / 1000;

function buildAssetsForProfile(
  prefix: string,
  classTargets: ClassAllocationTarget[]
): RecommendedAsset[] {
  const targetByCategory = new Map<AssetCategory, number>(
    classTargets.map(t => [t.category, t.weight])
  );

  // Soma de notas por classe
  const noteSumByCategory = new Map<AssetCategory, number>();
  for (const seed of AFIC_ASSET_UNIVERSE) {
    noteSumByCategory.set(
      seed.category,
      (noteSumByCategory.get(seed.category) || 0) + seed.note
    );
  }

  return AFIC_ASSET_UNIVERSE.filter(seed => (targetByCategory.get(seed.category) || 0) > 0).map(
    seed => {
      const classTarget = targetByCategory.get(seed.category) || 0;
      const totalNotes = noteSumByCategory.get(seed.category) || 1;
      const classWeight = round3((seed.note / totalNotes) * 100);
      const targetWeight = round3((seed.note / totalNotes) * classTarget);

      return {
        id: `${prefix}_${seed.key}`,
        ticker: seed.ticker,
        name: seed.name,
        category: seed.category,
        sector: seed.sector,
        note: seed.note,
        classWeight,
        currentPrice: seed.currentPrice,
        maxPrice: seed.maxPrice,
        dy: seed.dy,
        plPvP: seed.plPvP,
        targetWeight,
        riskLevel: seed.riskLevel,
        status: 'COMPRAR',
        thesis: seed.thesis,
      };
    }
  );
}

const BALANCED_TARGETS: ClassAllocationTarget[] = [
  { category: 'Renda Fixa', label: 'Renda Fixa', weight: 50 },
  { category: 'Internacional', label: 'Internacional (UCITS)', weight: 22 },
  { category: 'Ações', label: 'Ações Brasil', weight: 20 },
  { category: 'FIIs', label: 'FIIs de Tijolo', weight: 5 },
  { category: 'Cripto', label: 'Criptoativos', weight: 3 },
];

/**
 * Perfil único oficial AFIC — Balanceado Acumulação (50% RF / 50% RV).
 * Protege o cliente contra exposições arrojadas excessivas, mantendo
 * diversificação global, renda fixa de primeira linha e rebalanceamento por aportes.
 */
export const AFIC_RECOMMENDED_PORTFOLIO: PortfolioProfile = {
  id: 'moderado',
  name: 'Carteira AFIC — Balanceado Acumulação',
  badge: '50% Renda Fixa / 50% Renda Variável',
  badgeBg: 'rgba(234, 179, 8, 0.15)',
  badgeColor: 'var(--brand-primary)',
  description:
    'Estratégia unificada AFIC para acumulação com controle de risco: 50% Renda Fixa (IPCA+, CDI e Prefixado), 22% ETFs UCITS, 20% Ações Brasil (13 empresas), 5% FIIs de Tijolo e 3% Criptoativos (BTC + ETH).',
  classTargets: BALANCED_TARGETS,
  assets: buildAssetsForProfile('afic', BALANCED_TARGETS),
};

export const RECOMMENDED_PROFILES: PortfolioProfile[] = [AFIC_RECOMMENDED_PORTFOLIO];
