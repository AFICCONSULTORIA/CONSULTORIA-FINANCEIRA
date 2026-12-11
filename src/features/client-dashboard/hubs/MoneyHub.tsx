import React from 'react';
import { Outlet } from 'react-router-dom';
import { ShoppingBag, CalendarDays, Calculator, CreditCard } from 'lucide-react';
import { HubLayout } from '../../../components/ui/HubLayout';

export const MoneyHub: React.FC = () => (
  <HubLayout
    title="Dinheiro"
    subtitle="Fluxo de caixa mensal, calendário de gastos, divisão nos 5 Baldes e quitação de dívidas."
    tabs={[
      { to: '/client/dinheiro/lancamentos', label: 'Lançamentos', icon: ShoppingBag },
      { to: '/client/dinheiro/calendario', label: 'Calendário', icon: CalendarDays },
      { to: '/client/dinheiro/baldes', label: '5 Baldes', icon: Calculator },
      { to: '/client/dinheiro/dividas', label: 'Dívidas & Crédito', icon: CreditCard },
    ]}
  >
    <Outlet />
  </HubLayout>
);
