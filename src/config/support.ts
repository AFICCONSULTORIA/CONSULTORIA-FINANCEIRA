export const SUPPORT_WHATSAPP_NUMBER = '5566996893617';
export const SUPPORT_WHATSAPP_DISPLAY = '(66) 9 9689-3617';

export const DEFAULT_SUPPORT_MESSAGE =
  'Olá! Gostaria de falar com o suporte da AFIC Consultoria Financeira. Vou descrever a minha dúvida na próxima mensagem.';

export function getSupportWhatsAppUrl(customMessage?: string): string {
  const text = encodeURIComponent(customMessage || DEFAULT_SUPPORT_MESSAGE);
  return `https://wa.me/${SUPPORT_WHATSAPP_NUMBER}?text=${text}`;
}
