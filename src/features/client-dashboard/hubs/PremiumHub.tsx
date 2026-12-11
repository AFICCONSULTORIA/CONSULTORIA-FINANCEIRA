import React from 'react';
import { Outlet, Link } from 'react-router-dom';
import { TrendingUp, Compass, GraduationCap, Settings } from 'lucide-react';
import { HubLayout } from '../../../components/ui/HubLayout';
import { useAuth } from '../../../context/AuthContext';

export const PremiumHub: React.FC = () => {
  const { role, hasPortfolioAccess } = useAuth();
  const isLocked = role === 'client' && !hasPortfolioAccess;

  return (
    <HubLayout
      title="AFIC Premium"
      subtitle="Carteira Recomendada oficial, GPS Patrimonial (O Plano) e Academia AFIC reunidos em um só lugar."
      tabs={[
        { to: '/client/premium/carteira', label: 'Carteira AFIC', icon: TrendingUp, locked: isLocked },
        { to: '/client/premium/o-plano', label: 'O Plano', icon: Compass, locked: isLocked },
        { to: '/client/premium/academia', label: 'Academia AFIC', icon: GraduationCap, locked: isLocked },
      ]}
    >
      <Outlet />

      {role === 'client' && hasPortfolioAccess && (
        <div
          style={{
            marginTop: '2.5rem',
            paddingTop: '1rem',
            borderTop: '1px solid var(--border-color)',
            display: 'flex',
            justifyContent: 'flex-end',
          }}
        >
          <Link
            to="/client/conta"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '0.8rem',
              color: 'var(--text-muted)',
              textDecoration: 'none',
            }}
          >
            <Settings size={14} /> Gerenciar ou cancelar assinatura
          </Link>
        </div>
      )}
    </HubLayout>
  );
};
