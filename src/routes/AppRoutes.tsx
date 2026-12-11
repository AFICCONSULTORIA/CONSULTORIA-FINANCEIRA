import React, { Suspense } from 'react';
import { lazyWithReload as lazy } from '../lib/chunkReload';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { ClientLayout } from '../components/layout/ClientLayout';
import { ConsultantLayout } from '../features/consultant-dashboard/layout/ConsultantLayout';
import { AdminLayout } from '../features/admin-dashboard/layout/AdminLayout';
import { PrivateRoute } from './PrivateRoute';
import { AdminRoleSwitcher } from '../components/ui/AdminRoleSwitcher';
import { SupportWhatsAppButton } from '../components/ui/SupportWhatsAppButton';

// ── Code-splitting por rota (reduz bundle inicial de ~2.9MB para chunks sob demanda) ──
const Home = lazy(() => import('../pages/Home').then(m => ({ default: m.Home })));
const Login = lazy(() => import('../pages/auth/Login').then(m => ({ default: m.Login })));
const Register = lazy(() => import('../pages/auth/Register').then(m => ({ default: m.Register })));
const ClientOnboarding = lazy(() =>
  import('../features/client-onboarding/ClientOnboarding').then(m => ({ default: m.ClientOnboarding }))
);

// Admin
const AdminDashboard = lazy(() =>
  import('../features/admin-dashboard/AdminDashboard').then(m => ({ default: m.AdminDashboard }))
);

// Consultor
const ConsultantDashboard = lazy(() =>
  import('../features/consultant-dashboard/ConsultantDashboard').then(m => ({ default: m.ConsultantDashboard }))
);
const ClientDiagnostic = lazy(() =>
  import('../features/consultant-dashboard/ClientDiagnostic').then(m => ({ default: m.ClientDiagnostic }))
);
const Reports = lazy(() =>
  import('../features/consultant-dashboard/Reports').then(m => ({ default: m.Reports }))
);
const Settings = lazy(() =>
  import('../features/consultant-dashboard/Settings').then(m => ({ default: m.Settings }))
);

// Cliente — 6 Pilares
const ClientDashboard = lazy(() =>
  import('../features/client-dashboard/ClientDashboard').then(m => ({ default: m.ClientDashboard }))
);
const MoneyHub = lazy(() =>
  import('../features/client-dashboard/hubs/MoneyHub').then(m => ({ default: m.MoneyHub }))
);
const WealthHub = lazy(() =>
  import('../features/client-dashboard/hubs/WealthHub').then(m => ({ default: m.WealthHub }))
);
const PlanHub = lazy(() =>
  import('../features/client-dashboard/hubs/PlanHub').then(m => ({ default: m.PlanHub }))
);
const PremiumHub = lazy(() =>
  import('../features/client-dashboard/hubs/PremiumHub').then(m => ({ default: m.PremiumHub }))
);
const SimulatorsHub = lazy(() =>
  import('../features/client-dashboard/hubs/SimulatorsHub').then(m => ({ default: m.SimulatorsHub }))
);

// Sub-telas dos Hubs
const TransactionManager = lazy(() =>
  import('../features/client-dashboard/components/TransactionManager').then(m => ({ default: m.TransactionManager }))
);
const DailyExpenseCalendar = lazy(() =>
  import('../features/client-dashboard/components/DailyExpenseCalendar').then(m => ({ default: m.DailyExpenseCalendar }))
);
const BucketCalculator = lazy(() =>
  import('../features/client-dashboard/components/BucketCalculator').then(m => ({ default: m.BucketCalculator }))
);
const DebtManager = lazy(() =>
  import('../features/client-dashboard/components/DebtManager').then(m => ({ default: m.DebtManager }))
);
const EmergencyReservePanel = lazy(() =>
  import('../features/client-dashboard/components/EmergencyReservePanel').then(m => ({ default: m.EmergencyReservePanel }))
);
const RecommendedPortfolio = lazy(() =>
  import('../features/portfolio/RecommendedPortfolio').then(m => ({ default: m.RecommendedPortfolio }))
);
const GoalTracker = lazy(() =>
  import('../features/client-dashboard/components/GoalTracker').then(m => ({ default: m.GoalTracker }))
);
const ThePlanDashboard = lazy(() =>
  import('../features/the-plan/ThePlanDashboard').then(m => ({ default: m.ThePlanDashboard }))
);
const IncomeTaxDashboard = lazy(() =>
  import('../features/income-tax/IncomeTaxDashboard').then(m => ({ default: m.IncomeTaxDashboard }))
);
const AcademyDashboard = lazy(() =>
  import('../features/education/AcademyDashboard').then(m => ({ default: m.AcademyDashboard }))
);
const ClientSettings = lazy(() =>
  import('../features/client-dashboard/ClientSettings').then(m => ({ default: m.ClientSettings }))
);

const PageLoader: React.FC = () => (
  <div
    style={{
      display: 'flex',
      minHeight: '60vh',
      alignItems: 'center',
      justifyContent: 'center',
    }}
    role="status"
    aria-label="Carregando página"
  >
    <Loader2 className="anim-spin" size={34} color="var(--brand-primary)" />
  </div>
);

export const AppRoutes: React.FC = () => (
  <BrowserRouter>
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/apresentacao" element={<Home />} />

        {/* ── Rotas de Autenticação ── */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route
          path="/onboarding"
          element={
            <PrivateRoute allowedRole="client" redirectIfOnboarded>
              <ClientOnboarding />
            </PrivateRoute>
          }
        />

        {/* ── Rotas Protegidas do Admin (com AdminLayout e 4 abas) ── */}
        <Route
          path="/admin"
          element={
            <PrivateRoute allowedRole="admin">
              <AdminLayout />
            </PrivateRoute>
          }
        >
          <Route index element={<AdminDashboard section="overview" />} />
          <Route path="usuarios" element={<AdminDashboard section="usuarios" />} />
          <Route path="assinaturas" element={<AdminDashboard section="assinaturas" />} />
          <Route path="consultores" element={<AdminDashboard section="consultores" />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>

        {/* ── Rotas do Consultor (Protegidas) ── */}
        <Route
          path="/consultor"
          element={
            <PrivateRoute allowedRole="consultant">
              <ConsultantLayout />
            </PrivateRoute>
          }
        >
          <Route index element={<ConsultantDashboard />} />
          <Route path="client/:id" element={<ClientDiagnostic />} />
          <Route path="client/:id/:tab" element={<ClientDiagnostic />} />
          <Route
            path="portfolio"
            element={
              <div className="container" style={{ padding: '2rem 1.5rem' }}>
                <RecommendedPortfolio />
              </div>
            }
          />
          <Route path="academia" element={<AcademyDashboard />} />
          <Route path="reports" element={<Reports />} />
          <Route path="settings" element={<Settings />} />
          <Route path="admin" element={<Navigate to="/admin" replace />} />
        </Route>

        {/* ── Rotas do Cliente — 6 Pilares (Protegidas) ── */}
        <Route
          path="/client"
          element={
            <PrivateRoute allowedRole="client" requireOnboarding>
              <ClientLayout />
            </PrivateRoute>
          }
        >
          {/* Pilar 1: Início */}
          <Route index element={<ClientDashboard />} />

          {/* Pilar 2: Dinheiro */}
          <Route path="dinheiro" element={<MoneyHub />}>
            <Route index element={<Navigate to="lancamentos" replace />} />
            <Route path="lancamentos" element={<TransactionManager />} />
            <Route path="calendario" element={<DailyExpenseCalendar />} />
            <Route path="baldes" element={<BucketCalculator />} />
            <Route path="dividas" element={<DebtManager />} />
          </Route>

          {/* Pilar 3: Patrimônio (gratuito) */}
          <Route path="patrimonio" element={<WealthHub />}>
            <Route index element={<Navigate to="reserva" replace />} />
            <Route path="reserva" element={<EmergencyReservePanel />} />
            <Route path="metas" element={<GoalTracker />} />
            <Route path="carteira" element={<Navigate to="/client/premium/carteira" replace />} />
          </Route>

          {/* Pilar 4: Simuladores (gratuito) */}
          <Route path="simuladores" element={<PlanHub />}>
            <Route index element={<SimulatorsHub />} />
          </Route>

          {/* Pilar 5: Imposto de Renda */}
          <Route path="imposto-de-renda" element={<IncomeTaxDashboard />} />

          {/* Pilar 6: AFIC Premium — Todos os módulos pagos unificados */}
          <Route path="premium" element={<PremiumHub />}>
            <Route index element={<Navigate to="carteira" replace />} />
            <Route path="carteira" element={<RecommendedPortfolio />} />
            <Route path="o-plano" element={<ThePlanDashboard />} />
            <Route path="academia" element={<AcademyDashboard />} />
          </Route>

          {/* Conta / Configurações */}
          <Route path="conta" element={<ClientSettings />} />

          {/* ── Redirecionamentos das rotas antigas (fallback garantido) ── */}
          <Route path="expenses" element={<Navigate to="/client/dinheiro/lancamentos" replace />} />
          <Route path="calculator" element={<Navigate to="/client/dinheiro/baldes" replace />} />
          <Route path="debts" element={<Navigate to="/client/dinheiro/dividas" replace />} />
          <Route path="portfolio" element={<Navigate to="/client/premium/carteira" replace />} />
          <Route path="goals" element={<Navigate to="/client/patrimonio/metas" replace />} />
          <Route path="the-plan" element={<Navigate to="/client/premium/o-plano" replace />} />
          <Route path="planejar" element={<Navigate to="/client/premium/o-plano" replace />} />
          <Route path="planejar/o-plano" element={<Navigate to="/client/premium/o-plano" replace />} />
          <Route path="planejar/simuladores" element={<Navigate to="/client/simuladores" replace />} />
          <Route path="simulator" element={<Navigate to="/client/simuladores?tool=juros" replace />} />
          <Route path="time-calculator" element={<Navigate to="/client/simuladores?tool=tempo" replace />} />
          <Route path="income-tax" element={<Navigate to="/client/imposto-de-renda" replace />} />
          <Route path="education" element={<Navigate to="/client/premium/academia" replace />} />
          <Route path="academia" element={<Navigate to="/client/premium/academia" replace />} />
          <Route path="settings" element={<Navigate to="/client/conta" replace />} />
          <Route path="admin" element={<Navigate to="/admin" replace />} />
          <Route path="*" element={<Navigate to="/client" replace />} />
        </Route>

        {/* Redirecionamento legado e fallback global */}
        <Route path="/client-dashboard" element={<Navigate to="/client" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Suspense>
    <AdminRoleSwitcher />
    <SupportWhatsAppButton />
  </BrowserRouter>
);
