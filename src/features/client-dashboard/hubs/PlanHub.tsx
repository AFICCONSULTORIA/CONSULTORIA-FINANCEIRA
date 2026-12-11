import React from 'react';
import { Outlet } from 'react-router-dom';
import { Calculator } from 'lucide-react';
import { HubLayout } from '../../../components/ui/HubLayout';

export const PlanHub: React.FC = () => {
  return (
    <HubLayout
      title="Simuladores"
      subtitle="Ferramentas práticas para projetar juros compostos e calcular o custo real em horas de trabalho."
      tabs={[
        { to: '/client/simuladores', label: 'Calculadoras Financeiras', icon: Calculator },
      ]}
    >
      <Outlet />
    </HubLayout>
  );
};
