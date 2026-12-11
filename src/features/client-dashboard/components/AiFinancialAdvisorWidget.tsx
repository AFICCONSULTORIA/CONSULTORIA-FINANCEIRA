import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Sparkles, ShieldAlert, ShieldCheck, TrendingUp, ArrowRight,
  PiggyBank, Receipt, AlertTriangle, PlusCircle, Check, ChevronDown, ChevronUp 
} from 'lucide-react';
import { BentoCard } from '../../../components/ui/BentoGrid';
import { getEmergencyMonths } from '../../../utils/liquidity';

export interface AiFinancialAdvisorProps {
  financialProfile: {
    monthly_income: number;
    fixed_costs: number;
    total_equity: number;
    total_debt: number;
    health_score: number;
    risk_profile: string;
    buckets?: any[];
    raw_onboarding_data?: Record<string, any> | null;
  };
  monthlySummary?: {
    totalIncome: number;
    totalExpense: number;
  };
  userName?: string;
  className?: string;
  mode?: 'client' | 'consultant';
  onNavigateTab?: (tab: 'diagnostic' | 'portfolio' | 'action_plan' | 'messages' | 'crm' | 'report') => void;
  onCreateActionPlan?: (payload: {
    title: string;
    description: string;
    category: 'urgent' | 'organization' | 'growth';
  }) => Promise<void> | void;
}

interface AdvisorInsight {
  id: string;
  category: 'protection' | 'budget' | 'tax' | 'portfolio' | 'debt';
  title: string;
  description: string;
  impactLevel: 'high' | 'medium' | 'positive';
  actionLabel: string;
  actionRoute: string;
  icon: React.ComponentType<{ size?: number; className?: string; color?: string }>;
}

export const AiFinancialAdvisorWidget: React.FC<AiFinancialAdvisorProps> = ({
  financialProfile,
  monthlySummary,
  userName = 'Cliente',
  className,
  mode = 'client',
  onNavigateTab,
  onCreateActionPlan
}) => {
  const navigate = useNavigate();
  const [activeFilter, setActiveFilter] = useState<'all' | 'high' | 'actionable'>('all');
  const [isExpanded, setIsExpanded] = useState(false);
  const [addedIds, setAddedIds] = useState<string[]>([]);
  const [addingId, setAddingId] = useState<string | null>(null);

  const {
    monthly_income = 0,
    fixed_costs = 0,
    total_equity = 0,
    total_debt = 0,
    risk_profile = 'moderado',
    raw_onboarding_data = null
  } = financialProfile;

  const currentIncome = monthlySummary?.totalIncome && monthlySummary.totalIncome > 0
    ? monthlySummary.totalIncome
    : monthly_income;
  // Quando não há lançamentos do mês, usa os custos fixos declarados como referência para não inflar poupança para 100%
  const currentExpense = monthlySummary?.totalExpense && monthlySummary.totalExpense > 0
    ? monthlySummary.totalExpense
    : fixed_costs;

  const formatCurrency = (val: number) =>
    Number(val || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

  // Intelligent analysis engine
  const insights: AdvisorInsight[] = useMemo(() => {
    const list: AdvisorInsight[] = [];

    const emergencyMonths = getEmergencyMonths({ total_equity, fixed_costs, raw_onboarding_data });
    const netSavings = currentIncome - currentExpense;
    const savingsRate = currentIncome > 0 ? (netSavings / currentIncome) * 100 : 0;
    const annualIncome = currentIncome * 12;
    const maxPgbl = annualIncome * 0.12;

    // 1. Reserva de Emergência
    if (emergencyMonths < 6) {
      list.push({
        id: 'emergency-deficit',
        category: 'protection',
        title: 'Preservação de Liquidez: Cobertura Abaixo da Meta',
        description: `Sua reserva líquida cobre ${emergencyMonths.toFixed(1)} meses de custo fixo (meta recomendada: 6 a 12 meses, equivalente a ${formatCurrency(fixed_costs * 6)}). Direcione novos aportes para Tesouro Selic ou CDB de liquidez diária antes de ampliar ativos de risco.`,
        impactLevel: 'high',
        actionLabel: 'Ver Reserva de Emergência',
        actionRoute: '/client/patrimonio/reserva',
        icon: ShieldAlert
      });
    } else {
      list.push({
        id: 'emergency-healthy',
        category: 'protection',
        title: 'Blindagem Patrimonial: Reserva Sólida',
        description: `Excelente cobertura de ${emergencyMonths.toFixed(1)} meses de custo fixo com liquidez imediata. Seu fluxo de caixa está protegido para focar em dividendos e crescimento.`,
        impactLevel: 'positive',
        actionLabel: 'Revisar Metas',
        actionRoute: '/client/patrimonio/metas',
        icon: ShieldCheck
      });
    }

    // 2. Dívidas & Passivos
    if (total_debt > 0) {
      list.push({
        id: 'debt-amortization',
        category: 'debt',
        title: 'Oportunidade de Amortização Acelerada',
        description: `Você possui ${formatCurrency(total_debt)} em passivos mapeados. Aplicar amortizações extraordinárias no modelo SAC reduz até 60% dos juros futuros e antecipa anos de quitação.`,
        impactLevel: 'high',
        actionLabel: 'Simular Amortização SAC',
        actionRoute: '/client/premium/o-plano',
        icon: AlertTriangle
      });
    }

    // 3. Eficiência Tributária (PGBL 12%)
    if (annualIncome >= 60000) {
      list.push({
        id: 'pgbl-opportunity',
        category: 'tax',
        title: 'Eficiência Fiscal: Otimização de até 12% no IRPF',
        description: `Sua renda bruta tributável estimada permite abater até ${formatCurrency(maxPgbl)} da base do IRPF anual através de aportes em PGBL com tabela regressiva.`,
        impactLevel: 'medium',
        actionLabel: 'Acessar Hub de IRPF',
        actionRoute: '/client/imposto-de-renda',
        icon: Receipt
      });
    }

    // 4. Fluxo de Caixa Mensal
    if (currentExpense > currentIncome && currentIncome > 0) {
      list.push({
        id: 'cash-deficit',
        category: 'budget',
        title: 'Alerta de Fluxo de Caixa: Gastos Superaram Entradas',
        description: `No mês atual, os gastos consolidados ultrapassaram a renda líquida em ${formatCurrency(currentExpense - currentIncome)}. Ajuste o balde de Conforto e Lazer temporariamente para evitar drenagem de liquidez.`,
        impactLevel: 'high',
        actionLabel: 'Analisar Lançamentos',
        actionRoute: '/client/dinheiro/lancamentos',
        icon: ShieldAlert
      });
    } else if (savingsRate >= 15) {
      list.push({
        id: 'high-savings',
        category: 'portfolio',
        title: 'Taxa de Poupança Acima da Média Privada',
        description: `Você está retendo ${savingsRate.toFixed(0)}% da sua renda este mês (${formatCurrency(netSavings)} líquidos). Utilize o Simulador de Rebalanceamento Inteligente para aportar nos ativos com maior desconto da estratégia BESST.`,
        impactLevel: 'positive',
        actionLabel: 'Rebalancear Aportes',
        actionRoute: '/client/premium/carteira',
        icon: PiggyBank
      });
    }

    // 5. Estratégia de Alocação BESST
    list.push({
      id: 'portfolio-rebalance',
      category: 'portfolio',
      title: `Estratégia Recomendada: Carteira ${risk_profile.charAt(0).toUpperCase() + risk_profile.slice(1)}`,
      description: 'Mantenha sua alocação disciplinada em setores perenes à prova de crises (Bancos, Energia, Saneamento, Seguros e Telecom), FIIs e ativos globais com dividendos previsíveis.',
      impactLevel: 'medium',
      actionLabel: 'Ver Carteira Recomendada',
      actionRoute: '/client/premium/carteira',
      icon: TrendingUp
    });

    return list;
  }, [fixed_costs, total_equity, total_debt, currentIncome, currentExpense, risk_profile, raw_onboarding_data]);

  // OPÇÃO 1: Escolhe o único insight de maior impacto para o CLIENTE (simples, acolhedor, sem paralisia)
  const primaryInsight = useMemo(() => {
    // 1º: Dívidas com juros compostos negativos
    const debt = insights.find(i => i.category === 'debt');
    if (debt && total_debt > 0) return debt;

    // 2º: Cobertura de emergência abaixo de 6 meses
    const emergencyDeficit = insights.find(i => i.id === 'emergency-deficit');
    if (emergencyDeficit) return emergencyDeficit;

    // 3º: Fluxo de caixa negativo no mês
    const cashDeficit = insights.find(i => i.id === 'cash-deficit');
    if (cashDeficit) return cashDeficit;

    // 4º: Alta capacidade de poupança (rebalanceamento de aportes)
    const highSavings = insights.find(i => i.id === 'high-savings');
    if (highSavings) return highSavings;

    // 5º: Oportunidade fiscal PGBL
    const pgbl = insights.find(i => i.id === 'pgbl-opportunity');
    if (pgbl) return pgbl;

    // Fallback: Carteira recomendada
    return insights.find(i => i.category === 'portfolio') || insights[0];
  }, [insights, total_debt]);

  // OPÇÃO 3: Filtro dos múltiplos cards para o CONSULTOR
  const filteredInsights = useMemo(() => {
    if (activeFilter === 'high') {
      return insights.filter(i => i.impactLevel === 'high');
    }
    if (activeFilter === 'actionable') {
      return insights.filter(i => i.impactLevel !== 'positive');
    }
    return insights;
  }, [insights, activeFilter]);

  const highPriorityCount = insights.filter(i => i.impactLevel === 'high').length;

  const handleActionClick = (insight: AdvisorInsight) => {
    if (mode === 'consultant' && onNavigateTab) {
      if (insight.category === 'portfolio') {
        onNavigateTab('portfolio');
        return;
      }
      if (insight.category === 'debt') {
        onNavigateTab('action_plan');
        return;
      }
    }
    navigate(insight.actionRoute);
  };

  // ─────────────────────────────────────────────────────────────
  // RENDERIZAÇÃO 1: MODO CLIENTE (Acolhedor, 1 Único Foco Direto)
  // ─────────────────────────────────────────────────────────────
  if (mode === 'client') {
    const PrimaryIcon = primaryInsight.icon;
    const isHigh = primaryInsight.impactLevel === 'high';

    return (
      <BentoCard 
        colSpan={12} 
        variant="brand" 
        className={className} 
        role="region" 
        aria-label="Próximo Passo Recomendado"
        style={{
          background: 'linear-gradient(135deg, rgba(234, 179, 8, 0.05) 0%, var(--bg-card-solid) 100%)',
          border: '1px solid var(--border-color)',
          boxShadow: '0 8px 30px rgba(0, 0, 0, 0.25)'
        }}
      >
        <div style={{
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1.25rem'
        }}>
          {/* Lado Esquerdo: Ícone + Título + Mensagem Clara */}
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', flex: '1 1 520px' }}>
            <div style={{
              width: '44px',
              height: '44px',
              borderRadius: 'var(--r-md)',
              background: isHigh ? 'rgba(239, 68, 68, 0.15)' : 'var(--grad-brand)',
              color: isHigh ? 'var(--danger)' : '#0A0A0C',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              boxShadow: '0 4px 14px var(--brand-glow-sm)'
            }}>
              <PrimaryIcon size={22} />
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem', flexWrap: 'wrap' }}>
                <span className={`afic-badge ${isHigh ? 'afic-badge--danger' : 'afic-badge--brand'}`} style={{ fontSize: '0.68rem', fontWeight: 800 }}>
                  💡 Foco Recomendado do seu Momento
                </span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Alinhado com seu Consultor AFIC
                </span>
              </div>

              <h3 style={{ fontSize: '1.08rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 0.35rem' }}>
                {primaryInsight.title}
              </h3>

              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.55 }}>
                {primaryInsight.description}
              </p>
            </div>
          </div>

          {/* Lado Direito: Ação Única e Objetiva */}
          <div style={{ flexShrink: 0 }}>
            <button
              type="button"
              className="afic-btn afic-btn--primary"
              onClick={() => handleActionClick(primaryInsight)}
              style={{
                padding: '0.75rem 1.35rem',
                fontSize: '0.85rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                boxShadow: '0 4px 16px var(--brand-glow-sm)',
                cursor: 'pointer'
              }}
            >
              <span>{primaryInsight.actionLabel}</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </BentoCard>
    );
  }

  // ─────────────────────────────────────────────────────────────
  // RENDERIZAÇÃO 3: MODO CONSULTOR (Copiloto Analítico Completo 360°)
  // ─────────────────────────────────────────────────────────────
  return (
    <BentoCard 
      colSpan={12} 
      variant="brand" 
      className={className} 
      role="region" 
      aria-label="Copiloto Estratégico IA do Consultor"
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ 
            width: '40px', 
            height: '40px', 
            borderRadius: 'var(--r-md)', 
            background: 'var(--grad-brand)', 
            color: '#0A0A0C', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            boxShadow: '0 4px 14px var(--brand-glow-sm)'
          }}>
            <Sparkles size={20} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                Copiloto Estratégico IA • Dossiê de {userName.split(' ')[0]}
              </h3>
              <span className="afic-badge afic-badge--brand" style={{ fontSize: '0.68rem' }}>
                Visão do Consultor
              </span>
            </div>
            <p style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0' }}>
              Diagnóstico preditivo em tempo real para embasar sua reunião e enriquecer o plano de ação.
            </p>
          </div>
        </div>

        {/* Filtros rápidos + Botão Recolher/Expandir para não poluir a 1ª dobra */}
        <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', flexWrap: 'wrap' }}>
          {isExpanded && (
            <>
              <button
                type="button"
                onClick={() => setActiveFilter('all')}
                className="afic-btn"
                style={{
                  padding: '0.3rem 0.75rem',
                  fontSize: '0.75rem',
                  borderRadius: 'var(--r-full)',
                  background: activeFilter === 'all' ? 'var(--brand-primary)' : 'var(--bg-input)',
                  color: activeFilter === 'all' ? '#0A0A0C' : 'var(--text-secondary)',
                  border: '1px solid var(--border-color)',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Todos ({insights.length})
              </button>

              {highPriorityCount > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveFilter('high')}
                  className="afic-btn"
                  style={{
                    padding: '0.3rem 0.75rem',
                    fontSize: '0.75rem',
                    borderRadius: 'var(--r-full)',
                    background: activeFilter === 'high' ? 'var(--danger)' : 'rgba(239, 68, 68, 0.12)',
                    color: activeFilter === 'high' ? '#fff' : 'var(--danger)',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  Atenção Crítica ({highPriorityCount})
                </button>
              )}
            </>
          )}

          <button
            type="button"
            onClick={() => setIsExpanded(prev => !prev)}
            className="afic-btn afic-btn--ghost"
            style={{
              padding: '0.35rem 0.85rem',
              fontSize: '0.78rem',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--r-full)',
            }}
          >
            {isExpanded ? (
              <>
                Recolher <ChevronUp size={14} />
              </>
            ) : (
              <>
                Ver {insights.length} insights {highPriorityCount > 0 ? `(${highPriorityCount} crítico)` : ''} <ChevronDown size={14} />
              </>
            )}
          </button>
        </div>
      </div>

      {/* Grid de Insights Gerados pelo Copiloto (colapsável para manter Raio-X e Baldes na 1ª dobra) */}
      {isExpanded && (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
        {filteredInsights.map(insight => {
          const IconComp = insight.icon;
          const isHigh = insight.impactLevel === 'high';
          const isPositive = insight.impactLevel === 'positive';

          return (
            <div
              key={insight.id}
              style={{
                background: 'var(--bg-card-solid)',
                border: isHigh
                  ? '1px solid rgba(239, 68, 68, 0.35)'
                  : isPositive
                  ? '1px solid rgba(16, 185, 129, 0.35)'
                  : '1px solid var(--border-color)',
                borderRadius: 'var(--r-lg)',
                padding: '1.25rem',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '1rem'
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{
                      width: '30px',
                      height: '30px',
                      borderRadius: 'var(--r-sm)',
                      background: isHigh
                        ? 'rgba(239, 68, 68, 0.15)'
                        : isPositive
                        ? 'rgba(16, 185, 129, 0.15)'
                        : 'rgba(234, 179, 8, 0.15)',
                      color: isHigh
                        ? 'var(--danger)'
                        : isPositive
                        ? 'var(--success)'
                        : 'var(--brand-primary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      <IconComp size={16} />
                    </div>
                    <span style={{ fontSize: '0.725rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-muted)' }}>
                      {insight.category === 'protection' ? 'Proteção Patrimonial' :
                       insight.category === 'tax' ? 'Eficiência Tributária' :
                       insight.category === 'debt' ? 'Gestão de Passivos' :
                       insight.category === 'budget' ? 'Fluxo de Caixa' : 'Alocação Estratégica'}
                    </span>
                  </div>

                  <span className={
                    isHigh ? 'afic-badge afic-badge--danger' :
                    isPositive ? 'afic-badge afic-badge--success' :
                    'afic-badge afic-badge--brand'
                  } style={{ fontSize: '0.65rem' }}>
                    {isHigh ? 'Prioritário' : isPositive ? 'Otimizado' : 'Recomendado'}
                  </span>
                </div>

                <h4 style={{ fontSize: '0.975rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 0.4rem', lineHeight: 1.35 }}>
                  {insight.title}
                </h4>

                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.55 }}>
                  {insight.description}
                </p>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', paddingTop: '0.6rem', borderTop: '1px solid var(--border-color)' }}>
                {onCreateActionPlan ? (
                  <button
                    type="button"
                    disabled={addedIds.includes(insight.id) || addingId === insight.id}
                    onClick={async () => {
                      setAddingId(insight.id);
                      try {
                        const category: 'urgent' | 'organization' | 'growth' =
                          insight.impactLevel === 'high'
                            ? 'urgent'
                            : insight.impactLevel === 'positive'
                            ? 'growth'
                            : 'organization';
                        await onCreateActionPlan({
                          title: insight.title,
                          description: insight.description,
                          category,
                        });
                        setAddedIds(prev => [...prev, insight.id]);
                      } finally {
                        setAddingId(null);
                      }
                    }}
                    style={{
                      background: addedIds.includes(insight.id) ? 'rgba(16, 185, 129, 0.14)' : 'var(--bg-input)',
                      border: `1px solid ${addedIds.includes(insight.id) ? 'rgba(16, 185, 129, 0.35)' : 'var(--border-color)'}`,
                      color: addedIds.includes(insight.id) ? 'var(--success)' : 'var(--text-primary)',
                      fontSize: '0.775rem',
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      cursor: addedIds.includes(insight.id) ? 'default' : 'pointer',
                      padding: '0.35rem 0.7rem',
                      borderRadius: 'var(--r-md)',
                    }}
                  >
                    {addedIds.includes(insight.id) ? (
                      <>
                        <Check size={14} /> No Plano
                      </>
                    ) : (
                      <>
                        <PlusCircle size={14} /> {addingId === insight.id ? 'Adicionando...' : 'Virar Tarefa'}
                      </>
                    )}
                  </button>
                ) : (
                  <span />
                )}

                <button
                  type="button"
                  onClick={() => handleActionClick(insight)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--brand-primary)',
                    fontSize: '0.825rem',
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    cursor: 'pointer',
                    padding: 0
                  }}
                >
                  <span>{insight.actionLabel}</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
      )}
    </BentoCard>
  );
};
