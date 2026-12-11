import React from 'react';
import { NavLink } from 'react-router-dom';
import { Lock } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import './HubLayout.css';

export interface HubTab {
  to: string;
  label: string;
  icon: LucideIcon;
  locked?: boolean;
}

interface HubLayoutProps {
  title: string;
  subtitle: string;
  tabs: HubTab[];
  children: React.ReactNode;
}

export const HubLayout: React.FC<HubLayoutProps> = ({ title, subtitle, tabs, children }) => {
  return (
    <div className="hub-layout container anim-fade-up">
      <header className="hub-layout__header">
        <div>
          <h1 className="hub-layout__title">{title}</h1>
          <p className="hub-layout__subtitle">{subtitle}</p>
        </div>

        <nav className="hub-layout__tabs" aria-label={`Navegação de ${title}`}>
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <NavLink
                key={tab.to}
                to={tab.to}
                className={({ isActive }) =>
                  `hub-layout__tab ${isActive ? 'hub-layout__tab--active' : ''}`
                }
              >
                <Icon size={16} />
                <span>{tab.label}</span>
                {tab.locked && (
                  <Lock
                    size={13}
                    className="hub-layout__tab-lock"
                    aria-label="Recurso Premium"
                  />
                )}
              </NavLink>
            );
          })}
        </nav>
      </header>

      <div className="hub-layout__content">{children}</div>
    </div>
  );
};
