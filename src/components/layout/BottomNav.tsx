import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { getBottomNavItems, type PortalArea } from '../../config/navigation';
import { MobileDrawer } from './MobileDrawer';
import './BottomNav.css';

export const BottomNav: React.FC = () => {
  const location = useLocation();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const area: PortalArea | null = location.pathname.startsWith('/admin')
    ? 'admin'
    : location.pathname.startsWith('/consultor')
    ? 'consultant'
    : location.pathname.startsWith('/client')
    ? 'client'
    : null;

  if (!area) return null;

  const items = getBottomNavItems(area);

  return (
    <>
      <nav className="bottom-nav" aria-label="Navegação inferior">
        <div className="bottom-nav__inner">
          {items.map((item) => {
            const Icon = item.icon;
            const isActive = item.exact
              ? location.pathname === item.to
              : location.pathname.startsWith(item.to);
            return (
              <Link
                key={item.id}
                to={item.to}
                className={`bottom-nav__item ${isActive ? 'bottom-nav__item--active' : ''}`}
              >
                <span className="bottom-nav__icon-wrap">
                  <Icon size={20} />
                </span>
                <span className="bottom-nav__label">{item.shortLabel}</span>
              </Link>
            );
          })}

          <button
            type="button"
            className="bottom-nav__item bottom-nav__item--more"
            onClick={() => setIsDrawerOpen(true)}
            aria-label="Abrir menu completo"
          >
            <span className="bottom-nav__icon-wrap">
              <Menu size={20} />
            </span>
            <span className="bottom-nav__label">Mais</span>
          </button>
        </div>
      </nav>

      <MobileDrawer isOpen={isDrawerOpen} onClose={() => setIsDrawerOpen(false)} />
    </>
  );
};
