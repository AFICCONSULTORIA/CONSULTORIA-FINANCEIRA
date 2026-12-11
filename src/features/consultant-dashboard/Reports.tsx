import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Download,
  BarChart2,
  PieChart as PieChartIcon,
  Loader2,
  ChevronLeft,
  ChevronRight,
  FileText,
  CheckCircle2,
  Circle,
  MessageCircle,
  Search,
  ExternalLink,
  Calendar,
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as BarTooltip,
} from 'recharts';
import toast from 'react-hot-toast';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { supabase } from '../../lib/supabase';
import { getEmergencyMonths, getLiquidReserve } from '../../utils/liquidity';
import { DEFAULT_BUCKETS } from '../../hooks/useFinancialProfile';
import type { ClientExecutivePdfProps } from './reports/ClientExecutivePdfDocument';
import { REPORT_TYPES, type ReportType } from './reports/reportTemplates';

interface ClientReportRow {
  id: string;
  full_name: string;
  email?: string | null;
  phone?: string | null;
  profile: {
    health_score: number;
    status: string;
    monthly_income: number;
    fixed_costs: number;
    total_debt: number;
    total_equity: number;
    risk_profile?: string | null;
    buckets?: any[] | null;
    raw_onboarding_data?: Record<string, any> | null;
  } | null;
  actionPlans: {
    id: string;
    title: string;
    description?: string;
    category?: 'urgent' | 'organization' | 'growth';
    status: 'pending' | 'completed';
    due_date?: string;
  }[];
  monthIncome: number;
  monthExpense: number;
}

const STATUS_COLORS: Record<string, string> = {
  excellent: 'var(--success)',
  good: '#60A5FA',
  attention: 'var(--warning)',
  critical: 'var(--danger)',
};

const STATUS_LABELS: Record<string, string> = {
  excellent: 'Excelente',
  good: 'Bom',
  attention: 'Atenção',
  critical: 'Crítico',
};

const formatCurrency = (val: number) =>
  Number(val || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload?.length) {
    return (
      <div style={{ background: 'var(--bg-card-solid)', padding: '0.5rem 0.85rem', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
        <p style={{ margin: 0, fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.82rem' }}>{payload[0].name}</p>
        <p style={{ margin: '0.15rem 0 0', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>{payload[0].value}</p>
      </div>
    );
  }
  return null;
};

export const Reports: React.FC = () => {
  const navigate = useNavigate();
  const today = useMemo(() => new Date(), []);

  const [activeTab, setActiveTab] = useState<'monthly' | 'consolidated'>('monthly');
  const [selectedYear, setSelectedYear] = useState(today.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(today.getMonth()); // 0-11
  const [searchTerm, setSearchTerm] = useState('');
  const [sentFilter, setSentFilter] = useState<'all' | 'pending' | 'sent'>('all');
  const [selectedReportType, setSelectedReportType] = useState<ReportType>('monthly_executive');

  const [loading, setLoading] = useState(true);
  const [clients, setClients] = useState<ClientReportRow[]>([]);
  const [generatingId, setGeneratingId] = useState<string | null>(null);

  const monthKey = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}`;
  const sentStorageKey = `afic_monthly_reports_sent_${monthKey}`;

  const [sentMap, setSentMap] = useState<Record<string, string>>({});

  // Carrega mapa de relatórios já marcados como enviados no mês selecionado
  useEffect(() => {
    try {
      const saved = localStorage.getItem(sentStorageKey);
      setSentMap(saved ? JSON.parse(saved) : {});
    } catch {
      setSentMap({});
    }
  }, [sentStorageKey]);

  const monthLabel = useMemo(() => {
    const raw = new Date(selectedYear, selectedMonth, 1).toLocaleDateString('pt-BR', {
      month: 'long',
      year: 'numeric',
    });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }, [selectedYear, selectedMonth]);

  useEffect(() => {
    fetchMonthlyData();
  }, [selectedYear, selectedMonth]);

  const fetchMonthlyData = async () => {
    setLoading(true);
    try {
      const pad = (n: number) => String(n).padStart(2, '0');
      const startDate = `${selectedYear}-${pad(selectedMonth + 1)}-01`;
      const lastDay = new Date(selectedYear, selectedMonth + 1, 0).getDate();
      const endDate = `${selectedYear}-${pad(selectedMonth + 1)}-${pad(lastDay)}`;

      const [usersRes, plansRes, txRes] = await Promise.all([
        supabase
          .from('users')
          .select(`
            id,
            full_name,
            email,
            phone,
            financial_profiles (
              health_score,
              status,
              monthly_income,
              fixed_costs,
              total_debt,
              total_equity,
              buckets,
              raw_onboarding_data
            )
          `)
          .eq('role', 'client')
          .order('full_name', { ascending: true }),
        supabase
          .from('action_plans')
          .select('id, user_id, title, description, category, status, due_date'),
        supabase
          .from('transactions')
          .select('user_id, amount, type, date')
          .gte('date', startDate)
          .lte('date', endDate),
      ]);

      if (usersRes.error) throw usersRes.error;

      const plansByUser: Record<string, ClientReportRow['actionPlans']> = {};
      (plansRes.data || []).forEach((p: any) => {
        if (!plansByUser[p.user_id]) plansByUser[p.user_id] = [];
        plansByUser[p.user_id].push(p);
      });

      const txByUser: Record<string, { income: number; expense: number }> = {};
      (txRes.data || []).forEach((t: any) => {
        if (!txByUser[t.user_id]) txByUser[t.user_id] = { income: 0, expense: 0 };
        const val = Number(t.amount) || 0;
        if (t.type === 'income') txByUser[t.user_id].income += val;
        else txByUser[t.user_id].expense += val;
      });

      const rows: ClientReportRow[] = (usersRes.data || []).map((u: any) => {
        const rawProfile = Array.isArray(u.financial_profiles)
          ? u.financial_profiles[0]
          : u.financial_profiles;
        return {
          id: u.id,
          full_name: u.full_name || u.email?.split('@')[0] || 'Cliente',
          email: u.email,
          phone: u.phone,
          profile: rawProfile || null,
          actionPlans: plansByUser[u.id] || [],
          monthIncome: txByUser[u.id]?.income || 0,
          monthExpense: txByUser[u.id]?.expense || 0,
        };
      });

      setClients(rows);
    } catch (err: any) {
      console.error('Erro ao carregar central de relatórios:', err);
      toast.error('Erro ao carregar dados de relatórios.');
    } finally {
      setLoading(false);
    }
  };

  const handlePrevMonth = () => {
    if (selectedMonth === 0) {
      setSelectedMonth(11);
      setSelectedYear(y => y - 1);
    } else {
      setSelectedMonth(m => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 11) {
      setSelectedMonth(0);
      setSelectedYear(y => y + 1);
    } else {
      setSelectedMonth(m => m + 1);
    }
  };

  const toggleSentStatus = (clientId: string) => {
    setSentMap(prev => {
      const next = { ...prev };
      if (next[clientId]) {
        delete next[clientId];
      } else {
        next[clientId] = new Date().toISOString();
      }
      try {
        localStorage.setItem(sentStorageKey, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const buildPdfProps = (client: ClientReportRow): ClientExecutivePdfProps => {
    const p = client.profile;
    const income = client.monthIncome > 0 ? client.monthIncome : Number(p?.monthly_income || 0);
    const fixedCosts = Number(p?.fixed_costs || 0);
    const totalDebt = Number(p?.total_debt || 0);
    const totalEquity = Number(p?.total_equity || 0);
    const savingRate = income > 0 ? Math.round(((income - fixedCosts) / income) * 100) : 0;

    const rawBuckets = Array.isArray(p?.buckets) && p.buckets.length > 0 ? p.buckets : DEFAULT_BUCKETS;

    let savedNotes = '';
    try {
      savedNotes = localStorage.getItem(`afic_consultant_report_note_${client.id}`) || '';
    } catch {}

    return {
      clientName: client.full_name,
      clientEmail: client.email || undefined,
      clientPhone: client.phone || undefined,
      consultantName: 'Consultor Especialista AFIC',
      date: new Date().toLocaleDateString('pt-BR'),
      referenceMonth: monthLabel,
      reportType: selectedReportType,
      healthScore: p?.health_score ?? 0,
      healthStatus: p?.status || 'good',
      monthlyIncome: income,
      fixedCosts,
      totalDebt,
      totalEquity,
      liquidReserve: getLiquidReserve(p),
      savingRate,
      emergencyFundMonths: getEmergencyMonths(p),
      riskProfile: p?.risk_profile || p?.raw_onboarding_data?.riskProfile || 'moderado',
      consultantNotes: savedNotes || undefined,
      profileSummary: p?.raw_onboarding_data
        ? {
            profession: p.raw_onboarding_data.profession,
            age: p.raw_onboarding_data.age,
            maritalStatus: p.raw_onboarding_data.maritalStatus,
            housingStatus: p.raw_onboarding_data.housingStatus,
            hasLifeInsurance: p.raw_onboarding_data.hasLifeInsurance,
            hasHealthInsurance: p.raw_onboarding_data.hasHealthInsurance,
            mainGoal: p.raw_onboarding_data.mainGoal,
            targetPassiveIncome: p.raw_onboarding_data.targetPassiveIncome,
          }
        : undefined,
      buckets: rawBuckets.map((b: any) => ({
        type: b.type,
        label: b.label,
        percentage: Number(b.percentage || 0),
        amount: (income * Number(b.percentage || 0)) / 100,
        description: b.description || 'Alocação planejada',
      })),
      actionPlans: client.actionPlans,
    };
  };

  const handleDownloadMonthlyPdf = async (client: ClientReportRow) => {
    setGeneratingId(client.id);
    try {
      // Import dinâmico para manter o bundle leve até o clique real
      const [{ pdf }, { ClientExecutivePdfDocument }] = await Promise.all([
        import('@react-pdf/renderer'),
        import('./reports/ClientExecutivePdfDocument'),
      ]);

      const props = buildPdfProps(client);
      const blob = await pdf(<ClientExecutivePdfDocument {...props} />).toBlob();

      const safeName = client.full_name.replace(/[^a-zA-Z0-9À-ÿ]+/g, '_');
      const fileName = `Relatorio_Mensal_AFIC_${safeName}_${monthKey}.pdf`;

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      toast.success(`PDF de ${client.full_name} (${monthLabel}) gerado!`);
    } catch (err: any) {
      console.error('Erro ao gerar PDF mensal:', err);
      toast.error('Erro ao gerar o PDF. Tente abrir o Dossiê 360 do cliente.');
    } finally {
      setGeneratingId(null);
    }
  };

  const handleSendWhatsApp = (client: ClientReportRow) => {
    const cleanPhone = (client.phone || '').replace(/\D/g, '');
    if (!cleanPhone) {
      toast.error(`Cadastre o telefone de ${client.full_name} no Dossiê para enviar via WhatsApp.`);
      return;
    }
    const phoneWithCountry = cleanPhone.startsWith('55') ? cleanPhone : `55${cleanPhone}`;
    const firstName = client.full_name.split(' ')[0];
    const score = client.profile?.health_score ?? 0;

    const text = encodeURIComponent(
      `Olá, ${firstName}! Tudo bem?\n\nSegue o seu Relatório Mensal da AFIC Consultoria referente a ${monthLabel} (Health Score: ${score}/100).\n\nEstou enviando o documento em PDF logo abaixo para analisarmos juntos sua evolução patrimonial e os próximos passos!`
    );

    window.open(`https://wa.me/${phoneWithCountry}?text=${text}`, '_blank', 'noopener,noreferrer');

    if (!sentMap[client.id]) {
      toggleSentStatus(client.id);
    }
  };

  const filteredClients = useMemo(() => {
    return clients.filter(c => {
      const matchesSearch =
        c.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (c.email || '').toLowerCase().includes(searchTerm.toLowerCase());
      const isSent = Boolean(sentMap[c.id]);
      const matchesSent =
        sentFilter === 'all' ||
        (sentFilter === 'sent' && isSent) ||
        (sentFilter === 'pending' && !isSent);
      return matchesSearch && matchesSent;
    });
  }, [clients, searchTerm, sentFilter, sentMap]);

  const sentCount = clients.filter(c => Boolean(sentMap[c.id])).length;
  const progressPct = clients.length > 0 ? Math.round((sentCount / clients.length) * 100) : 0;

  // Dados reais consolidados para a aba de gráficos
  const consolidatedStats = useMemo(() => {
    const counts: Record<string, number> = { excellent: 0, good: 0, attention: 0, critical: 0 };
    clients.forEach(c => {
      const s = c.profile?.status || 'good';
      counts[s] = (counts[s] || 0) + 1;
    });

    const pieData = Object.keys(counts)
      .filter(k => counts[k] > 0)
      .map(k => ({ name: STATUS_LABELS[k], value: counts[k], color: STATUS_COLORS[k] }));

    const scoreBarData = clients
      .slice(0, 10)
      .map(c => ({
        name: c.full_name.split(' ')[0],
        score: c.profile?.health_score ?? 0,
      }));

    return { pieData, scoreBarData };
  }, [clients]);

  if (loading) {
    return (
      <div style={{ display: 'flex', height: '70vh', alignItems: 'center', justifyContent: 'center' }}>
        <Loader2 className="anim-spin" size={38} color="var(--brand-primary)" />
      </div>
    );
  }

  return (
    <div style={{ padding: '1.5rem 1.25rem 6rem', maxWidth: '1220px', margin: '0 auto' }} className="anim-fade-up">
      {/* Cabeçalho */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }} className="hide-on-print">
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
            Central de Relatórios Mensais
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: '0.3rem 0 0' }}>
            Emita o PDF mensal de cada cliente, envie pelo WhatsApp e acompanhe quem já recebeu no mês.
          </p>
        </div>

        {/* Seletor de Mês de Referência */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 'var(--r-md)', padding: '0.3rem 0.45rem' }}>
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label="Mês anterior"
            style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: '0.35rem', display: 'flex' }}
          >
            <ChevronLeft size={18} />
          </button>
          <span style={{ minWidth: '150px', textAlign: 'center', fontWeight: 800, fontSize: '0.9rem', color: 'var(--text-primary)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}>
            <Calendar size={15} color="var(--brand-primary)" /> {monthLabel}
          </span>
          <button
            type="button"
            onClick={handleNextMonth}
            aria-label="Próximo mês"
            style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: '0.35rem', display: 'flex' }}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {/* Abas */}
      <nav
        aria-label="Abas de Relatórios"
        style={{ display: 'flex', gap: '0.4rem', borderBottom: '1px solid var(--border-color)', marginBottom: '1.5rem', overflowX: 'auto' }}
        className="hide-on-print"
      >
        <button
          type="button"
          onClick={() => setActiveTab('monthly')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.7rem 1.15rem',
            border: 'none',
            borderRadius: 'var(--r-md) var(--r-md) 0 0',
            borderBottom: activeTab === 'monthly' ? '2.5px solid var(--brand-primary)' : '2.5px solid transparent',
            background: activeTab === 'monthly' ? 'rgba(234, 179, 8, 0.08)' : 'transparent',
            color: activeTab === 'monthly' ? 'var(--brand-primary)' : 'var(--text-secondary)',
            fontWeight: activeTab === 'monthly' ? 800 : 600,
            fontSize: '0.88rem',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
          }}
        >
          <FileText size={16} />
          <span>Emissão Mensal ({sentCount}/{clients.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('consolidated')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.7rem 1.15rem',
            border: 'none',
            borderRadius: 'var(--r-md) var(--r-md) 0 0',
            borderBottom: activeTab === 'consolidated' ? '2.5px solid var(--brand-primary)' : '2.5px solid transparent',
            background: activeTab === 'consolidated' ? 'rgba(234, 179, 8, 0.08)' : 'transparent',
            color: activeTab === 'consolidated' ? 'var(--brand-primary)' : 'var(--text-secondary)',
            fontWeight: activeTab === 'consolidated' ? 800 : 600,
            fontSize: '0.88rem',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
          }}
        >
          <BarChart2 size={16} />
          <span>Visão Consolidada da Carteira</span>
        </button>
      </nav>

      {/* ABA 1: EMISSÃO MENSAL POR CLIENTE */}
      {activeTab === 'monthly' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Barra de progresso do mês */}
          <Card style={{ padding: '1.25rem 1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.65rem' }}>
              <div>
                <div style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                  Entregas de {monthLabel}
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  {sentCount} de {clients.length} cliente(s) marcados como enviados neste mês.
                </div>
              </div>
              <strong style={{ fontSize: '1.35rem', color: 'var(--brand-primary)' }}>{progressPct}%</strong>
            </div>
            <div className="afic-progress" style={{ height: '8px' }}>
              <div className="afic-progress__bar" style={{ width: `${progressPct}%`, background: 'var(--grad-brand)' }} />
            </div>
          </Card>

          {/* Filtros e Busca */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: '360px' }}>
              <Search size={16} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="text"
                placeholder="Buscar cliente por nome ou e-mail..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                style={{ paddingLeft: '2.3rem', width: '100%' }}
              />
            </div>

            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <select
                aria-label="Modelo de relatório para emissão"
                value={selectedReportType}
                onChange={e => setSelectedReportType(e.target.value as ReportType)}
                style={{
                  padding: '0.4rem 0.75rem',
                  borderRadius: 'var(--r-md)',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  border: '1px solid var(--border-brand)',
                  background: 'var(--bg-card)',
                  color: 'var(--text-primary)',
                  width: 'auto',
                }}
              >
                {REPORT_TYPES.map(rt => (
                  <option key={rt.id} value={rt.id}>
                    Modelo: {rt.shortLabel}
                  </option>
                ))}
              </select>

              {(
                [
                  { id: 'all', label: `Todos (${clients.length})` },
                  { id: 'pending', label: `Pendentes (${clients.length - sentCount})` },
                  { id: 'sent', label: `Enviados (${sentCount})` },
                ] as const
              ).map(f => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSentFilter(f.id)}
                  style={{
                    padding: '0.4rem 0.85rem',
                    borderRadius: 'var(--r-md)',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    border: '1px solid',
                    borderColor: sentFilter === f.id ? 'var(--brand-primary)' : 'var(--border-color)',
                    background: sentFilter === f.id ? 'var(--brand-primary)' : 'transparent',
                    color: sentFilter === f.id ? '#0A0A0C' : 'var(--text-secondary)',
                    cursor: 'pointer',
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Lista de Clientes */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {filteredClients.length === 0 ? (
              <Card style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
                Nenhum cliente encontrado com os filtros atuais.
              </Card>
            ) : (
              filteredClients.map(client => {
                const isSent = Boolean(sentMap[client.id]);
                const score = client.profile?.health_score ?? 0;
                const statusKey = client.profile?.status || 'good';
                const statusColor = STATUS_COLORS[statusKey] || STATUS_COLORS.good;

                return (
                  <Card
                    key={client.id}
                    style={{
                      padding: '1.15rem 1.35rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '1rem',
                      borderLeft: `4px solid ${isSent ? 'var(--success)' : statusColor}`,
                    }}
                  >
                    {/* Identificação & Resumo do Mês */}
                    <div style={{ minWidth: '240px', flex: '1 1 280px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: '1rem', color: 'var(--text-primary)' }}>{client.full_name}</strong>
                        <span
                          style={{
                            fontSize: '0.7rem',
                            fontWeight: 800,
                            padding: '0.15rem 0.5rem',
                            borderRadius: 'var(--r-full)',
                            background: `${statusColor}20`,
                            color: statusColor,
                          }}
                        >
                          Score {score}/100
                        </span>
                        {isSent && (
                          <span className="afic-badge afic-badge--success" style={{ fontSize: '0.68rem' }}>
                            ✓ Enviado em {new Date(sentMap[client.id]).toLocaleDateString('pt-BR')}
                          </span>
                        )}
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.9rem', marginTop: '0.4rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        <span>Patrimônio: <strong>{formatCurrency(client.profile?.total_equity || 0)}</strong></span>
                        <span>Entradas ({monthLabel.split(' ')[0]}): <strong style={{ color: 'var(--success)' }}>{formatCurrency(client.monthIncome)}</strong></span>
                        <span>Gastos ({monthLabel.split(' ')[0]}): <strong style={{ color: client.monthExpense > 0 ? 'var(--danger)' : 'var(--text-secondary)' }}>{formatCurrency(client.monthExpense)}</strong></span>
                      </div>
                    </div>

                    {/* Ações Mensais */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={generatingId === client.id}
                        onClick={() => handleDownloadMonthlyPdf(client)}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                      >
                        {generatingId === client.id ? (
                          <>
                            <Loader2 size={14} className="anim-spin" /> Gerando...
                          </>
                        ) : (
                          <>
                            <Download size={14} /> Emitir PDF
                          </>
                        )}
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleSendWhatsApp(client)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.4rem',
                          borderColor: 'rgba(34, 197, 94, 0.4)',
                          color: 'var(--success)',
                        }}
                      >
                        <MessageCircle size={14} /> WhatsApp
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => toggleSentStatus(client.id)}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                        title="Alternar status de envio do mês"
                      >
                        {isSent ? (
                          <>
                            <CheckCircle2 size={14} color="var(--success)" /> Enviado
                          </>
                        ) : (
                          <>
                            <Circle size={14} /> Marcar Enviado
                          </>
                        )}
                      </Button>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => navigate(`/consultor/client/${client.id}/relatorio`)}
                        title="Abrir prévia completa no Dossiê 360"
                      >
                        <ExternalLink size={14} />
                      </Button>
                    </div>
                  </Card>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ABA 2: VISÃO CONSOLIDADA DA CARTEIRA */}
      {activeTab === 'consolidated' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }} className="hide-on-print">
            <Button variant="outline" onClick={() => window.print()} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
              <Download size={16} /> Imprimir Consolidado
            </Button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
            <Card>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                <BarChart2 size={20} color="var(--brand-primary)" />
                <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0 }}>Health Score por Cliente</h3>
              </div>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
                Comparativo real do índice de saúde financeira da sua base atual.
              </p>
              <div style={{ height: '250px', width: '100%' }}>
                {consolidatedStats.scoreBarData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={consolidatedStats.scoreBarData}>
                      <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} domain={[0, 100]} />
                      <BarTooltip cursor={{ fill: 'rgba(255,255,255,0.05)' }} content={<CustomTooltip />} />
                      <Bar dataKey="score" fill="var(--brand-primary)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                    Sem dados suficientes
                  </div>
                )}
              </div>
            </Card>

            <Card>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                <PieChartIcon size={20} color="var(--info)" />
                <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0 }}>Distribuição de Status na Carteira</h3>
              </div>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
                Quantidade real de clientes em estado Crítico, Atenção, Bom ou Excelente.
              </p>
              <div style={{ height: '250px', width: '100%', display: 'flex', alignItems: 'center' }}>
                {consolidatedStats.pieData.length > 0 ? (
                  <>
                    <ResponsiveContainer width="60%" height="100%">
                      <PieChart>
                        <Pie data={consolidatedStats.pieData} cx="50%" cy="50%" innerRadius="60%" outerRadius="90%" paddingAngle={2} dataKey="value">
                          {consolidatedStats.pieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} stroke="transparent" />
                          ))}
                        </Pie>
                        <RechartsTooltip content={<CustomTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', paddingLeft: '1rem' }}>
                      {consolidatedStats.pieData.map(entry => (
                        <div key={entry.name} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                          <span style={{ width: '12px', height: '12px', borderRadius: '50%', background: entry.color }} />
                          {entry.name} ({entry.value})
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div style={{ width: '100%', textAlign: 'center', color: 'var(--text-muted)' }}>Sem clientes cadastrados</div>
                )}
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
};
