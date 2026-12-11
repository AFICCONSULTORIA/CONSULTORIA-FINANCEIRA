import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Shield, Plus, Users, Search, Loader2, Briefcase,
  Key, RefreshCw, Copy, Check, AlertTriangle, CheckCircle2, X, Lock, Eye, EyeOff,
  CreditCard, Sparkles, UserMinus, UserCheck, ArrowUpRight, ClipboardList,
  TrendingUp, UserPlus, Calendar, ArrowRight, BarChart3
} from 'lucide-react';
import { createClient } from '@supabase/supabase-js';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { PaginationBar } from '../../components/ui/PaginationBar';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { ClientOnboardingDetailsModal } from '../consultant-dashboard/components/ClientOnboardingDetailsModal';
import { DEFAULT_ADMIN_PAGE_SIZE, paginateItems } from '../../utils/pagination';
import toast from 'react-hot-toast';
import './AdminDashboard.css';

interface ManagedUser {
  id: string;
  full_name: string;
  email: string | null;
  role: 'client' | 'consultant' | 'admin';
  phone?: string | null;
  must_change_password?: boolean;
  has_portfolio_access?: boolean;
  subscription_status?: 'active' | 'cancelled' | 'inactive' | string;
  subscription_canceled_at?: string | null;
  subscription_cancel_reason?: string | null;
  stripe_customer_id?: string | null;
  stripe_subscription_id?: string | null;
  created_at?: string;
}

interface StripeSyncSummary {
  stripe_active_found: number;
  synced_active_users: number;
  synced_canceled_users: number;
  unmatched_active: Array<{
    subscription_id: string;
    customer_id: string;
    email: string | null;
    customer_name: string | null;
    status: string;
  }>;
}

export interface AdminDashboardProps {
  section?: 'overview' | 'usuarios' | 'assinaturas' | 'consultores';
}

type SortOrder = 'recent' | 'name';

const isSubscriptionActive = (u: ManagedUser) =>
  u.has_portfolio_access === true || u.subscription_status === 'active';

const isSubscriptionCancelled = (u: ManagedUser) =>
  !isSubscriptionActive(u) && (u.subscription_status === 'cancelled' || Boolean(u.subscription_canceled_at));

const formatShortDate = (iso?: string | null) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ section = 'overview' }) => {
  const { user: currentUser, setMockedRole } = useAuth();
  const navigate = useNavigate();

  // Lista de Usuários
  const [usersList, setUsersList] = useState<ManagedUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'client' | 'consultant' | 'admin'>('all');
  const [subscriptionFilter, setSubscriptionFilter] = useState<'all' | 'active' | 'cancelled' | 'inactive'>('all');
  const [onlyPendingReset, setOnlyPendingReset] = useState(false);
  const [sortOrder, setSortOrder] = useState<SortOrder>('recent');
  const [currentPage, setCurrentPage] = useState(1);

  // Cadastro de Novo Consultor
  const [consultantName, setConsultantName] = useState('');
  const [consultantEmail, setConsultantEmail] = useState('');
  const [consultantPassword, setConsultantPassword] = useState('Afic@123');
  const [forceFirstChange, setForceFirstChange] = useState(true);
  const [creatingConsultant, setCreatingConsultant] = useState(false);
  const [consultantMsg, setConsultantMsg] = useState('');

  // Modal de Redefinição de Senha
  const [selectedUser, setSelectedUser] = useState<ManagedUser | null>(null);
  const [tempPassword, setTempPassword] = useState('Afic@123');
  const [showTempPassword, setShowTempPassword] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);
  const [copiedMessage, setCopiedMessage] = useState(false);
  const [rpcErrorHelper, setRpcErrorHelper] = useState<string | null>(null);

  // Modal / Ação de Gerenciamento de Assinatura
  const [subscriptionModalUser, setSubscriptionModalUser] = useState<{ user: ManagedUser; targetStatus: boolean } | null>(null);
  const [subscriptionChangeReason, setSubscriptionChangeReason] = useState('');
  const [updatingSubscription, setUpdatingSubscription] = useState(false);

  // Sincronização direta com Stripe
  const [syncingStripe, setSyncingStripe] = useState(false);
  const [stripeSyncSummary, setStripeSyncSummary] = useState<StripeSyncSummary | null>(null);
  const [stripeSyncError, setStripeSyncError] = useState<string | null>(null);

  // Modal de Visualização do Questionário Inicial (27 respostas)
  const [onboardingModal, setOnboardingModal] = useState<{
    clientName: string;
    rawData: Record<string, any> | null;
  } | null>(null);
  const [loadingOnboardingId, setLoadingOnboardingId] = useState<string | null>(null);

  // Sincroniza filtros padrão e página ao trocar de aba
  useEffect(() => {
    setCurrentPage(1);
    setSearchTerm('');
    if (section === 'assinaturas') {
      setRoleFilter('client');
      setOnlyPendingReset(false);
    } else if (section === 'consultores') {
      setRoleFilter('consultant');
      setSubscriptionFilter('all');
      setOnlyPendingReset(false);
    } else if (section === 'usuarios') {
      setRoleFilter('all');
      setSubscriptionFilter('all');
    }
  }, [section]);

  // Volta à página 1 ao alterar qualquer filtro ou busca
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, roleFilter, subscriptionFilter, onlyPendingReset, sortOrder]);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoadingUsers(true);
    setRpcErrorHelper(null);

    try {
      const [rpcRes, dbRes] = await Promise.all([
        supabase.rpc('admin_get_all_users'),
        supabase.from('users').select('*').order('created_at', { ascending: false }),
      ]);

      const dbById = new Map<string, any>();
      if (!dbRes.error && dbRes.data) {
        for (const row of dbRes.data) {
          dbById.set(row.id, row);
        }
      }

      if (!rpcRes.error && Array.isArray(rpcRes.data)) {
        // Mescla campos de assinatura/Stripe de public.users caso a RPC no banco ainda esteja na versão anterior (Migration 18)
        const merged: ManagedUser[] = rpcRes.data.map((u: any) => {
          const dbRow = dbById.get(u.id);
          return {
            ...dbRow,
            ...u,
            has_portfolio_access:
              u.has_portfolio_access !== undefined ? u.has_portfolio_access : dbRow?.has_portfolio_access ?? false,
            subscription_status:
              u.subscription_status ?? dbRow?.subscription_status ?? (dbRow?.has_portfolio_access ? 'active' : 'inactive'),
            subscription_canceled_at: u.subscription_canceled_at ?? dbRow?.subscription_canceled_at ?? null,
            subscription_cancel_reason: u.subscription_cancel_reason ?? dbRow?.subscription_cancel_reason ?? null,
            stripe_customer_id: u.stripe_customer_id ?? dbRow?.stripe_customer_id ?? null,
            stripe_subscription_id: u.stripe_subscription_id ?? dbRow?.stripe_subscription_id ?? null,
          };
        });
        setUsersList(merged);
        setLoadingUsers(false);
        return;
      }

      if (dbRes.error) {
        console.error('Erro ao buscar usuários:', dbRes.error);
        toast.error('Erro ao carregar usuários.');
      } else if (dbRes.data) {
        setUsersList(dbRes.data);
      }
    } catch (err: any) {
      console.error('Erro geral ao listar usuários:', err);
    } finally {
      setLoadingUsers(false);
    }
  };

  // Sincronização manual 1-clique com o Stripe (reconcilia assinaturas ativas/canceladas por ID ou e-mail)
  const handleSyncStripe = async () => {
    setSyncingStripe(true);
    setStripeSyncError(null);
    setStripeSyncSummary(null);

    try {
      const { data, error } = await supabase.functions.invoke('sync-stripe-subscriptions', {
        body: {},
      });

      if (error) {
        throw new Error(error.message || 'Edge Function sync-stripe-subscriptions indisponível.');
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      const summary: StripeSyncSummary = {
        stripe_active_found: data?.stripe_active_found ?? 0,
        synced_active_users: data?.synced_active_users ?? 0,
        synced_canceled_users: data?.synced_canceled_users ?? 0,
        unmatched_active: data?.unmatched_active ?? [],
      };
      setStripeSyncSummary(summary);

      toast.success(
        `Stripe sincronizado: ${summary.synced_active_users} assinatura(s) ativa(s) vinculada(s) de ${summary.stripe_active_found} encontrada(s).`
      );
      await fetchUsers();
    } catch (err: any) {
      console.error('Erro ao sincronizar Stripe:', err);
      const msg =
        err?.message?.includes('Failed to send a request') || err?.message?.includes('404')
          ? 'A função "sync-stripe-subscriptions" ainda não foi publicada no Supabase. Faça o deploy dela via Supabase CLI (supabase functions deploy sync-stripe-subscriptions) com STRIPE_SECRET_KEY configurada.'
          : err?.message || 'Não foi possível sincronizar com o Stripe.';
      setStripeSyncError(msg);
      toast.error('Falha ao sincronizar com o Stripe.');
    } finally {
      setSyncingStripe(false);
    }
  };

  // Criação de consultor sem deslogar o admin atual
  const handleCreateConsultant = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingConsultant(true);
    setConsultantMsg('');

    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://jjizfczhilevxzunwqgj.supabase.co';
      const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_TleVNZ3XheqNbE97NWMCOQ_WAh_ypJO';

      const tempAuthClient = createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      });

      const { data: authData, error: authErr } = await tempAuthClient.auth.signUp({
        email: consultantEmail,
        password: consultantPassword,
      });

      if (authErr) throw authErr;

      if (authData.user) {
        const { error: dbErr } = await supabase.from('users').insert({
          id: authData.user.id,
          full_name: consultantName,
          email: consultantEmail,
          role: 'consultant',
          must_change_password: forceFirstChange,
        });

        if (dbErr) {
          console.warn('Erro ao inserir perfil do consultor:', dbErr);
        }

        toast.success(`Consultor ${consultantName} cadastrado com sucesso!`);
        setConsultantMsg(`Consultor ${consultantName} cadastrado com sucesso! O acesso está liberado.`);
        setConsultantName('');
        setConsultantEmail('');
        setConsultantPassword('Afic@123');
        fetchUsers();
      }
    } catch (err: any) {
      console.error(err);
      setConsultantMsg(`Erro: ${err.message}`);
      toast.error(`Erro ao cadastrar consultor: ${err.message}`);
    } finally {
      setCreatingConsultant(false);
    }
  };

  const handleOpenResetModal = (targetUser: ManagedUser) => {
    setSelectedUser(targetUser);
    setTempPassword('Afic@123');
    setShowTempPassword(false);
    setResetSuccess(false);
    setCopiedMessage(false);
    setRpcErrorHelper(null);
  };

  const handleConfirmReset = async () => {
    if (!selectedUser) return;
    setResetting(true);
    setRpcErrorHelper(null);

    try {
      const { error } = await supabase.rpc('admin_reset_user_password', {
        target_user_id: selectedUser.id,
        new_password: tempPassword,
      });

      if (error) {
        console.error('Erro na RPC admin_reset_user_password:', error);
        if (error.message?.toLowerCase().includes('function') && error.message?.toLowerCase().includes('does not exist')) {
          setRpcErrorHelper('A função "admin_reset_user_password" precisa ser criada no banco de dados. Execute o arquivo "supabase/migrations/18_admin_password_reset.sql" no SQL Editor do Supabase.');
        } else {
          setRpcErrorHelper(`Erro: ${error.message}`);
        }
        toast.error('Não foi possível redefinir a senha.');
        return;
      }

      toast.success('Senha redefinida com sucesso!');
      setResetSuccess(true);
      setUsersList(prev => prev.map(u => (u.id === selectedUser.id ? { ...u, must_change_password: true } : u)));
    } catch (err: any) {
      console.error(err);
      setRpcErrorHelper(`Falha na requisição: ${err.message}`);
    } finally {
      setResetting(false);
    }
  };

  const handleCopyMessage = () => {
    if (!selectedUser) return;
    const loginUrl = `${window.location.origin}/login`;
    const text = `Olá, ${selectedUser.full_name || 'Usuário'}! 🔐\n\nSua senha de acesso à plataforma AFIC Consultoria foi redefinida pelo administrador.\n\n🔑 Senha temporária: ${tempPassword}\n🌐 Acesse aqui: ${loginUrl}\n\nAo entrar com esta senha, você será solicitado(a) a cadastrar sua nova senha pessoal definitiva.`;

    navigator.clipboard.writeText(text);
    setCopiedMessage(true);
    toast.success('Mensagem copiada para a área de transferência!');
    setTimeout(() => setCopiedMessage(false), 3000);
  };

  const handleOpenSubscriptionModal = (user: ManagedUser, targetStatus: boolean) => {
    setSubscriptionModalUser({ user, targetStatus });
    setSubscriptionChangeReason(targetStatus ? '' : 'Cancelamento solicitado pela administração');
  };

  const handleConfirmSubscriptionChange = async () => {
    if (!subscriptionModalUser) return;
    const { user, targetStatus } = subscriptionModalUser;
    setUpdatingSubscription(true);

    try {
      let stripeCancelled = false;

      // Ao cancelar, tenta cancelar também a cobrança recorrente no Stripe via Edge Function
      if (!targetStatus) {
        try {
          const { data: fnData, error: fnErr } = await supabase.functions.invoke('cancel-stripe-subscription', {
            body: {
              userId: user.id,
              email: user.email,
              reason: subscriptionChangeReason || 'Cancelado pelo administrador',
            },
          });
          if (!fnErr && fnData?.success) {
            stripeCancelled = Boolean(fnData.stripe_cancelled);
          }
        } catch (stripeErr) {
          console.warn('Edge Function cancel-stripe-subscription indisponível, seguindo com atualização no banco:', stripeErr);
        }
      }

      const { error: rpcErr } = await supabase.rpc('admin_update_user_subscription', {
        target_user_id: user.id,
        access_status: targetStatus,
        reason: targetStatus ? null : (subscriptionChangeReason || 'Cancelado pelo administrador'),
      });

      if (rpcErr) {
        console.warn('RPC admin_update_user_subscription falhou, usando fallback direto:', rpcErr);
        const updatePayload: any = {
          has_portfolio_access: targetStatus,
          subscription_status: targetStatus ? 'active' : 'cancelled',
        };
        if (!targetStatus) {
          updatePayload.subscription_canceled_at = new Date().toISOString();
          updatePayload.subscription_cancel_reason = subscriptionChangeReason || 'Cancelado pelo administrador';
        }

        const { error: dbErr } = await supabase.from('users').update(updatePayload).eq('id', user.id);
        if (dbErr) {
          const { error: basicErr } = await supabase
            .from('users')
            .update({ has_portfolio_access: targetStatus })
            .eq('id', user.id);
          if (basicErr) throw basicErr;
        }
      }

      toast.success(
        targetStatus
          ? `Assinatura de ${user.full_name || 'cliente'} ativada com sucesso!`
          : stripeCancelled
          ? `Assinatura de ${user.full_name || 'cliente'} cancelada no Stripe e na plataforma!`
          : `Assinatura de ${user.full_name || 'cliente'} cancelada na plataforma!`
      );

      setUsersList(prev =>
        prev.map(u =>
          u.id === user.id
            ? {
                ...u,
                has_portfolio_access: targetStatus,
                subscription_status: targetStatus ? 'active' : 'cancelled',
                subscription_canceled_at: targetStatus ? null : new Date().toISOString(),
                subscription_cancel_reason: targetStatus ? null : subscriptionChangeReason,
              }
            : u
        )
      );

      setSubscriptionModalUser(null);
    } catch (err: any) {
      console.error('Erro ao atualizar assinatura:', err);
      toast.error(`Erro ao atualizar assinatura: ${err.message}`);
    } finally {
      setUpdatingSubscription(false);
    }
  };

  const handleOpenClientDiagnostic = (clientId: string) => {
    setMockedRole?.('consultant');
    navigate(`/consultor/client/${clientId}/visao`);
  };

  const handleViewOnboarding = async (client: ManagedUser) => {
    setLoadingOnboardingId(client.id);
    try {
      const { data, error } = await supabase
        .from('financial_profiles')
        .select('raw_onboarding_data')
        .eq('user_id', client.id)
        .maybeSingle();

      if (error) throw error;

      if (!data?.raw_onboarding_data) {
        toast('Este cliente ainda não concluiu o questionário inicial.', { icon: '📋' });
        return;
      }

      setOnboardingModal({
        clientName: client.full_name || client.email || 'Cliente',
        rawData: data.raw_onboarding_data,
      });
    } catch (err: any) {
      console.error('Erro ao carregar questionário do cliente:', err);
      toast.error('Não foi possível carregar o questionário inicial deste cliente.');
    } finally {
      setLoadingOnboardingId(null);
    }
  };

  // Métricas consolidadas
  const metrics = useMemo(() => {
    const clients = usersList.filter(u => u.role === 'client');
    const consultants = usersList.filter(u => u.role === 'consultant');
    const admins = usersList.filter(u => u.role === 'admin');
    const pendingReset = usersList.filter(u => u.must_change_password);

    const activeSubscribers = clients.filter(isSubscriptionActive);
    const cancelledSubscribers = clients.filter(isSubscriptionCancelled);
    const inactiveSubscribers = clients.filter(u => !isSubscriptionActive(u) && !isSubscriptionCancelled(u));

    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const recentSignups7d = usersList.filter(u => u.created_at && new Date(u.created_at).getTime() >= sevenDaysAgo).length;

    const conversionRate = clients.length > 0 ? Math.round((activeSubscribers.length / clients.length) * 100) : 0;
    const churnRate = clients.length > 0 ? Math.round((cancelledSubscribers.length / clients.length) * 100) : 0;

    const recentUsers = [...usersList]
      .sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime())
      .slice(0, 6);

    const recentCancellations = [...cancelledSubscribers]
      .sort(
        (a, b) =>
          new Date(b.subscription_canceled_at || b.created_at || 0).getTime() -
          new Date(a.subscription_canceled_at || a.created_at || 0).getTime()
      )
      .slice(0, 5);

    return {
      totalUsers: usersList.length,
      totalClients: clients.length,
      totalConsultants: consultants.length,
      totalAdmins: admins.length,
      totalPendingReset: pendingReset.length,
      totalActiveSubscribers: activeSubscribers.length,
      totalCancelledSubscribers: cancelledSubscribers.length,
      totalInactiveSubscribers: inactiveSubscribers.length,
      recentSignups7d,
      conversionRate,
      churnRate,
      recentUsers,
      recentCancellations,
    };
  }, [usersList]);

  // Lista filtrada e ordenada conforme a aba atual
  const filteredUsers = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    const filtered = usersList.filter(u => {
      const matchesSearch =
        !normalizedSearch ||
        (u.full_name?.toLowerCase() || '').includes(normalizedSearch) ||
        (u.email?.toLowerCase() || '').includes(normalizedSearch) ||
        (u.phone || '').toLowerCase().includes(normalizedSearch);

      const effectiveRoleFilter =
        section === 'assinaturas' ? 'client' : section === 'consultores' ? 'consultant' : roleFilter;

      const matchesRole = effectiveRoleFilter === 'all' || u.role === effectiveRoleFilter;
      const matchesPending = !onlyPendingReset || u.must_change_password === true;

      const active = isSubscriptionActive(u);
      const cancelled = isSubscriptionCancelled(u);
      const inactive = !active && !cancelled;

      const matchesSubscription =
        section === 'consultores' ||
        subscriptionFilter === 'all' ||
        (subscriptionFilter === 'active' && active) ||
        (subscriptionFilter === 'cancelled' && cancelled) ||
        (subscriptionFilter === 'inactive' && inactive);

      return matchesSearch && matchesRole && matchesPending && matchesSubscription;
    });

    return filtered.sort((a, b) => {
      if (sortOrder === 'name') {
        return (a.full_name || a.email || '').localeCompare(b.full_name || b.email || '', 'pt-BR');
      }
      return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
    });
  }, [usersList, searchTerm, roleFilter, subscriptionFilter, onlyPendingReset, sortOrder, section]);

  // Paginação estrita: 15 registros por página
  const pagination = useMemo(
    () => paginateItems(filteredUsers, currentPage, DEFAULT_ADMIN_PAGE_SIZE),
    [filteredUsers, currentPage]
  );

  const sectionTitleMap: Record<NonNullable<AdminDashboardProps['section']>, { title: string; subtitle: string }> = {
    overview: {
      title: 'Visão Geral',
      subtitle: 'Painel executivo de contas, conversão Premium, cancelamentos e saúde operacional.',
    },
    usuarios: {
      title: 'Usuários & Senhas',
      subtitle: 'Gestão completa de contas, senhas temporárias, questionário inicial e dossiê (15 por página).',
    },
    assinaturas: {
      title: 'Assinaturas Premium',
      subtitle: 'Controle de acesso à Carteira AFIC, O Plano e Academia AFIC com motivos de cancelamento (15 por página).',
    },
    consultores: {
      title: 'Equipe de Consultores',
      subtitle: 'Especialistas ativos e cadastro de novos consultores sem encerrar sua sessão.',
    },
  };

  const currentSectionInfo = sectionTitleMap[section];

  const renderUserRow = (u: ManagedUser, mode: 'usuarios' | 'assinaturas' | 'consultores') => {
    const isCurrentAdmin = u.id === currentUser?.id;
    const isPending = Boolean(u.must_change_password);
    const active = isSubscriptionActive(u);
    const cancelled = isSubscriptionCancelled(u);

    return (
      <div key={u.id} className={`admin-row ${isPending ? 'admin-row--pending' : ''}`}>
        <div className="admin-row__main">
          <div
            className="admin-row__avatar"
            style={{
              background:
                u.role === 'admin'
                  ? 'linear-gradient(135deg, rgba(59, 130, 246, 0.2), rgba(147, 51, 234, 0.2))'
                  : u.role === 'consultant'
                  ? 'linear-gradient(135deg, rgba(234, 179, 8, 0.22), rgba(245, 158, 11, 0.12))'
                  : 'rgba(148, 163, 184, 0.12)',
              color:
                u.role === 'admin'
                  ? 'var(--info)'
                  : u.role === 'consultant'
                  ? 'var(--brand-primary)'
                  : 'var(--text-primary)',
            }}
          >
            {(u.full_name || u.email || 'U').charAt(0).toUpperCase()}
          </div>

          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
              <strong style={{ color: 'var(--text-primary)', fontSize: '0.92rem' }}>
                {u.full_name || 'Sem nome cadastrado'}
              </strong>
              {isCurrentAdmin && (
                <span
                  style={{
                    fontSize: '0.68rem',
                    padding: '0.1rem 0.4rem',
                    borderRadius: '4px',
                    background: 'rgba(234, 179, 8, 0.2)',
                    color: 'var(--brand-primary)',
                    fontWeight: 700,
                  }}
                >
                  VOCÊ
                </span>
              )}
              {mode === 'usuarios' && (
                <span
                  style={{
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    padding: '0.12rem 0.5rem',
                    borderRadius: '9999px',
                    background:
                      u.role === 'admin'
                        ? 'rgba(59, 130, 246, 0.12)'
                        : u.role === 'consultant'
                        ? 'rgba(234, 179, 8, 0.14)'
                        : 'rgba(148, 163, 184, 0.12)',
                    color:
                      u.role === 'admin'
                        ? 'var(--info)'
                        : u.role === 'consultant'
                        ? 'var(--brand-primary)'
                        : 'var(--text-secondary)',
                  }}
                >
                  {u.role === 'admin' ? 'Admin' : u.role === 'consultant' ? 'Consultor' : 'Cliente'}
                </span>
              )}
            </div>

            <div className="admin-row__meta">
              <span>{u.email || 'E-mail não informado'}</span>
              {u.phone && <span>• {u.phone}</span>}
              {u.created_at && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                  • <Calendar size={11} /> {formatShortDate(u.created_at)}
                </span>
              )}
            </div>

            {mode === 'assinaturas' && cancelled && (u.subscription_cancel_reason || u.subscription_canceled_at) && (
              <div className="admin-row__reason">
                <UserMinus size={12} />
                <span>
                  {u.subscription_cancel_reason || 'Cancelado'}
                  {u.subscription_canceled_at ? ` (${formatShortDate(u.subscription_canceled_at)})` : ''}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="admin-row__actions">
          {/* Status Premium para clientes */}
          {u.role === 'client' && (
            active ? (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  color: 'var(--brand-primary)',
                  background: 'rgba(234, 179, 8, 0.14)',
                  padding: '0.25rem 0.6rem',
                  borderRadius: '9999px',
                  border: '1px solid rgba(234, 179, 8, 0.3)',
                }}
                title={u.stripe_subscription_id ? `Stripe ID: ${u.stripe_subscription_id}` : 'Assinatura ativa'}
              >
                <Sparkles size={12} /> {u.stripe_subscription_id ? 'Premium (Stripe)' : 'Premium Ativo'}
              </span>
            ) : cancelled ? (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  color: 'var(--danger)',
                  background: 'rgba(239, 68, 68, 0.12)',
                  padding: '0.25rem 0.6rem',
                  borderRadius: '9999px',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                }}
              >
                <UserMinus size={12} /> Cancelada
              </span>
            ) : (
              <span
                style={{
                  fontSize: '0.74rem',
                  color: 'var(--text-muted)',
                  padding: '0.25rem 0.6rem',
                  borderRadius: '9999px',
                  border: '1px solid var(--border-color)',
                }}
              >
                Sem Assinatura
              </span>
            )
          )}

          {/* Status da senha (em Usuários e Consultores) */}
          {mode !== 'assinaturas' &&
            (isPending ? (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  color: '#eab308',
                  background: 'rgba(234, 179, 8, 0.12)',
                  padding: '0.25rem 0.55rem',
                  borderRadius: '9999px',
                  border: '1px solid rgba(234, 179, 8, 0.3)',
                }}
              >
                <AlertTriangle size={12} /> Senha Temp.
              </span>
            ) : (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  fontSize: '0.74rem',
                  color: 'var(--text-muted)',
                }}
              >
                <CheckCircle2 size={13} color="var(--success, #10b981)" /> Senha OK
              </span>
            ))}

          {/* Botão Senha (Usuários e Consultores) */}
          {mode !== 'assinaturas' && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleOpenResetModal(u)}
              style={{ gap: '0.35rem', fontSize: '0.78rem' }}
            >
              <Key size={13} /> Senha
            </Button>
          )}

          {/* Questionário Inicial (Clientes) */}
          {u.role === 'client' && (
            <Button
              variant="outline"
              size="sm"
              disabled={loadingOnboardingId === u.id}
              onClick={() => handleViewOnboarding(u)}
              style={{ gap: '0.35rem', fontSize: '0.78rem' }}
              title="Ver respostas do questionário inicial"
            >
              {loadingOnboardingId === u.id ? <Loader2 size={13} className="anim-spin" /> : <ClipboardList size={13} />}
              Questionário
            </Button>
          )}

          {/* Abrir Dossiê 360 (Clientes) */}
          {u.role === 'client' && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleOpenClientDiagnostic(u.id)}
              style={{
                gap: '0.3rem',
                fontSize: '0.78rem',
                borderColor: 'var(--border-brand)',
                color: 'var(--brand-primary)',
              }}
            >
              <Briefcase size={13} /> Dossiê <ArrowUpRight size={12} />
            </Button>
          )}

          {/* Ativar / Cancelar Assinatura (na aba Assinaturas e Usuários) */}
          {u.role === 'client' && mode === 'assinaturas' && (
            active ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleOpenSubscriptionModal(u, false)}
                style={{
                  gap: '0.35rem',
                  fontSize: '0.78rem',
                  borderColor: 'rgba(239, 68, 68, 0.4)',
                  color: 'var(--danger)',
                }}
              >
                <UserMinus size={13} /> Cancelar
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={() => handleOpenSubscriptionModal(u, true)}
                style={{ gap: '0.35rem', fontSize: '0.78rem' }}
              >
                <UserCheck size={13} /> Ativar Premium
              </Button>
            )
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="admin-page anim-fade-up">
      {/* Header */}
      <header className="admin-header">
        <div className="admin-header__identity">
          <div className="admin-header__badge-icon">
            <Shield size={24} />
          </div>
          <div>
            <div className="admin-header__title-row">
              <h1 className="admin-header__title">{currentSectionInfo.title}</h1>
              <span className="admin-header__pill">AFIC ADMIN</span>
            </div>
            <p className="admin-header__subtitle">{currentSectionInfo.subtitle}</p>
          </div>
        </div>

        <div className="admin-header__actions">
          {(section === 'overview' || section === 'assinaturas') && (
            <Button onClick={handleSyncStripe} disabled={syncingStripe} style={{ gap: '0.5rem' }}>
              <CreditCard size={15} className={syncingStripe ? 'anim-spin' : ''} />
              {syncingStripe ? 'Sincronizando Stripe...' : 'Sincronizar Stripe'}
            </Button>
          )}
          <Button variant="outline" onClick={fetchUsers} disabled={loadingUsers} style={{ gap: '0.5rem' }}>
            <RefreshCw size={15} className={loadingUsers ? 'anim-spin' : ''} />
            Atualizar
          </Button>
        </div>
      </header>

      {/* Banner de resultado / alerta da sincronização com o Stripe */}
      {(stripeSyncSummary || stripeSyncError) && (section === 'overview' || section === 'assinaturas') && (
        <Card
          style={{
            marginBottom: '1.25rem',
            borderColor: stripeSyncError
              ? 'rgba(239, 68, 68, 0.45)'
              : stripeSyncSummary && stripeSyncSummary.unmatched_active.length > 0
              ? 'rgba(234, 179, 8, 0.5)'
              : 'rgba(16, 185, 129, 0.45)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
            <div style={{ flex: 1 }}>
              {stripeSyncError ? (
                <>
                  <strong style={{ color: 'var(--danger)', fontSize: '0.9rem', display: 'block', marginBottom: '0.3rem' }}>
                    Não foi possível sincronizar com o Stripe
                  </strong>
                  <p style={{ margin: 0, fontSize: '0.83rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                    {stripeSyncError}
                  </p>
                </>
              ) : stripeSyncSummary ? (
                <>
                  <strong style={{ color: 'var(--text-primary)', fontSize: '0.92rem', display: 'block', marginBottom: '0.35rem' }}>
                    Sincronização Stripe concluída: {stripeSyncSummary.synced_active_users} de {stripeSyncSummary.stripe_active_found} assinatura(s) ativa(s) vinculada(s)
                  </strong>
                  {stripeSyncSummary.unmatched_active.length > 0 ? (
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                      <p style={{ margin: '0 0 0.45rem', color: '#eab308', fontWeight: 600 }}>
                        {stripeSyncSummary.unmatched_active.length} assinatura(s) ativa(s) no Stripe estão com e-mail diferente de qualquer conta cadastrada no AFIC:
                      </p>
                      <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
                        {stripeSyncSummary.unmatched_active.map(item => (
                          <li key={item.subscription_id}>
                            <strong>{item.email || 'Sem e-mail no Stripe'}</strong>
                            {item.customer_name ? ` (${item.customer_name})` : ''} — <code>{item.subscription_id}</code>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      Todas as assinaturas ativas encontradas no Stripe já estão vinculadas às contas correspondentes na plataforma.
                    </p>
                  )}
                </>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => {
                setStripeSyncSummary(null);
                setStripeSyncError(null);
              }}
              style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '0.2rem' }}
              aria-label="Fechar aviso"
            >
              <X size={16} />
            </button>
          </div>
        </Card>
      )}

      {/* ====================================================================
          ABA 1: VISÃO GERAL (Painel Executivo Bento Grid)
         ==================================================================== */}
      {section === 'overview' && (
        <>
          {/* 4 KPIs Executivos */}
          <div className="admin-kpi-grid">
            <Card
              className="admin-kpi-card"
              onClick={() => {
                setSubscriptionFilter('active');
                navigate('/admin/assinaturas');
              }}
            >
              <div className="admin-kpi-card__top">
                <div>
                  <span className="admin-kpi-card__label">Assinantes Premium</span>
                  <h3 className="admin-kpi-card__value" style={{ color: 'var(--brand-primary)' }}>
                    {metrics.totalActiveSubscribers}
                  </h3>
                </div>
                <div className="admin-kpi-card__icon" style={{ background: 'rgba(234, 179, 8, 0.14)', color: 'var(--brand-primary)' }}>
                  <CreditCard size={20} />
                </div>
              </div>
              <div className="admin-kpi-card__meta">
                <span>Conversão da base</span>
                <strong style={{ color: 'var(--brand-primary)' }}>{metrics.conversionRate}% dos clientes</strong>
              </div>
            </Card>

            <Card
              className="admin-kpi-card"
              onClick={() => {
                setSubscriptionFilter('cancelled');
                navigate('/admin/assinaturas');
              }}
            >
              <div className="admin-kpi-card__top">
                <div>
                  <span className="admin-kpi-card__label">Assinaturas Canceladas</span>
                  <h3
                    className="admin-kpi-card__value"
                    style={{ color: metrics.totalCancelledSubscribers > 0 ? 'var(--danger)' : 'var(--text-primary)' }}
                  >
                    {metrics.totalCancelledSubscribers}
                  </h3>
                </div>
                <div className="admin-kpi-card__icon" style={{ background: 'rgba(239, 68, 68, 0.12)', color: 'var(--danger)' }}>
                  <UserMinus size={20} />
                </div>
              </div>
              <div className="admin-kpi-card__meta">
                <span>Taxa de cancelamento</span>
                <strong style={{ color: metrics.churnRate > 15 ? 'var(--danger)' : 'var(--text-primary)' }}>
                  {metrics.churnRate}%
                </strong>
              </div>
            </Card>

            <Card className="admin-kpi-card" onClick={() => navigate('/admin/usuarios')}>
              <div className="admin-kpi-card__top">
                <div>
                  <span className="admin-kpi-card__label">Base Total de Contas</span>
                  <h3 className="admin-kpi-card__value">{metrics.totalUsers}</h3>
                </div>
                <div className="admin-kpi-card__icon" style={{ background: 'rgba(59, 130, 246, 0.12)', color: 'var(--info)' }}>
                  <Users size={20} />
                </div>
              </div>
              <div className="admin-kpi-card__meta">
                <span>{metrics.totalClients} clientes</span>
                <span>{metrics.totalConsultants} consultores • {metrics.totalAdmins} admin</span>
              </div>
            </Card>

            <Card
              className="admin-kpi-card"
              style={{
                borderColor: metrics.totalPendingReset > 0 ? 'rgba(234, 179, 8, 0.45)' : undefined,
              }}
              onClick={() => {
                setOnlyPendingReset(true);
                navigate('/admin/usuarios');
              }}
            >
              <div className="admin-kpi-card__top">
                <div>
                  <span className="admin-kpi-card__label">Senhas Temporárias</span>
                  <h3
                    className="admin-kpi-card__value"
                    style={{ color: metrics.totalPendingReset > 0 ? '#eab308' : 'var(--text-primary)' }}
                  >
                    {metrics.totalPendingReset}
                  </h3>
                </div>
                <div
                  className="admin-kpi-card__icon"
                  style={{
                    background: metrics.totalPendingReset > 0 ? 'rgba(234, 179, 8, 0.16)' : 'var(--bg-input)',
                    color: metrics.totalPendingReset > 0 ? '#eab308' : 'var(--text-muted)',
                  }}
                >
                  <Key size={20} />
                </div>
              </div>
              <div className="admin-kpi-card__meta">
                <span>Novos últimos 7 dias</span>
                <strong style={{ color: 'var(--success, #10b981)' }}>+{metrics.recentSignups7d} contas</strong>
              </div>
            </Card>
          </div>

          {/* Bento Linha 1: Distribuição Premium + Ações Rápidas */}
          <div className="admin-bento-grid">
            <Card>
              <div className="admin-section-head">
                <div>
                  <h2 className="admin-section-title">
                    <BarChart3 size={18} color="var(--brand-primary)" />
                    Saúde da Base de Clientes
                  </h2>
                  <p className="admin-section-desc">
                    Clique em qualquer segmento para abrir a lista filtrada em Assinaturas.
                  </p>
                </div>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                  {metrics.totalClients} clientes
                </span>
              </div>

              <div className="admin-dist-list">
                {[
                  {
                    key: 'active' as const,
                    label: 'Premium Ativos (Carteira + Plano + Academia)',
                    count: metrics.totalActiveSubscribers,
                    color: 'var(--brand-primary)',
                  },
                  {
                    key: 'inactive' as const,
                    label: 'Sem Assinatura (Oportunidade de Upgrade)',
                    count: metrics.totalInactiveSubscribers,
                    color: '#3b82f6',
                  },
                  {
                    key: 'cancelled' as const,
                    label: 'Assinaturas Canceladas (Retenção)',
                    count: metrics.totalCancelledSubscribers,
                    color: 'var(--danger)',
                  },
                ].map(seg => {
                  const pct = metrics.totalClients > 0 ? Math.round((seg.count / metrics.totalClients) * 100) : 0;
                  return (
                    <button
                      key={seg.key}
                      type="button"
                      className="admin-dist-row"
                      onClick={() => {
                        setSubscriptionFilter(seg.key);
                        navigate('/admin/assinaturas');
                      }}
                    >
                      <div className="admin-dist-row__top">
                        <span className="admin-dist-row__label">{seg.label}</span>
                        <span className="admin-dist-row__val">
                          {seg.count} ({pct}%)
                        </span>
                      </div>
                      <div className="admin-dist-track">
                        <div className="admin-dist-fill" style={{ width: `${pct}%`, background: seg.color }} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </Card>

            <Card>
              <div className="admin-section-head">
                <div>
                  <h2 className="admin-section-title">
                    <TrendingUp size={18} color="var(--brand-primary)" />
                    Ações Rápidas
                  </h2>
                  <p className="admin-section-desc">Atalhos diretos para a operação diária do Admin.</p>
                </div>
              </div>

              <div className="admin-quick-grid">
                <button type="button" className="admin-quick-btn" onClick={() => navigate('/admin/usuarios')}>
                  <Users size={18} color="var(--brand-primary)" />
                  <span className="admin-quick-btn__title">Usuários & Senhas</span>
                  <span className="admin-quick-btn__desc">Buscar contas, resetar senhas e ver questionário.</span>
                </button>

                <button type="button" className="admin-quick-btn" onClick={() => navigate('/admin/assinaturas')}>
                  <CreditCard size={18} color="var(--brand-primary)" />
                  <span className="admin-quick-btn__title">Assinaturas Premium</span>
                  <span className="admin-quick-btn__desc">Ativar acessos ou revisar cancelamentos.</span>
                </button>

                <button type="button" className="admin-quick-btn" onClick={() => navigate('/admin/consultores')}>
                  <UserPlus size={18} color="var(--brand-primary)" />
                  <span className="admin-quick-btn__title">Novo Consultor</span>
                  <span className="admin-quick-btn__desc">Cadastrar especialista sem sair da sua conta.</span>
                </button>

                <button
                  type="button"
                  className="admin-quick-btn"
                  onClick={() => {
                    setMockedRole?.('consultant');
                    navigate('/consultor');
                  }}
                >
                  <Briefcase size={18} color="var(--brand-primary)" />
                  <span className="admin-quick-btn__title">Portal Consultor</span>
                  <span className="admin-quick-btn__desc">Abrir carteira de clientes e relatórios mensais.</span>
                </button>
              </div>
            </Card>
          </div>

          {/* Bento Linha 2: Cadastros Recentes + Cancelamentos Recentes */}
          <div className="admin-bento-grid">
            <Card>
              <div className="admin-section-head">
                <div>
                  <h2 className="admin-section-title">
                    <UserPlus size={18} color="var(--brand-primary)" />
                    Cadastros Mais Recentes
                  </h2>
                  <p className="admin-section-desc">Últimas 6 contas registradas na plataforma.</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => navigate('/admin/usuarios')} style={{ gap: '0.35rem' }}>
                  Ver todos <ArrowRight size={14} />
                </Button>
              </div>

              {loadingUsers ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem 0' }}>
                  <Loader2 size={24} className="anim-spin" color="var(--brand-primary)" />
                </div>
              ) : metrics.recentUsers.length === 0 ? (
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Nenhum cadastro encontrado.</p>
              ) : (
                <div className="admin-list">
                  {metrics.recentUsers.map(u => (
                    <div key={u.id} className="admin-row" style={{ padding: '0.7rem 0.85rem' }}>
                      <div style={{ minWidth: 0 }}>
                        <strong style={{ fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                          {u.full_name || 'Sem nome'}
                        </strong>
                        <div className="admin-row__meta">
                          <span>{u.email || 'Sem e-mail'}</span>
                          <span>• {formatShortDate(u.created_at)}</span>
                        </div>
                      </div>

                      <div className="admin-row__actions">
                        {u.role === 'client' ? (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={loadingOnboardingId === u.id}
                              onClick={() => handleViewOnboarding(u)}
                              style={{ gap: '0.3rem', fontSize: '0.75rem' }}
                            >
                              <ClipboardList size={12} /> Questionário
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenClientDiagnostic(u.id)}
                              style={{ gap: '0.3rem', fontSize: '0.75rem', color: 'var(--brand-primary)', borderColor: 'var(--border-brand)' }}
                            >
                              Dossiê <ArrowUpRight size={12} />
                            </Button>
                          </>
                        ) : (
                          <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--brand-primary)' }}>
                            {u.role === 'admin' ? 'Admin' : 'Consultor'}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card>
              <div className="admin-section-head">
                <div>
                  <h2 className="admin-section-title">
                    <UserMinus size={18} color="var(--danger)" />
                    Cancelamentos Recentes
                  </h2>
                  <p className="admin-section-desc">Motivos informados para apoiar retenção.</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSubscriptionFilter('cancelled');
                    navigate('/admin/assinaturas');
                  }}
                  style={{ gap: '0.35rem' }}
                >
                  Ver todos <ArrowRight size={14} />
                </Button>
              </div>

              {loadingUsers ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem 0' }}>
                  <Loader2 size={24} className="anim-spin" color="var(--brand-primary)" />
                </div>
              ) : metrics.recentCancellations.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-muted)' }}>
                  <CheckCircle2 size={28} color="var(--success, #10b981)" style={{ margin: '0 auto 0.5rem' }} />
                  <p style={{ fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 0.25rem' }}>
                    Nenhum cancelamento registrado
                  </p>
                  <p style={{ fontSize: '0.8rem', margin: 0 }}>Sua retenção Premium está 100% saudável.</p>
                </div>
              ) : (
                <div className="admin-list">
                  {metrics.recentCancellations.map(u => (
                    <div key={u.id} className="admin-row" style={{ padding: '0.75rem 0.85rem' }}>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <strong style={{ fontSize: '0.86rem', color: 'var(--text-primary)' }}>
                          {u.full_name || u.email || 'Cliente'}
                        </strong>
                        <div className="admin-row__meta">
                          <span>{formatShortDate(u.subscription_canceled_at || u.created_at)}</span>
                        </div>
                        <div className="admin-row__reason">
                          <span>{u.subscription_cancel_reason || 'Motivo não informado'}</span>
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenSubscriptionModal(u, true)}
                        style={{ fontSize: '0.74rem', gap: '0.3rem' }}
                      >
                        <UserCheck size={12} /> Reativar
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </>
      )}

      {/* ====================================================================
          ABA 2: USUÁRIOS & SENHAS (Paginado: 15 por página)
         ==================================================================== */}
      {section === 'usuarios' && (
        <Card>
          <div className="admin-toolbar">
            <div>
              <h2 className="admin-section-title">
                <Users size={19} color="var(--brand-primary)" />
                Diretório de Contas ({filteredUsers.length})
              </h2>
              <p className="admin-section-desc">Exibindo até 15 contas por página para navegação ágil.</p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
              <div className="admin-search">
                <Search size={15} color="var(--text-muted)" />
                <input
                  type="text"
                  placeholder="Buscar por nome, e-mail ou telefone..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0 }}
                    aria-label="Limpar busca"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              <select
                value={sortOrder}
                onChange={e => setSortOrder(e.target.value as SortOrder)}
                aria-label="Ordenar contas"
                style={{ width: 'auto', minWidth: '150px', fontSize: '0.82rem', padding: '0.5rem 0.75rem' }}
              >
                <option value="recent">Mais recentes</option>
                <option value="name">Nome (A–Z)</option>
              </select>
            </div>
          </div>

          <div className="admin-filters-bar">
            <div className="admin-chip-group">
              {(['all', 'client', 'consultant', 'admin'] as const).map(role => (
                <button
                  key={role}
                  type="button"
                  className={`admin-chip ${roleFilter === role ? 'admin-chip--active' : ''}`}
                  onClick={() => setRoleFilter(role)}
                >
                  {role === 'all'
                    ? `Todos (${metrics.totalUsers})`
                    : role === 'client'
                    ? `Clientes (${metrics.totalClients})`
                    : role === 'consultant'
                    ? `Consultores (${metrics.totalConsultants})`
                    : `Admins (${metrics.totalAdmins})`}
                </button>
              ))}
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.8rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={onlyPendingReset}
                onChange={e => setOnlyPendingReset(e.target.checked)}
                style={{ width: 'auto', cursor: 'pointer' }}
              />
              Apenas senha temporária ({metrics.totalPendingReset})
            </label>
          </div>

          {loadingUsers ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '3rem 0', gap: '0.75rem', color: 'var(--text-muted)' }}>
              <Loader2 size={28} className="anim-spin" color="var(--brand-primary)" />
              <span>Carregando contas...</span>
            </div>
          ) : pagination.items.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
              <Users size={32} style={{ margin: '0 auto 0.65rem', opacity: 0.4 }} />
              <p style={{ fontWeight: 700, margin: '0 0 0.25rem' }}>Nenhuma conta encontrada</p>
              <p style={{ fontSize: '0.82rem', margin: 0 }}>Ajuste a busca ou os filtros aplicados.</p>
            </div>
          ) : (
            <>
              <div className="admin-list">{pagination.items.map(u => renderUserRow(u, 'usuarios'))}</div>
              <PaginationBar
                page={pagination.page}
                totalPages={pagination.totalPages}
                totalItems={pagination.totalItems}
                startIndex={pagination.startIndex}
                endIndex={pagination.endIndex}
                itemLabel="contas"
                onPageChange={setCurrentPage}
              />
            </>
          )}
        </Card>
      )}

      {/* ====================================================================
          ABA 3: ASSINATURAS PREMIUM (Somente Clientes, 15 por página)
         ==================================================================== */}
      {section === 'assinaturas' && (
        <>
          <div className="admin-kpi-grid">
            <Card
              className={`admin-kpi-card ${subscriptionFilter === 'all' ? 'admin-kpi-card--active' : ''}`}
              onClick={() => setSubscriptionFilter('all')}
            >
              <div className="admin-kpi-card__top">
                <div>
                  <span className="admin-kpi-card__label">Todos os Clientes</span>
                  <h3 className="admin-kpi-card__value">{metrics.totalClients}</h3>
                </div>
                <div className="admin-kpi-card__icon" style={{ background: 'rgba(148, 163, 184, 0.14)', color: 'var(--text-primary)' }}>
                  <Users size={20} />
                </div>
              </div>
              <div className="admin-kpi-card__meta">
                <span>Conversão geral</span>
                <strong>{metrics.conversionRate}%</strong>
              </div>
            </Card>

            <Card
              className={`admin-kpi-card ${subscriptionFilter === 'active' ? 'admin-kpi-card--active' : ''}`}
              onClick={() => setSubscriptionFilter('active')}
            >
              <div className="admin-kpi-card__top">
                <div>
                  <span className="admin-kpi-card__label">Premium Ativos</span>
                  <h3 className="admin-kpi-card__value" style={{ color: 'var(--brand-primary)' }}>
                    {metrics.totalActiveSubscribers}
                  </h3>
                </div>
                <div className="admin-kpi-card__icon" style={{ background: 'rgba(234, 179, 8, 0.14)', color: 'var(--brand-primary)' }}>
                  <Sparkles size={20} />
                </div>
              </div>
              <div className="admin-kpi-card__meta">
                <span>Acesso liberado</span>
                <strong style={{ color: 'var(--brand-primary)' }}>Filtrar ativos</strong>
              </div>
            </Card>

            <Card
              className={`admin-kpi-card ${subscriptionFilter === 'inactive' ? 'admin-kpi-card--active' : ''}`}
              onClick={() => setSubscriptionFilter('inactive')}
            >
              <div className="admin-kpi-card__top">
                <div>
                  <span className="admin-kpi-card__label">Sem Assinatura</span>
                  <h3 className="admin-kpi-card__value" style={{ color: 'var(--info)' }}>
                    {metrics.totalInactiveSubscribers}
                  </h3>
                </div>
                <div className="admin-kpi-card__icon" style={{ background: 'rgba(59, 130, 246, 0.12)', color: 'var(--info)' }}>
                  <TrendingUp size={20} />
                </div>
              </div>
              <div className="admin-kpi-card__meta">
                <span>Potencial de upgrade</span>
                <strong>Filtrar</strong>
              </div>
            </Card>

            <Card
              className={`admin-kpi-card ${subscriptionFilter === 'cancelled' ? 'admin-kpi-card--active' : ''}`}
              onClick={() => setSubscriptionFilter('cancelled')}
            >
              <div className="admin-kpi-card__top">
                <div>
                  <span className="admin-kpi-card__label">Canceladas</span>
                  <h3 className="admin-kpi-card__value" style={{ color: 'var(--danger)' }}>
                    {metrics.totalCancelledSubscribers}
                  </h3>
                </div>
                <div className="admin-kpi-card__icon" style={{ background: 'rgba(239, 68, 68, 0.12)', color: 'var(--danger)' }}>
                  <UserMinus size={20} />
                </div>
              </div>
              <div className="admin-kpi-card__meta">
                <span>Com motivo registrado</span>
                <strong>Filtrar</strong>
              </div>
            </Card>
          </div>

          <Card>
            <div className="admin-toolbar">
              <div>
                <h2 className="admin-section-title">
                  <CreditCard size={19} color="var(--brand-primary)" />
                  Clientes & Status Premium ({filteredUsers.length})
                </h2>
                <p className="admin-section-desc">
                  Ative ou cancele o acesso Premium e acompanhe motivos de cancelamento (15 clientes por página).
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                <div className="admin-search">
                  <Search size={15} color="var(--text-muted)" />
                  <input
                    type="text"
                    placeholder="Buscar cliente por nome, e-mail ou telefone..."
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                  />
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => setSearchTerm('')}
                      style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0 }}
                      aria-label="Limpar busca"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                <select
                  value={sortOrder}
                  onChange={e => setSortOrder(e.target.value as SortOrder)}
                  aria-label="Ordenar clientes"
                  style={{ width: 'auto', minWidth: '150px', fontSize: '0.82rem', padding: '0.5rem 0.75rem' }}
                >
                  <option value="recent">Mais recentes</option>
                  <option value="name">Nome (A–Z)</option>
                </select>
              </div>
            </div>

            {loadingUsers ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '3rem 0', gap: '0.75rem', color: 'var(--text-muted)' }}>
                <Loader2 size={28} className="anim-spin" color="var(--brand-primary)" />
                <span>Carregando assinaturas...</span>
              </div>
            ) : pagination.items.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
                <CreditCard size={32} style={{ margin: '0 auto 0.65rem', opacity: 0.4 }} />
                <p style={{ fontWeight: 700, margin: '0 0 0.25rem' }}>Nenhum cliente neste filtro</p>
                <p style={{ fontSize: '0.82rem', margin: 0 }}>Clique em outro card acima ou limpe a busca.</p>
              </div>
            ) : (
              <>
                <div className="admin-list">{pagination.items.map(u => renderUserRow(u, 'assinaturas'))}</div>
                <PaginationBar
                  page={pagination.page}
                  totalPages={pagination.totalPages}
                  totalItems={pagination.totalItems}
                  startIndex={pagination.startIndex}
                  endIndex={pagination.endIndex}
                  itemLabel="clientes"
                  onPageChange={setCurrentPage}
                />
              </>
            )}
          </Card>
        </>
      )}

      {/* ====================================================================
          ABA 4: EQUIPE DE CONSULTORES (15 por página + Cadastro lateral)
         ==================================================================== */}
      {section === 'consultores' && (
        <div className="admin-consultants-grid">
          <Card>
            <div className="admin-toolbar">
              <div>
                <h2 className="admin-section-title">
                  <Briefcase size={19} color="var(--brand-primary)" />
                  Consultores Ativos ({filteredUsers.length})
                </h2>
                <p className="admin-section-desc">Gerencie credenciais da equipe (15 por página).</p>
              </div>

              <div className="admin-search" style={{ minWidth: '220px' }}>
                <Search size={15} color="var(--text-muted)" />
                <input
                  type="text"
                  placeholder="Buscar consultor..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0 }}
                    aria-label="Limpar busca"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>

            {loadingUsers ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem 0' }}>
                <Loader2 size={28} className="anim-spin" color="var(--brand-primary)" />
              </div>
            ) : pagination.items.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-muted)' }}>
                <Briefcase size={30} style={{ margin: '0 auto 0.6rem', opacity: 0.4 }} />
                <p style={{ fontWeight: 700, margin: 0 }}>Nenhum consultor encontrado</p>
              </div>
            ) : (
              <>
                <div className="admin-list">{pagination.items.map(u => renderUserRow(u, 'consultores'))}</div>
                <PaginationBar
                  page={pagination.page}
                  totalPages={pagination.totalPages}
                  totalItems={pagination.totalItems}
                  startIndex={pagination.startIndex}
                  endIndex={pagination.endIndex}
                  itemLabel="consultores"
                  onPageChange={setCurrentPage}
                />
              </>
            )}
          </Card>

          <Card>
            <h2 className="admin-section-title" style={{ marginBottom: '1.25rem' }}>
              <Plus size={19} color="var(--brand-primary)" />
              Cadastrar Novo Consultor
            </h2>

            <form onSubmit={handleCreateConsultant} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="afic-label">Nome do Consultor</label>
                <input
                  type="text"
                  value={consultantName}
                  onChange={e => setConsultantName(e.target.value)}
                  placeholder="Ex: Roberto Silva"
                  required
                />
              </div>
              <div>
                <label className="afic-label">E-mail Profissional</label>
                <input
                  type="email"
                  value={consultantEmail}
                  onChange={e => setConsultantEmail(e.target.value)}
                  placeholder="consultor@afic.com"
                  required
                />
              </div>
              <div>
                <label className="afic-label">Senha Inicial / Temporária</label>
                <input
                  type="text"
                  value={consultantPassword}
                  onChange={e => setConsultantPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={forceFirstChange}
                  onChange={e => setForceFirstChange(e.target.checked)}
                  style={{ width: 'auto', cursor: 'pointer' }}
                />
                Exigir troca de senha no primeiro login
              </label>

              <Button style={{ marginTop: '0.25rem' }} disabled={creatingConsultant}>
                {creatingConsultant ? <Loader2 className="anim-spin" size={18} /> : 'Cadastrar Consultor'}
              </Button>

              {consultantMsg && (
                <div
                  style={{
                    padding: '0.85rem',
                    background: 'var(--bg-input)',
                    borderRadius: 'var(--r-md)',
                    fontSize: '0.8125rem',
                    color: consultantMsg.includes('Erro') ? 'var(--danger)' : 'var(--success, #10b981)',
                  }}
                >
                  {consultantMsg}
                </div>
              )}
            </form>
          </Card>
        </div>
      )}

      {/* ====================================================================
          MODAL: Redefinição de Senha (usando .confirm-overlay global)
         ==================================================================== */}
      {selectedUser && (
        <div className="confirm-overlay" role="dialog" aria-modal="true" aria-label="Redefinir senha">
          <div className="confirm-dialog anim-fade-up" style={{ maxWidth: '500px' }}>
            <button
              type="button"
              className="confirm-dialog__close"
              onClick={() => !resetting && setSelectedUser(null)}
              disabled={resetting}
              aria-label="Fechar"
            >
              <X size={18} />
            </button>

            <div className="confirm-dialog__head" style={{ marginBottom: '1.25rem' }}>
              <div className="confirm-dialog__icon confirm-dialog__icon--brand">
                <Key size={20} />
              </div>
              <div>
                <h3 className="confirm-dialog__title">Redefinir Senha de Acesso</h3>
                <p className="confirm-dialog__desc">{selectedUser.full_name || selectedUser.email}</p>
              </div>
            </div>

            {!resetSuccess ? (
              <>
                <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: '1rem', lineHeight: 1.5 }}>
                  Defina a senha temporária para <strong>{selectedUser.full_name || 'o usuário'}</strong>. No primeiro login, o sistema exigirá a troca para uma senha definitiva.
                </p>

                <div style={{ marginBottom: '1rem' }}>
                  <label className="afic-label">Senha Temporária</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showTempPassword ? 'text' : 'password'}
                      value={tempPassword}
                      onChange={e => setTempPassword(e.target.value)}
                      required
                      minLength={6}
                      style={{ paddingRight: '2.5rem' }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowTempPassword(!showTempPassword)}
                      style={{
                        position: 'absolute',
                        right: '0.75rem',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-muted)',
                        cursor: 'pointer',
                      }}
                    >
                      {showTempPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <div
                  style={{
                    background: 'rgba(59, 130, 246, 0.08)',
                    border: '1px solid rgba(59, 130, 246, 0.25)',
                    padding: '0.8rem',
                    borderRadius: 'var(--r-md)',
                    fontSize: '0.8rem',
                    color: 'var(--text-secondary)',
                    lineHeight: 1.45,
                    marginBottom: '1.15rem',
                    display: 'flex',
                    gap: '0.55rem',
                  }}
                >
                  <Lock size={16} color="var(--info)" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <span>O usuário terá o acesso bloqueado até cadastrar a nova senha pessoal.</span>
                </div>

                {rpcErrorHelper && (
                  <div
                    style={{
                      background: 'rgba(239, 68, 68, 0.1)',
                      border: '1px solid rgba(239, 68, 68, 0.3)',
                      padding: '0.8rem',
                      borderRadius: 'var(--r-md)',
                      fontSize: '0.8rem',
                      color: 'var(--danger)',
                      marginBottom: '1.15rem',
                    }}
                  >
                    <strong>Atenção:</strong> {rpcErrorHelper}
                  </div>
                )}

                <div className="confirm-dialog__actions">
                  <Button variant="outline" onClick={() => setSelectedUser(null)} disabled={resetting}>
                    Cancelar
                  </Button>
                  <Button onClick={handleConfirmReset} disabled={resetting || !tempPassword || tempPassword.length < 6}>
                    {resetting ? (
                      <>
                        <Loader2 className="anim-spin" size={16} /> Redefinindo...
                      </>
                    ) : (
                      'Confirmar Redefinição'
                    )}
                  </Button>
                </div>
              </>
            ) : (
              <div>
                <div
                  style={{
                    background: 'var(--bg-input)',
                    border: '1px solid var(--border-color)',
                    padding: '0.95rem',
                    borderRadius: 'var(--r-md)',
                    marginBottom: '1.15rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem', textTransform: 'uppercase', fontWeight: 700 }}>
                      Senha Temporária Definida
                    </span>
                    <strong style={{ fontSize: '1.05rem', color: 'var(--brand-primary)' }}>{tempPassword}</strong>
                  </div>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0 }}>
                    Copie a mensagem abaixo e envie ao usuário pelo WhatsApp ou e-mail.
                  </p>
                </div>

                <Button fullWidth onClick={handleCopyMessage} style={{ gap: '0.5rem', marginBottom: '0.65rem' }}>
                  {copiedMessage ? <Check size={16} /> : <Copy size={16} />}
                  {copiedMessage ? 'Mensagem Copiada!' : 'Copiar Mensagem para WhatsApp'}
                </Button>

                <Button variant="outline" fullWidth onClick={() => setSelectedUser(null)}>
                  Concluir
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL: Alteração de Assinatura Premium (usando .confirm-overlay global)
         ==================================================================== */}
      {subscriptionModalUser && (
        <div className="confirm-overlay" role="dialog" aria-modal="true" aria-label="Gerenciar assinatura">
          <div className="confirm-dialog anim-fade-up" style={{ maxWidth: '480px' }}>
            <button
              type="button"
              className="confirm-dialog__close"
              onClick={() => !updatingSubscription && setSubscriptionModalUser(null)}
              disabled={updatingSubscription}
              aria-label="Fechar"
            >
              <X size={18} />
            </button>

            <div className="confirm-dialog__head" style={{ marginBottom: '1.15rem' }}>
              <div
                className={`confirm-dialog__icon ${
                  subscriptionModalUser.targetStatus ? 'confirm-dialog__icon--brand' : 'confirm-dialog__icon--danger'
                }`}
              >
                {subscriptionModalUser.targetStatus ? <UserCheck size={20} /> : <UserMinus size={20} />}
              </div>
              <div>
                <h3 className="confirm-dialog__title">
                  {subscriptionModalUser.targetStatus ? 'Ativar Assinatura Premium' : 'Cancelar Assinatura Premium'}
                </h3>
                <p className="confirm-dialog__desc">
                  {subscriptionModalUser.user.full_name || subscriptionModalUser.user.email}
                </p>
              </div>
            </div>

            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '1rem' }}>
              {subscriptionModalUser.targetStatus ? (
                <>
                  Deseja liberar o acesso completo ao <strong>AFIC Premium</strong> (Carteira AFIC, O Plano e Academia AFIC) para{' '}
                  <strong>{subscriptionModalUser.user.full_name || 'este cliente'}</strong>?
                </>
              ) : (
                <>
                  Confirma o cancelamento da assinatura de{' '}
                  <strong>{subscriptionModalUser.user.full_name || 'este cliente'}</strong>? O acesso aos módulos Premium será revogado imediatamente.
                </>
              )}
            </p>

            {!subscriptionModalUser.targetStatus && (
              <div style={{ marginBottom: '1.15rem' }}>
                <label className="afic-label">Motivo do Cancelamento (opcional)</label>
                <input
                  type="text"
                  value={subscriptionChangeReason}
                  onChange={e => setSubscriptionChangeReason(e.target.value)}
                  placeholder="Ex: Cancelamento solicitado via WhatsApp"
                />
              </div>
            )}

            <div className="confirm-dialog__actions">
              <Button variant="outline" onClick={() => setSubscriptionModalUser(null)} disabled={updatingSubscription}>
                Voltar
              </Button>
              <Button
                onClick={handleConfirmSubscriptionChange}
                disabled={updatingSubscription}
                className={subscriptionModalUser.targetStatus ? undefined : 'confirm-dialog__btn-danger'}
              >
                {updatingSubscription ? (
                  <>
                    <Loader2 className="anim-spin" size={15} /> Processando...
                  </>
                ) : subscriptionModalUser.targetStatus ? (
                  'Confirmar Ativação'
                ) : (
                  'Confirmar Cancelamento'
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      <ClientOnboardingDetailsModal
        isOpen={Boolean(onboardingModal)}
        onClose={() => setOnboardingModal(null)}
        rawData={onboardingModal?.rawData}
        clientName={onboardingModal?.clientName}
      />
    </div>
  );
};
