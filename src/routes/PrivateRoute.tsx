import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Loader2 } from 'lucide-react';

interface PrivateRouteProps {
  children: React.ReactNode;
  allowedRole?: 'client' | 'consultant' | 'admin';
  requireOnboarding?: boolean;
  redirectIfOnboarded?: boolean;
}

export const PrivateRoute: React.FC<PrivateRouteProps> = ({ 
  children, 
  allowedRole, 
  requireOnboarding = false, 
  redirectIfOnboarded = false 
}) => {
  const { user, loading, role, realRole, hasCompletedOnboarding } = useAuth();

  if (loading) {
    return (
      <div style={{ display: 'flex', height: '100dvh', alignItems: 'center', justifyContent: 'center' }}>
        <Loader2 className="anim-spin" size={40} color="var(--brand-primary)" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRole && role && role !== allowedRole) {
    if (realRole === 'admin' && allowedRole === 'admin') {
      // Admin real sempre pode voltar ao painel /admin, mesmo com visão simulada ativa
    } else if (role === 'admin') {
      // Admin tem passe livre em TODAS as rotas do sistema
    } else {
      if (role === 'consultant') return <Navigate to="/consultor" replace />;
      return <Navigate to="/client" replace />;
    }
  }

  if (role === 'client') {
    if (requireOnboarding && !hasCompletedOnboarding && realRole !== 'admin') {
      return <Navigate to="/onboarding" replace />;
    }
    if (redirectIfOnboarded && hasCompletedOnboarding && realRole !== 'admin') {
      return <Navigate to="/client" replace />;
    }
  }

  return <>{children}</>;
};
