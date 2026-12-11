import React from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Shield, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { CONSULTANT_NAV_GROUPS } from '../../../config/navigation';
import { Logo } from '../../../components/ui/Logo';
import { ThemeToggle } from '../../../components/ui/ThemeToggle';
import '../../../components/layout/Sidebar.css';

export const ConsultantSidebar: React.FC = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { signOut, realRole, setMockedRole } = useAuth();

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const links = CONSULTANT_NAV_GROUPS.flatMap(g => g.items);

  return (
    <aside className="sidebar" aria-label="Menu do consultor">
      <div className="sidebar__header">
        <div className="sidebar__logo">
          <Logo size={28} textSuffix="Consultor" />
        </div>
      </div>

      <nav className="sidebar__nav">
        {links.map((link) => {
          const Icon = link.icon;
          const isActive = link.exact ? pathname === link.to : pathname.startsWith(link.to);

          return (
            <NavLink
              key={link.id}
              to={link.to}
              className={`sidebar__link ${isActive ? 'sidebar__link--active' : ''}`}
            >
              <Icon size={20} />
              <span>{link.label}</span>
            </NavLink>
          );
        })}

        {realRole === 'admin' && (
          <div className="sidebar__section" style={{ marginTop: '1rem' }}>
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
                to="/client"
                onClick={() => setMockedRole?.('client')}
                className={`sidebar__link ${pathname.startsWith('/client') ? 'sidebar__link--active' : ''}`}
              >
                <LayoutDashboard size={18} />
                <span className="sidebar__link-text">Visão Cliente</span>
              </NavLink>
            </div>
          </div>
        )}
      </nav>

      <div
        className="sidebar__footer"
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem' }}
      >
        <button
          onClick={handleLogout}
          className="sidebar__link sidebar__link--danger"
          style={{ border: 'none', textAlign: 'left', cursor: 'pointer', background: 'transparent', flex: 1, padding: 0 }}
        >
          <LogOut size={20} />
          <span>Sair</span>
        </button>
        <ThemeToggle />
      </div>
    </aside>
  );
};
