import React from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Lock, Shield, Briefcase } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { CLIENT_NAV_GROUPS } from '../../config/navigation';
import { Logo } from '../ui/Logo';
import { ThemeToggle } from '../ui/ThemeToggle';
import './Sidebar.css';

export const Sidebar: React.FC = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { signOut, role, realRole, setMockedRole, hasPortfolioAccess } = useAuth();

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <aside className="sidebar" aria-label="Menu principal do cliente">
      <div className="sidebar__header">
        <div className="sidebar__logo">
          <Logo size={28} textSuffix="Client" />
        </div>
      </div>

      <nav className="sidebar__nav">
        {CLIENT_NAV_GROUPS.map((group) => (
          <div key={group.sectionTitle} className="sidebar__section">
            <span className="sidebar__section-title">{group.sectionTitle}</span>
            <div className="sidebar__section-items">
              {group.items.map((link) => {
                const Icon = link.icon;
                const isActive = link.exact ? pathname === link.to : pathname.startsWith(link.to);
                const isLocked = Boolean(link.premium && role === 'client' && !hasPortfolioAccess);

                return (
                  <NavLink
                    key={link.id}
                    to={link.to}
                    className={`sidebar__link ${isActive ? 'sidebar__link--active' : ''}`}
                    title={isLocked ? `${link.label} — Exclusivo Plano AFIC Premium` : link.label}
                  >
                    <Icon size={18} />
                    <span className="sidebar__link-text">{link.label}</span>
                    {isLocked && (
                      <span className="sidebar__badge" aria-label="Exclusivo Premium">
                        <Lock size={11} />
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}

        {realRole === 'admin' && (
          <div className="sidebar__section">
            <span className="sidebar__section-title">Alternar Ambiente</span>
            <div className="sidebar__section-items">
              <NavLink
                to="/admin"
                onClick={() => setMockedRole?.(null)}
                className={`sidebar__link ${pathname.startsWith('/admin') ? 'sidebar__link--active' : ''}`}
              >
                <Shield size={18} />
                <span className="sidebar__link-text">Portal Admin</span>
              </NavLink>
              <NavLink
                to="/consultor"
                onClick={() => setMockedRole?.('consultant')}
                className={`sidebar__link ${pathname.startsWith('/consultor') ? 'sidebar__link--active' : ''}`}
              >
                <Briefcase size={18} />
                <span className="sidebar__link-text">Portal Consultor</span>
              </NavLink>
            </div>
          </div>
        )}
      </nav>

      <div className="sidebar__footer">
        <button onClick={handleLogout} className="sidebar__link sidebar__link--danger">
          <LogOut size={18} />
          <span>Sair</span>
        </button>
        <ThemeToggle />
      </div>
    </aside>
  );
};
