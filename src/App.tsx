import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './lib/queryClient';
import { AppRoutes } from './routes/AppRoutes';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { Toaster } from 'react-hot-toast';
import { ForcePasswordResetModal } from './components/auth/ForcePasswordResetModal';
import { ConfirmProvider } from './components/ui/ConfirmDialog';
import { Analytics } from '@vercel/analytics/react';

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <div className="app-container">
        <ThemeProvider>
          <AuthProvider>
            <ConfirmProvider>
              <AppRoutes />
              <ForcePasswordResetModal />
              <Toaster position="top-right" toastOptions={{ style: { background: 'var(--bg-card)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' } }} />
              <Analytics />
            </ConfirmProvider>
          </AuthProvider>
        </ThemeProvider>
      </div>
    </QueryClientProvider>
  );
}

export default App;
