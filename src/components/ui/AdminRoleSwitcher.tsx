import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Shield, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

/**
 * Exibe uma pílula discreta APENAS quando o Admin está navegando em outro ambiente
 * (Consultor ou Cliente), permitindo voltar ao Portal Admin com 1 clique sem poluir a tela.
 */
export const AdminRoleSwitcher: React.FC = () => {
  const { realRole, setMockedRole } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  if (realRole !== 'admin') return null;
  if (pathname.startsWith('/admin') || pathname === '/login' || pathname === '/register') {
    return null;
  }

  const areaLabel = pathname.startsWith('/consultor')
    ? 'Portal Consultor'
    : pathname.startsWith('/onboarding')
    ? 'Questionário Inicial'
    : 'Visão Cliente';

  return (
    <button
      type="button"
      onClick={() => {
        setMockedRole?.(null);
        navigate('/admin');
      }}
      title="Retornar ao Portal Admin"
      style={{
        position: 'fixed',
        bottom: '18px',
        right: '18px',
        background: 'var(--bg-card-solid)',
        border: '1px solid var(--border-brand)',
        borderRadius: 'var(--r-full)',
        padding: '0.45rem 0.9rem',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.45rem',
        color: 'var(--text-primary)',
        fontSize: '0.76rem',
        fontWeight: 700,
        boxShadow: 'var(--shadow-lg)',
        zIndex: 999,
        cursor: 'pointer',
      }}
    >
      <Shield size={14} color="var(--brand-primary)" />
      <span>{areaLabel}</span>
      <span style={{ opacity: 0.4 }}>•</span>
      <span style={{ color: 'var(--brand-primary)', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
        <ArrowLeft size={13} /> Admin
      </span>
    </button>
  );
};
