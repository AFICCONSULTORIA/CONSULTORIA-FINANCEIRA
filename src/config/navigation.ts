import type { LucideIcon } from 'lucide-react';
import {
  LayoutDashboard,
  Wallet,
  Landmark,
  Calculator,
  FileText,
  GraduationCap,
  Settings,
  Users,
  PieChart,
  Shield,
  CreditCard,
  Briefcase,
  Crown,
} from 'lucide-react';

export interface NavItemConfig {
  id: string;
  to: string;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  exact?: boolean;
  /** Módulo exclusivo do plano AFIC Premium (Carteira, O Plano, Academia) */
  premium?: boolean;
  /** Exibir na barra inferior mobile (máximo 4 + botão "Mais") */
  showInBottomNav?: boolean;
}

export interface NavGroupConfig {
  sectionTitle: string;
  items: NavItemConfig[];
}

/**
 * Fonte única de verdade para Sidebar, BottomNav e MobileDrawer
 * nos 3 ambientes: Cliente, Consultor e Admin.
 */
export const CLIENT_NAV_GROUPS: NavGroupConfig[] = [
  {
    sectionTitle: 'Sua Jornada',
    items: [
      {
        id: 'home',
        to: '/client',
        label: 'Início',
        shortLabel: 'Início',
        icon: LayoutDashboard,
        exact: true,
        showInBottomNav: true,
      },
      {
        id: 'money',
        to: '/client/dinheiro',
        label: 'Dinheiro',
        shortLabel: 'Dinheiro',
        icon: Wallet,
        showInBottomNav: true,
      },
      {
        id: 'wealth',
        to: '/client/patrimonio',
        label: 'Patrimônio',
        shortLabel: 'Patrimônio',
        icon: Landmark,
        showInBottomNav: true,
      },
      {
        id: 'simulators',
        to: '/client/simuladores',
        label: 'Simuladores',
        shortLabel: 'Simular',
        icon: Calculator,
      },
      {
        id: 'tax',
        to: '/client/imposto-de-renda',
        label: 'Imposto de Renda',
        shortLabel: 'IRPF',
        icon: FileText,
      },
    ],
  },
  {
    sectionTitle: 'Assinatura',
    items: [
      {
        id: 'premium',
        to: '/client/premium',
        label: 'AFIC Premium',
        shortLabel: 'Premium',
        icon: Crown,
        premium: true,
        showInBottomNav: true,
      },
    ],
  },
  {
    sectionTitle: 'Conta',
    items: [
      {
        id: 'account',
        to: '/client/conta',
        label: 'Configurações',
        shortLabel: 'Conta',
        icon: Settings,
      },
    ],
  },
];

export const CONSULTANT_NAV_GROUPS: NavGroupConfig[] = [
  {
    sectionTitle: 'Portal Consultor',
    items: [
      {
        id: 'clients',
        to: '/consultor',
        label: 'Meus Clientes',
        shortLabel: 'Clientes',
        icon: Users,
        exact: true,
        showInBottomNav: true,
      },
      {
        id: 'portfolio',
        to: '/consultor/portfolio',
        label: 'Carteira AFIC',
        shortLabel: 'Carteira',
        icon: PieChart,
        showInBottomNav: true,
      },
      {
        id: 'academy',
        to: '/consultor/academia',
        label: 'Academia AFIC',
        shortLabel: 'Academia',
        icon: GraduationCap,
        showInBottomNav: true,
      },
      {
        id: 'reports',
        to: '/consultor/reports',
        label: 'Relatórios',
        shortLabel: 'Relatórios',
        icon: FileText,
        showInBottomNav: true,
      },
      {
        id: 'settings',
        to: '/consultor/settings',
        label: 'Configurações',
        shortLabel: 'Config',
        icon: Settings,
      },
    ],
  },
];

export const ADMIN_NAV_GROUPS: NavGroupConfig[] = [
  {
    sectionTitle: 'Administração',
    items: [
      {
        id: 'admin-overview',
        to: '/admin',
        label: 'Visão Geral',
        shortLabel: 'Geral',
        icon: Shield,
        exact: true,
        showInBottomNav: true,
      },
      {
        id: 'admin-users',
        to: '/admin/usuarios',
        label: 'Usuários & Senhas',
        shortLabel: 'Usuários',
        icon: Users,
        showInBottomNav: true,
      },
      {
        id: 'admin-subscriptions',
        to: '/admin/assinaturas',
        label: 'Assinaturas',
        shortLabel: 'Assinat.',
        icon: CreditCard,
        showInBottomNav: true,
      },
      {
        id: 'admin-consultants',
        to: '/admin/consultores',
        label: 'Consultores',
        shortLabel: 'Equipe',
        icon: Briefcase,
        showInBottomNav: true,
      },
    ],
  },
];

export type PortalArea = 'client' | 'consultant' | 'admin';

export const getBottomNavItems = (area: PortalArea): NavItemConfig[] => {
  const groups =
    area === 'admin'
      ? ADMIN_NAV_GROUPS
      : area === 'consultant'
      ? CONSULTANT_NAV_GROUPS
      : CLIENT_NAV_GROUPS;
  return groups.flatMap(g => g.items).filter(item => item.showInBottomNav);
};
