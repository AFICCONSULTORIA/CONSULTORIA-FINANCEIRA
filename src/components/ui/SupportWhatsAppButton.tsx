import React from 'react';
import { useLocation } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getSupportWhatsAppUrl, SUPPORT_WHATSAPP_DISPLAY } from '../../config/support';
import './SupportWhatsAppButton.css';

export const SupportWhatsAppButton: React.FC = () => {
  const { user, realRole } = useAuth();
  const { pathname } = useLocation();

  // Exibe apenas no ambiente do Cliente e Onboarding (oculta em login, registro, admin e consultor)
  if (!user) return null;
  if (
    pathname === '/login' ||
    pathname === '/register' ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/consultor')
  ) {
    return null;
  }

  // Se o admin estiver com a pílula de retorno ativa no canto inferior direito, sobe um pouco o botão
  const hasAdminPill = realRole === 'admin' && !pathname.startsWith('/admin');

  return (
    <a
      href={getSupportWhatsAppUrl()}
      target="_blank"
      rel="noopener noreferrer"
      className={`support-wa-fab ${hasAdminPill ? 'support-wa-fab--shifted' : ''}`}
      aria-label={`Falar com o suporte da AFIC Consultoria Financeira no WhatsApp ${SUPPORT_WHATSAPP_DISPLAY}`}
      title={`Suporte AFIC • WhatsApp ${SUPPORT_WHATSAPP_DISPLAY}`}
    >
      <MessageCircle size={19} />
      <span className="support-wa-fab__label">Suporte</span>
    </a>
  );
};
