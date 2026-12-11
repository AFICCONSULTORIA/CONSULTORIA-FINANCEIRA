import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  ShieldCheck,
  TrendingUp,
  TrendingDown,
  Calendar,
  Activity,
  Loader2,
  MessageSquare,
  CheckCircle2,
  Home,
  Coffee,
  Target,
  Palmtree,
  ArrowRight,
  CalendarDays,
  ClipboardCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { useFinancialProfile } from '../../hooks/useFinancialProfile';
import { useMonthlySummary } from '../../hooks/useTransactions';
import { AiFinancialAdvisorWidget } from './components/AiFinancialAdvisorWidget';
import { ActionPlanWidget } from './components/ActionPlanWidget';
import { BentoGrid, BentoStat, BentoCard } from '../../components/ui/BentoGrid';
import '../../components/ui/ui.css';
import './ClientDashboard.css';

interface ActionItem {
  id: string;
  title: string;
  description?: string;
  category?: 'urgent' | 'organization' | 'growth';
  due_date?: string;
  status: 'pending' | 'completed';
}

interface ConsultantMessage {
  id: string;
  message: string;
  created_at: string;
}

const BUCKET_CONFIG: Record<string, { color: string; icon: React.ComponentType<{ size?: number }> }> = {
  fixed: { color: '#64748B', icon: Home },
  comfort: { color: '#06B6D4', icon: Coffee },
  goals: { color: '#8B5CF6', icon: Target },
  leisure: { color: '#EC4899', icon: Palmtree },
  invest: { color: '#EAB308', icon: TrendingUp },
};

const statusConfig: Record<string, { label: string; badge: string }> = {
  excellent: { label: 'Excelente', badge: 'afic-badge--success' },
  good: { label: 'Bom', badge: 'afic-badge--info' },
  attention: { label: 'Atenção', badge: 'afic-badge--warning' },
  critical: { label: 'Crítico', badge: 'afic-badge--danger' },
};

const formatCurrency = (val: number) =>
  Number(val || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  });

export const ClientDashboard: React.FC = () => {
  const { user, hasPortfolioAccess } = useAuth();
  const { profile, buckets, hasCustomBuckets, metrics, isLoading: profileLoading } = useFinancialProfile();
  const monthlySummary = useMonthlySummary(user?.id);

  const [userName, setUserName] = useState<string>(
    user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Cliente'
  );
  const [messages, setMessages] = useState<ConsultantMessage[]>([]);
  const [actions, setActions] = useState<ActionItem[]>([]);
  const [extrasLoading, setExtrasLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;

    const loadExtras = async () => {
      try {
        const [userRes, messagesRes, actionsRes] = await Promise.all([
          supabase.from('users').select('full_name').eq('id', user.id).maybeSingle(),
          supabase
            .from('client_messages')
            .select('id, message, created_at')
            .eq('client_id', user.id)
            .eq('is_read', false)
            .order('created_at', { ascending: false }),
          supabase
            .from('action_plans')
            .select('id, title, description, category, due_date, status')
            .eq('user_id', user.id)
            .order('created_at', { ascending: true }),
        ]);

        if (cancelled) return;
        if (userRes.data?.full_name) setUserName(userRes.data.full_name);
        setMessages((messagesRes.data as ConsultantMessage[]) || []);
        setActions((actionsRes.data as ActionItem[]) || []);
      } catch (err) {
        console.error('Erro ao carregar recados e plano de ação:', err);
      } finally {
        if (!cancelled) setExtrasLoading(false);
      }
    };

    loadExtras();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const handleMarkMessageRead = async (messageId: string) => {
    const { error } = await supabase
      .from('client_messages')
      .update({ is_read: true })
      .eq('id', messageId);

    if (!error) {
      setMessages(prev => prev.filter(m => m.id !== messageId));
      toast.success('Recado marcado como lido.');
    }
  };

  const handleToggleAction = async (action: ActionItem) => {
    const nextStatus = action.status === 'completed' ? 'pending' : 'completed';
    setActions(prev =>
      prev.map(a => (a.id === action.id ? { ...a, status: nextStatus } : a))
    );

    const { error } = await supabase
      .from('action_plans')
      .update({ status: nextStatus })
      .eq('id', action.id);

    if (error) {
      setActions(prev =>
        prev.map(a => (a.id === action.id ? { ...a, status: action.status } : a))
      );
      toast.error('Não foi possível atualizar a tarefa.');
    }
  };

  const currentDateFormatted = useMemo(
    () =>
      new Date().toLocaleDateString('pt-BR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
    []
  );

  if (profileLoading || extrasLoading) {
    return (
      <div style={{ display: 'flex', height: '70vh', alignItems: 'center', justifyContent: 'center' }}>
        <Loader2 className="anim-spin" size={38} color="var(--brand-primary)" />
      </div>
    );
  }

  const statusInfo = statusConfig[metrics.status || 'good'] || statusConfig.good;
  const riskProfile = profile?.risk_profile || 'moderado';
  const displayedIncome =
    monthlySummary.totalIncome > 0 ? monthlySummary.totalIncome : Number(metrics.monthlyIncome);
  const displayedExpense = monthlySummary.totalExpense;
  const netSavings = displayedIncome - displayedExpense;

  return (
    <div className="dashboard container">
      {/* ── Cabeçalho Executivo ── */}
      <header className="dashboard__header anim-fade-up">
        <div>
          <div className="dashboard__badges-row">
            <span className="dashboard__date-badge">
              <Calendar size={13} /> {currentDateFormatted}
            </span>
            <span className="dashboard__vip-badge">
              <Building2 size={12} /> {hasPortfolioAccess ? 'Cliente Premium AFIC' : 'Cliente AFIC'}
            </span>
          </div>

          <h1 className="dashboard__name">Olá, {userName.split(' ')[0]}</h1>
          <p className="dashboard__greeting">
            Resumo do seu momento financeiro e próximos passos com seu consultor.
          </p>
        </div>

        <div className="dashboard__header-actions">
          <span className={`afic-badge ${statusInfo.badge}`} style={{ padding: '0.55rem 1.15rem', fontSize: '0.85rem' }}>
            <Activity size={15} /> Saúde Financeira: {statusInfo.label}
          </span>
        </div>
      </header>

      {/* ── CAMADA 1: Recados do Consultor + Foco do Momento ── */}
      {messages.length > 0 && (
        <div className="dashboard__messages anim-fade-up">
          {messages.map((msg) => (
            <div key={msg.id} className="dashboard__message-card" role="alert">
              <div className="dashboard__message-icon">
                <MessageSquare size={22} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem', gap: '0.5rem' }}>
                  <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                    Orientação do seu Consultor
                  </h3>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {new Date(msg.created_at).toLocaleDateString('pt-BR')}
                  </span>
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.925rem', lineHeight: 1.5, margin: '0.5rem 0 0.85rem', whiteSpace: 'pre-wrap' }}>
                  {msg.message}
                </p>
                <button
                  type="button"
                  onClick={() => handleMarkMessageRead(msg.id)}
                  className="dashboard__message-read-btn"
                  aria-label="Marcar mensagem do consultor como lida"
                >
                  <CheckCircle2 size={16} /> Marcar como lida
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <AiFinancialAdvisorWidget
        financialProfile={{
          monthly_income: Number(metrics.monthlyIncome),
          fixed_costs: Number(metrics.fixedCosts),
          total_equity: Number(metrics.totalEquity),
          total_debt: Number(metrics.totalDebt),
          health_score: metrics.healthScore,
          risk_profile: riskProfile,
          buckets,
          raw_onboarding_data: profile?.raw_onboarding_data || null,
        }}
        monthlySummary={{
          totalIncome: displayedIncome,
          totalExpense: displayedExpense,
        }}
        userName={userName}
        className="anim-fade-up"
      />

      {/* ── CAMADA 2: Panorama em 4 KPIs (Bento Grid) — 2×2 compacto no celular ── */}
      <BentoGrid className="anim-fade-up dashboard__kpis">
        <BentoStat
          colSpan={3}
          label="Patrimônio Acumulado"
          value={formatCurrency(metrics.totalEquity)}
          variant="brand"
          icon={Building2}
          footerText={
            <>
              Reserva líquida: <strong>{metrics.emergencyFundMonths} meses</strong>
            </>
          }
        />

        <BentoStat
          colSpan={3}
          label="Score de Saúde"
          value={metrics.healthScore}
          subValue="/100"
          variant="health"
          icon={ShieldCheck}
          progress={metrics.healthScore}
          footerText={
            <>
              Perfil: <strong style={{ textTransform: 'capitalize' }}>{riskProfile}</strong> • {statusInfo.label}
            </>
          }
        />

        <BentoStat
          colSpan={3}
          label="Entradas do Mês"
          value={<span style={{ color: 'var(--success)' }}>{formatCurrency(displayedIncome)}</span>}
          variant="income"
          icon={TrendingUp}
          footerText={monthlySummary.totalIncome > 0 ? 'Confirmadas nos lançamentos' : 'Renda líquida estimada'}
        />

        <BentoStat
          colSpan={3}
          label="Gastos do Mês"
          value={
            <span style={{ color: displayedExpense > 0 ? 'var(--danger)' : 'var(--text-primary)' }}>
              {formatCurrency(displayedExpense)}
            </span>
          }
          variant="expense"
          icon={TrendingDown}
          footerText={
            <>
              Saldo líquido:{' '}
              <strong style={{ color: netSavings >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                {formatCurrency(netSavings)}
              </strong>
            </>
          }
        />
      </BentoGrid>

      {/* ── CAMADA 3: Execução — Plano de Ação + Resumo dos 5 Baldes ── */}
      <BentoGrid className="anim-fade-up">
        <BentoCard colSpan={8} role="region" aria-label="Plano de Ação Estratégico">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.15rem', gap: '0.75rem' }}>
            <div>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ClipboardCheck size={19} color="var(--brand-primary)" />
                Seu Plano de Ação
              </h2>
              <p style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0' }}>
                Checklist estratégico definido junto ao seu consultor.
              </p>
            </div>
          </div>

          <ActionPlanWidget actions={actions} onActionToggle={handleToggleAction} />
        </BentoCard>

        <BentoCard colSpan={4} role="region" aria-label="Resumo dos 5 Baldes">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.1rem', gap: '0.5rem' }}>
            <div>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                {hasCustomBuckets ? '5 Baldes (Personalizado)' : '5 Baldes de Orçamento'}
              </h2>
              <p style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0' }}>
                Divisão recomendada de {formatCurrency(displayedIncome)}/mês.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.25rem' }}>
            {buckets.map((b, idx) => {
              const allocatedVal = displayedIncome * (b.percentage / 100);
              const cfg = BUCKET_CONFIG[b.type] || { color: '#EAB308', icon: TrendingUp };
              const IconComp = cfg.icon;

              return (
                <div
                  key={b.id || `${b.type}-${idx}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                    padding: '0.65rem 0.85rem',
                    borderRadius: 'var(--r-md)',
                    background: 'var(--bg-input)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0 }}>
                    <div
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: 'var(--r-sm)',
                        background: `${cfg.color}20`,
                        color: cfg.color,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <IconComp size={15} />
                    </div>
                    <span style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                      {b.label}
                    </span>
                  </div>

                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                      {formatCurrency(allocatedVal)}
                    </div>
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, color: cfg.color }}>
                      {b.percentage}%
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border-color)' }}>
            <Link
              to="/client/dinheiro/baldes"
              className="afic-btn afic-btn--ghost"
              style={{ justifyContent: 'space-between', textDecoration: 'none', fontSize: '0.85rem' }}
            >
              <span>Simular e ajustar os 5 Baldes</span>
              <ArrowRight size={15} />
            </Link>
            <Link
              to="/client/dinheiro/calendario"
              className="afic-btn afic-btn--ghost"
              style={{ justifyContent: 'space-between', textDecoration: 'none', fontSize: '0.85rem' }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                <CalendarDays size={15} /> Ver Calendário de Gastos Diários
              </span>
              <ArrowRight size={15} />
            </Link>
          </div>
        </BentoCard>
      </BentoGrid>
    </div>
  );
};
