import React, { useState, useEffect } from 'react';
import { 
  GraduationCap, Play, BookOpen, Award, CheckCircle2, 
  Search, ArrowRight, Clock
} from 'lucide-react';
import { BentoCard } from '../../components/ui/BentoGrid';
import { EducationCardModal, type EducationItem } from './components/EducationCardModal';
import { useAuth } from '../../context/AuthContext';
import { PremiumPaywall } from '../../components/ui/PremiumPaywall';
import toast from 'react-hot-toast';

export const ACADEMY_ITEMS: EducationItem[] = [
  // ── Aulas Curtas em Vídeo (Microlearning) ──
  {
    id: 'vid-besst',
    title: 'Estratégia BESST: Os 5 Setores Perenes da B3',
    category: 'Ações',
    duration: '4:15 min',
    level: 'Iniciante',
    type: 'video',
    videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    summary: 'Conheça a estratégia BESST (Bancos, Energia, Saneamento, Seguros e Telecom), a espinha dorsal de empresas altamente rentáveis, reguladas e pagadoras de dividendos previsíveis.',
    contentPoints: [
      'Setores indispensáveis à sociedade: demandados mesmo em crises profundas',
      'Barreiras de entrada gigantescas e contratos com reajuste por inflação (IPCA/IGP-M)',
      'Fluxo contínuo de caixa distribuído aos acionistas como proventos e JCP'
    ],
    keyTakeaway: 'Investir na estratégia BESST é comprar fatias dos negócios mais sólidos e lucrativos da história do país.'
  },
  {
    id: 'vid-reserva',
    title: 'Reserva de Emergência: Liquidez Real e Cobertura de Custo Fixo',
    category: 'Baldes',
    duration: '3:30 min',
    level: 'Iniciante',
    type: 'video',
    videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    summary: 'A regra de ouro da AFIC: antes de buscar rentabilidade arrojada, blinde entre 6 e 12 meses do seu Custo Fixo com liquidez imediata (D+0).',
    contentPoints: [
      'A base de cálculo é o seu Custo Fixo real, não sua renda total',
      'Onde alocar: Tesouro Selic e CDBs 100%+ do CDI de bancos sólidos com garantia do FGC',
      'Nunca confunda reserva de emergência com investimento para rentabilizar patrimônio'
    ],
    keyTakeaway: 'A reserva de emergência compra noites de sono e impede que você venda ativos na baixa em momentos de imprevisto.'
  },
  {
    id: 'vid-1',
    title: 'O que é a Metodologia dos 5 Baldes AFIC?',
    category: 'Baldes',
    duration: '2:30 min',
    level: 'Iniciante',
    type: 'video',
    videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    summary: 'Entenda como a AFIC organiza seu patrimônio em baldes estratégicos (Custo Fixo, Conforto, Metas, Lazer e Investimentos) para proteger seu estilo de vida.',
    contentPoints: [
      'Separação clara entre dinheiro de gastos correntes e patrimônio de longo prazo',
      'Eliminação da culpa nos momentos de lazer com orçamento pré-delimitado',
      'Aporte mensal automático no balde de investimentos assim que a renda cai na conta'
    ],
    keyTakeaway: 'Não existe investimento perfeito se o seu fluxo de caixa diário estiver desorganizado. Os baldes trazem clareza!'
  },
  {
    id: 'vid-amort',
    title: 'Hack de Amortização: Quitar 30 Anos de Financiamento em 5',
    category: 'Planejamento',
    duration: '4:45 min',
    level: 'Intermediário',
    type: 'video',
    videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    summary: 'A matemática secreta dos bancos: como amortizações extraordinárias pelo prazo no modelo SAC eliminam parcelas de juros em cascata.',
    contentPoints: [
      'A prestação mensal é composta em grande parte por juros; amortizar reduz direto o saldo devedor principal',
      'Amortizar R$ 1.000,00 extraordinários pode abater até R$ 4.000,00 em parcelas futuras',
      'Comparativo: reduzir prazo vs. reduzir parcela (sempre escolha reduzir prazo para máxima economia)'
    ],
    keyTakeaway: 'Acelerar amortizações é a forma mais rápida de destravar fluxo de caixa e economizar centenas de milhares de reais em juros.'
  },
  {
    id: 'vid-3',
    title: 'Como Funcionam os Dividendos Mensais dos FIIs?',
    category: 'FIIs',
    duration: '4:00 min',
    level: 'Intermediário',
    type: 'video',
    videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    summary: 'Tudo sobre Fundos Imobiliários de Tijolo e Papel. Saiba como receber aluguéis mensais pingando na conta sem ter que gerenciar inquilinos físicos.',
    contentPoints: [
      'Isenção total de Imposto de Renda nos proventos mensais para pessoas físicas',
      'Diversificação em galpões logísticos AAA, shoppings e lajes corporativas premium',
      'Diferença entre FII de Tijolo (imóveis reais) e FII de Papel (títulos de dívida imobiliária - CRIs)'
    ],
    keyTakeaway: 'FIIs geram renda passiva previsível enquanto você mantém liquidez que um imóvel físico jamais ofereceria.'
  },
  {
    id: 'vid-2',
    title: 'Por que a Poupança faz você PERDER dinheiro?',
    category: 'Fundamentos',
    duration: '3:15 min',
    level: 'Iniciante',
    type: 'video',
    videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    summary: 'A ilusão do rendimento fixo. Descubra como a inflação corrói o poder de compra de quem deixa dinheiro parado na poupança.',
    contentPoints: [
      'Regra dos 70% do CDI na poupança quando a Selic está acima de 8.5% ao ano',
      'Efeito silencioso do IPCA na perda de poder de compra real',
      'Alternativas com garantia máxima do Tesouro Nacional rendendo 100% da Selic'
    ],
    keyTakeaway: 'Deixar dinheiro na poupança não é segurança: é aceitar perder poder de compra todo mês.'
  },

  // ── Flashcards & Guias Estratégicos ──
  {
    id: 'card-pgbl',
    title: 'Eficiência Tributária: A Alavancagem do PGBL 12%',
    category: 'Planejamento',
    duration: '2 min leitura',
    level: 'Avançado',
    type: 'card',
    summary: 'Como abater legalmente até 12% da sua renda bruta tributável na declaração completa do IRPF anual.',
    contentPoints: [
      'Indicado para quem faz a declaração de Imposto de Renda no Modelo Completo',
      'Dedução de até 12% da renda anual bruta, reduzindo o imposto a pagar ou aumentando a restituição',
      'Opção pela tabela Regressiva: após 10 anos, a alíquota cai para apenas 10% (menor taxa do Brasil)'
    ],
    keyTakeaway: 'O PGBL transforma imposto que iria para o governo em patrimônio gerando juros compostos para o seu futuro.'
  },
  {
    id: 'card-selic',
    title: 'O que é a Taxa Selic e como ela dita as oportunidades?',
    category: 'Fundamentos',
    duration: '1 min leitura',
    level: 'Iniciante',
    type: 'card',
    summary: 'A taxa básica de juros da economia brasileira definida pelo COPOM e como utilizá-la a favor do seu patrimônio.',
    contentPoints: [
      'Selic Alta: Excelente momento para travar taxas de renda fixa e títulos atrelados ao IPCA+',
      'Selic em Ciclo de Queda: Momento ideal para valorização patrimonial em ações e Fundos Imobiliários',
      'O CDI acompanha a Selic menos 0,10% ao ano'
    ],
    keyTakeaway: 'Investidores inteligentes ajustam o peso da carteira de acordo com o ciclo dos juros, sem tentar adivinhar topos e fundos.'
  },
  {
    id: 'card-multiplos',
    title: 'Decodificando P/L e P/VP no Valuation de Ações e FIIs',
    category: 'Ações',
    duration: '1.5 min leitura',
    level: 'Intermediário',
    type: 'card',
    summary: 'Múltiplos essenciais de análise fundamentalista para nunca comprar ativos sobrevalorizados.',
    contentPoints: [
      'P/L (Preço / Lucro): Quantos anos de lucros atuais pagam o preço da cotação na bolsa',
      'P/VP (Preço / Valor Patrimonial): Mede se o ativo negocia acima (>1.0) ou com desconto (<1.0) sobre o patrimônio físico real',
      'Em FIIs de tijolo, comprar abaixo de P/VP 1.0 significa adquirir imóveis de alto padrão com desconto de mercado'
    ],
    keyTakeaway: 'Preço importa: comprar excelentes empresas a preços abusivos destrói a rentabilidade no longo prazo.'
  },
  {
    id: 'card-dolar',
    title: 'Por que ter Exposição Internacional em Dólar?',
    category: 'Internacional',
    duration: '2 min leitura',
    level: 'Intermediário',
    type: 'card',
    summary: 'O Brasil representa menos de 2% do mercado de capitais do mundo. Descubra a importância da blindagem cambial.',
    contentPoints: [
      'Acesso às maiores líderes de tecnologia do planeta (S&P 500, Nasdaq)',
      'Proteção contra desvalorização cambial do Real e volatilidade política doméstica',
      'Acesso descomplicado através de ETFs na B3 (ex: IVVB11, WRLD11) ou contas globais'
    ],
    keyTakeaway: 'Seus consumos indiretos (combustível, eletrônicos, viagens) são dolarizados. Seu patrimônio também deve ser.'
  },
  {
    id: 'card-marcacao',
    title: 'Marcação a Mercado no Tesouro Direto: Risco ou Oportunidade?',
    category: 'Renda Fixa',
    duration: '2 min leitura',
    level: 'Avançado',
    type: 'card',
    summary: 'Descubra por que o saldo de títulos IPCA+ e Prefixados oscila antes do vencimento.',
    contentPoints: [
      'No vencimento, a taxa acordada é 100% garantida pelo Tesouro Nacional',
      'Resgates antecipados seguem o preço justo de mercado daquele dia',
      'Quando as taxas de juros futuras caem, títulos longos valorizam bruscamente (lucro de capital antecipado)'
    ],
    keyTakeaway: 'A marcação a mercado permite lucros de renda variável dentro da segurança máxima da renda fixa pública.'
  }
];

export const AcademyDashboard: React.FC = () => {
  const { role, hasPortfolioAccess } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState<string>('Todos');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedItem, setSelectedItem] = useState<EducationItem | null>(null);
  
  // Progress tracking in LocalStorage com fallback seguro
  const [completedIds, setCompletedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('afic_academy_completed');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('afic_academy_completed', JSON.stringify(completedIds));
    } catch (e) {
      console.warn('LocalStorage error:', e);
    }
  }, [completedIds]);

  const handleToggleComplete = (id: string) => {
    setCompletedIds(prev => {
      const isAlready = prev.includes(id);
      const updated = isAlready ? prev.filter(item => item !== id) : [...prev, id];
      toast.success(isAlready ? 'Conteúdo desmarcado' : '🎉 Parabéns! Módulo concluído com sucesso!');
      return updated;
    });
  };

  const categories = ['Todos', 'Fundamentos', 'Baldes', 'Planejamento', 'Renda Fixa', 'FIIs', 'Ações', 'Internacional'];

  if (role === 'client' && !hasPortfolioAccess) {
    return <PremiumPaywall feature="academy" />;
  }

  const filteredItems = ACADEMY_ITEMS.filter(item => {
    const matchesCategory = selectedCategory === 'Todos' || item.category === selectedCategory;
    const matchesSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          item.summary.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const progressPercent = Math.round((completedIds.length / ACADEMY_ITEMS.length) * 100);

  return (
    <div className="container m-page" style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem 1.5rem 6rem' }}>
      
      {/* ── Header Executivo Bento ── */}
      <BentoCard colSpan={12} variant="brand" className="anim-fade-up" style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.5rem' }}>
          <div style={{ maxWidth: '640px' }}>
            <span className="afic-badge afic-badge--brand" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.75rem' }}>
              <GraduationCap size={16} /> ACADEMIA PATRIMONIAL AFIC
            </span>
            <h1 style={{ fontSize: 'clamp(1.75rem, 3.5vw, 2.5rem)', fontWeight: 900, color: 'var(--text-primary)', margin: '0 0 0.5rem', lineHeight: 1.2 }}>
              Domine a Estratégia do Seu <span className="gradient-text">Dinheiro</span>
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.975rem', lineHeight: 1.6, margin: 0 }}>
              Pílulas executivas, fundamentos de wealth management e a metodologia comprovada dos 5 Baldes e estratégia BESST para decisões seguras.
            </p>
          </div>

          {/* User Progress Widget */}
          <div style={{ 
            background: 'var(--bg-card-solid)', 
            padding: '1.35rem 1.65rem', 
            borderRadius: 'var(--r-lg)', 
            border: '1px solid var(--border-color)',
            minWidth: '260px',
            boxShadow: 'var(--shadow-md)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.65rem' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Award size={18} color="var(--brand-primary)" /> Progresso na Trilha
              </span>
              <strong style={{ fontSize: '1.15rem', color: 'var(--brand-primary)' }}>{progressPercent}%</strong>
            </div>
            <div className="afic-progress" style={{ height: '8px', marginBottom: '0.65rem' }}>
              <div 
                className="afic-progress__bar" 
                style={{ width: `${progressPercent}%`, background: 'var(--grad-brand)' }} 
                role="progressbar"
                aria-valuenow={progressPercent}
                aria-valuemin={0}
                aria-valuemax={100}
              />
            </div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>
              {completedIds.length} de {ACADEMY_ITEMS.length} módulos concluídos
            </p>
          </div>
        </div>
      </BentoCard>

      {/* ── Filtros por Categoria & Barra de Busca ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem', overflowX: 'auto', paddingBottom: '0.35rem', maxWidth: '100%' }}>
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className="afic-btn"
              style={{
                padding: '0.45rem 1rem',
                fontSize: '0.85rem',
                borderRadius: 'var(--r-full)',
                background: selectedCategory === cat ? 'var(--brand-primary)' : 'var(--bg-card)',
                color: selectedCategory === cat ? '#0A0A0C' : 'var(--text-secondary)',
                border: selectedCategory === cat ? '1px solid var(--brand-primary)' : '1px solid var(--border-color)',
                fontWeight: selectedCategory === cat ? 700 : 500,
                cursor: 'pointer',
                whiteSpace: 'nowrap'
              }}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Busca rápida */}
        <div style={{ position: 'relative', minWidth: '240px', flexGrow: 1, maxWidth: '360px' }}>
          <Search size={18} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            type="text"
            placeholder="Buscar aula ou conceito..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="money-input-field"
            style={{ paddingLeft: '2.5rem', fontSize: '0.875rem' }}
            aria-label="Buscar na Academia"
          />
        </div>
      </div>

      {/* ── Sessão de Aulas em Vídeo Rápidas ── */}
      {(selectedCategory === 'Todos' || filteredItems.some(i => i.type === 'video')) && (
        <section style={{ marginBottom: '3.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.6rem', margin: 0 }}>
              <Play size={20} color="var(--brand-primary)" fill="var(--brand-primary)" /> Aulas Executivas em Vídeo
            </h2>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Assista em menos de 5 min</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.5rem' }}>
            {filteredItems.filter(i => i.type === 'video').map(item => {
              const isDone = completedIds.includes(item.id);
              return (
                <div 
                  key={item.id}
                  onClick={() => setSelectedItem(item)}
                  className="afic-card afic-card--interactive anim-fade-up"
                  style={{ 
                    cursor: 'pointer', 
                    padding: 0,
                    borderColor: isDone ? 'var(--success)' : undefined
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={e => e.key === 'Enter' && setSelectedItem(item)}
                  aria-label={`Abrir aula: ${item.title}`}
                >
                  <div style={{ 
                    height: '150px', 
                    background: 'linear-gradient(135deg, #111217, #1E293B)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative',
                    borderBottom: '1px solid var(--border-color)'
                  }}>
                    <div style={{ 
                      width: '48px', 
                      height: '48px', 
                      borderRadius: '50%', 
                      background: 'var(--grad-brand)', 
                      color: '#0A0A0C',
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center',
                      boxShadow: '0 4px 16px var(--brand-glow)'
                    }}>
                      <Play size={22} fill="#0A0A0C" style={{ marginLeft: '3px' }} />
                    </div>

                    {isDone && (
                      <div style={{ position: 'absolute', top: '0.75rem', right: '0.75rem', background: 'var(--success)', color: '#fff', borderRadius: '50%', padding: '0.2rem' }}>
                        <CheckCircle2 size={18} />
                      </div>
                    )}

                    <span style={{ position: 'absolute', bottom: '0.5rem', right: '0.5rem', background: 'rgba(10, 10, 12, 0.85)', color: 'var(--text-primary)', fontSize: '0.75rem', padding: '0.2rem 0.55rem', borderRadius: 'var(--r-sm)', fontWeight: 600 }}>
                      <Clock size={11} style={{ display: 'inline', marginRight: '3px' }} /> {item.duration}
                    </span>
                  </div>

                  <div style={{ padding: '1.25rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                      <span className="afic-badge afic-badge--brand" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>
                        {item.category}
                      </span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{item.level}</span>
                    </div>

                    <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.35, margin: '0 0 0.5rem' }}>
                      {item.title}
                    </h3>
                    <p style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', margin: 0, lineHeight: 1.5 }}>
                      {item.summary}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ── Sessão de Flashcards & Conceitos Práticos ── */}
      <section>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.6rem', margin: 0 }}>
            <BookOpen size={20} color="var(--brand-primary)" /> Flashcards & Guias Estratégicos
          </h2>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Leitura objetiva em 1-2 min</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem' }}>
          {filteredItems.filter(i => i.type === 'card').map(item => {
            const isDone = completedIds.includes(item.id);
            return (
              <div 
                key={item.id}
                onClick={() => setSelectedItem(item)}
                className="afic-card afic-card--interactive anim-fade-up"
                style={{ 
                  cursor: 'pointer', 
                  padding: '1.5rem',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  borderColor: isDone ? 'var(--success)' : undefined
                }}
                role="button"
                tabIndex={0}
                onKeyDown={e => e.key === 'Enter' && setSelectedItem(item)}
                aria-label={`Abrir guia: ${item.title}`}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
                    <span className="afic-badge afic-badge--warning" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>
                      {item.category}
                    </span>
                    {isDone ? (
                      <span style={{ color: 'var(--success)', fontSize: '0.78rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                        <CheckCircle2 size={15} /> Concluído
                      </span>
                    ) : (
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>{item.duration}</span>
                    )}
                  </div>

                  <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.35, margin: '0 0 0.5rem' }}>
                    {item.title}
                  </h3>

                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.55, margin: '0 0 1.25rem' }}>
                    {item.summary}
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--brand-primary)', fontWeight: 700, fontSize: '0.85rem', marginTop: 'auto' }}>
                  <span>Acessar pílula completa</span> <ArrowRight size={15} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── Modal de Visualização Interativa ── */}
      <EducationCardModal
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
        onMarkCompleted={handleToggleComplete}
        isCompleted={selectedItem ? completedIds.includes(selectedItem.id) : false}
      />
    </div>
  );
};
