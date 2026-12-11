import React from 'react';
import { Outlet } from 'react-router-dom';
import { ShieldCheck, Target } from 'lucide-react';
import { HubLayout } from '../../../components/ui/HubLayout';

export const WealthHub: React.FC = () => {
  return (
    <HubLayout
      title="Patrimônio"
      subtitle="Proteção de liquidez (Reserva de Emergência) e acompanhamento das suas metas e sonhos."
      tabs={[
        { to: '/client/patrimonio/reserva', label: 'Reserva de Emergência', icon: ShieldCheck },
        { to: '/client/patrimonio/metas', label: 'Metas e Sonhos', icon: Target },
      ]}
    >
      <Outlet />
    </HubLayout>
  );
};
