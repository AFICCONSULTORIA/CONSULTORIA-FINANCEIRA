import React, { useEffect } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Shield, Briefcase, LayoutDashboard, ClipboardList, LogOut, X, Sparkles, Lock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ADMIN_NAV_GROUPS, CLIENT_NAV_GROUPS, CONSULTANT_NAV_GROUPS } from '../../config/navigation';
import { Logo } from '../ui/Logo';
import { ThemeToggle } from '../ui/ThemeToggle';
import './MobileDrawer.css';

interface MobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MobileDrawer: React.FC<MobileDrawerProps> = ({ isOpen, onClose }) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, role, realRole, setMockedRole, signOut, hasPortfolioAccess } = useAuth();

  useEffect(() => {
    onClose();
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const isAdminRoute = pathname.startsWith('/admin');
  const isConsultantRoute = pathname.startsWith('/consultor');
  const navGroups = isAdminRoute
    ? ADMIN_NAV_GROUPS
    : isConsultantRoute
    ? CONSULTANT_NAV_GROUPS
    : CLIENT_NAV_GROUPS;

  const suffix = isAdminRoute ? 'Admin' : isConsultantRoute ? 'Consultor' : 'Client';
  const userInitial = user?.email ? user.email.charAt(0).toUpperCase() : 'U';

  const handleLogout = async () => {
    onClose();
    await signOut();
    navigate('/login');
  };

  const switchPortal = (target: 'admin' | 'consultant' | 'client') => {
    if (target === 'admin') {
      setMockedRole?.(null);
      navigate('/admin');
    } else if (target === 'consultant') {
      setMockedRole?.('consultant');
      navigate('/consultor');
    } else {
      setMockedRole?.('client');
      navigate('/client');
    }
    onClose();
  };

  return (
    <div className="mobile-drawer-overlay" onClick={onClose}>
      <div className="mobile-drawer" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Menu de navegação">
        <div className="mobile-drawer__header">
          <Logo size={24} textSuffix={suffix} />
          <button className="mobile-drawer__close-btn" onClick={onClose} aria-label="Fechar menu">
            <X size={22} />
          </button>
        </div>

        <div className="mobile-drawer__user">
          <div className="mobile-drawer__avatar">{userInitial}</div>
          <div className="mobile-drawer__user-info">
            <span className="mobile-drawer__user-email">{user?.email || 'Usuário'}</span>
            <span className="mobile-drawer__user-role">
              <Sparkles size={12} />{' '}
              {realRole === 'admin'
                ? 'Administrador Master'
                : role === 'consultant'
                ? 'Consultor AFIC'
                : hasPortfolioAccess
                ? 'Cliente Premium'
                : 'Cliente AFIC'}
            </span>
          </div>
        </div>

        <div className="mobile-drawer__body">
          {navGroups.map((group) => (
            <div key={group.sectionTitle} style={{ marginBottom: '1.25rem' }}>
              <span className="mobile-drawer__section-title">{group.sectionTitle}</span>
              <nav className="mobile-drawer__nav">
                {group.items.map((link) => {
                  const Icon = link.icon;
                  const isActive = link.exact ? pathname === link.to : pathname.startsWith(link.to);
                  const isLocked = Boolean(link.premium && role === 'client' && !hasPortfolioAccess);

                  return (
                    <NavLink
                      key={link.id}
                      to={link.to}
                      className={`mobile-drawer__link ${isActive ? 'mobile-drawer__link--active' : ''}`}
                      onClick={onClose}
                    >
                      <div className="mobile-drawer__link-icon">
                        <Icon size={18} />
                      </div>
                      <span style={{ flex: 1 }}>{link.label}</span>
                      {isLocked && <Lock size={14} color="var(--brand-primary)" aria-label="Exclusivo Premium" />}
                    </NavLink>
                  );
                })}
              </nav>
            </div>
          ))}

          {realRole === 'admin' && (
            <div style={{ marginTop: '1rem' }}>
              <span className="mobile-drawer__section-title">Alternar Ambiente</span>
              <nav className="mobile-drawer__nav">
                {!isAdminRoute && (
                  <button
                    type="button"
                    className="mobile-drawer__link"
                    onClick={() => switchPortal('admin')}
                    style={{ width: '100%', background: 'transparent', border: 'none', textAlign: 'left', cursor: 'pointer' }}
                  >
                    <div className="mobile-drawer__link-icon"><Shield size={18} /></div>
                    <span>Portal Admin</span>
                  </button>
                )}
                {!isConsultantRoute && (
                  <button
                    type="button"
                    className="mobile-drawer__link"
                    onClick={() => switchPortal('consultant')}
                    style={{ width: '100%', background: 'transparent', border: 'none', textAlign: 'left', cursor: 'pointer' }}
                  >
                    <div className="mobile-drawer__link-icon"><Briefcase size={18} /></div>
                    <span>Portal Consultor</span>
                  </button>
                )}
                {(isAdminRoute || isConsultantRoute) && (
                  <button
                    type="button"
                    className="mobile-drawer__link"
                    onClick={() => switchPortal('client')}
                    style={{ width: '100%', background: 'transparent', border: 'none', textAlign: 'left', cursor: 'pointer' }}
                  >
                    <div className="mobile-drawer__link-icon"><LayoutDashboard size={18} /></div>
                    <span>Visão Cliente</span>
                  </button>
                )}
                <button
                  type="button"
                  className="mobile-drawer__link"
                  onClick={() => {
                    setMockedRole?.(null);
                    navigate('/onboarding');
                    onClose();
                  }}
                  style={{ width: '100%', background: 'transparent', border: 'none', textAlign: 'left', cursor: 'pointer' }}
                >
                  <div className="mobile-drawer__link-icon"><ClipboardList size={18} /></div>
                  <span>Questionário Inicial</span>
                </button>
              </nav>
            </div>
          )}
        </div>

        <div className="mobile-drawer__footer">
          <div className="mobile-drawer__footer-actions">
            <button onClick={handleLogout} className="mobile-drawer__logout-btn">
              <LogOut size={18} />
              <span>Sair da conta</span>
            </button>
            <ThemeToggle />
          </div>
        </div>
      </div>
    </div>
  );
};
