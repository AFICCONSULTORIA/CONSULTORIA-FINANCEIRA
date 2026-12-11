import React from 'react';
import { Outlet } from 'react-router-dom';
import { AdminSidebar } from './AdminSidebar';
import { MobileHeader } from '../../../components/layout/MobileHeader';
import { BottomNav } from '../../../components/layout/BottomNav';

export const AdminLayout: React.FC = () => {
  return (
    <div className="client-shell">
      <MobileHeader />
      <div className="client-shell__body">
        <AdminSidebar />
        <main className="client-shell__main">
          <Outlet />
        </main>
      </div>
      <BottomNav />
    </div>
  );
};
