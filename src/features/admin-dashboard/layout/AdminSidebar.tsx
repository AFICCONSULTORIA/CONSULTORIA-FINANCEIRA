import React from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Briefcase, LayoutDashboard, ClipboardList } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { ADMIN_NAV_GROUPS } from '../../../config/navigation';
import { Logo } from '../../../components/ui/Logo';
import { ThemeToggle } from '../../../components/ui/ThemeToggle';
import '../../../components/layout/Sidebar.css';

export const AdminSidebar: React.FC = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { signOut, setMockedRole } = useAuth();

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <aside className="sidebar" aria-label="Menu do administrador">
      <div className="sidebar__header">
        <div className="sidebar__logo">
          <Logo size={28} textSuffix="Admin" />
        </div>
      </div>

      <nav className="sidebar__nav">
        {ADMIN_NAV_GROUPS.map((group) => (
          <div key={group.sectionTitle} className="sidebar__section">
            <span className="sidebar__section-title">{group.sectionTitle}</span>
            <div className="sidebar__section-items">
              {group.items.map((link) => {
                const Icon = link.icon;
                const isActive = link.exact ? pathname === link.to : pathname.startsWith(link.to);

                return (
                  <NavLink
                    key={link.id}
                    to={link.to}
                    className={`sidebar__link ${isActive ? 'sidebar__link--active' : ''}`}
                  >
                    <Icon size={18} />
                    <span className="sidebar__link-text">{link.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}

        {/* Troca direta de ambiente para o Admin */}
        <div className="sidebar__section">
          <span className="sidebar__section-title">Alternar Ambiente</span>
          <div className="sidebar__section-items">
            <button
              type="button"
              onClick={() => {
                setMockedRole?.('consultant');
                navigate('/consultor');
              }}
              className="sidebar__link"
              style={{ background: 'transparent', border: 'none', width: '100%', textAlign: 'left', cursor: 'pointer' }}
            >
              <Briefcase size={18} />
              <span className="sidebar__link-text">Portal Consultor</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMockedRole?.('client');
                navigate('/client');
              }}
              className="sidebar__link"
              style={{ background: 'transparent', border: 'none', width: '100%', textAlign: 'left', cursor: 'pointer' }}
            >
              <LayoutDashboard size={18} />
              <span className="sidebar__link-text">Visão Cliente</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMockedRole?.(null);
                navigate('/onboarding');
              }}
              className="sidebar__link"
              style={{ background: 'transparent', border: 'none', width: '100%', textAlign: 'left', cursor: 'pointer' }}
            >
              <ClipboardList size={18} />
              <span className="sidebar__link-text">Questionário Inicial</span>
            </button>
          </div>
        </div>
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
