import React from 'react';
import { Outlet } from 'react-router-dom';
import { ConsultantSidebar } from './ConsultantSidebar';
import { MobileHeader } from '../../../components/layout/MobileHeader';
import { BottomNav } from '../../../components/layout/BottomNav';

export const ConsultantLayout: React.FC = () => {
  return (
    <div className="client-shell">
      <MobileHeader />
      <div className="client-shell__body">
        <ConsultantSidebar />
        <main className="client-shell__main">
          <Outlet />
        </main>
      </div>
      <BottomNav />
    </div>
  );
};
