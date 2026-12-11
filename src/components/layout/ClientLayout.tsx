import React from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { BottomNav } from './BottomNav';
import { MobileHeader } from './MobileHeader';

export const ClientLayout: React.FC = () => {
  return (
    <div className="client-shell">
      <MobileHeader />
      <div className="client-shell__body">
        <Sidebar />
        <main className="client-shell__main">
          <Outlet />
        </main>
      </div>
      <BottomNav />
    </div>
  );
};
