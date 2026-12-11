/**
 * Regras de liquidez AFIC.
 *
 * A reserva de emergência deve considerar APENAS recursos líquidos.
 * Bens imobilizados (casa, carro, terreno) nunca contam como reserva.
 *
 * Prioridade de fonte:
 *   1. `emergencyFundValue` declarado no diagnóstico (raw_onboarding_data)
 *   2. `investedEquity` declarado no diagnóstico (patrimônio financeiro líquido)
 *   3. `total_equity - immobilizedEquity` quando ambos existem
 *   4. 0 (sem dado confiável, assume-se ausência de reserva por prudência)
 */

export interface LiquiditySource {
  total_equity?: number | string | null;
  fixed_costs?: number | string | null;
  raw_onboarding_data?: Record<string, unknown> | null;
}

/** Converte "12.345,67", "12345.67" ou number em número. */
export const parseBRL = (value: unknown): number => {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (typeof value !== 'string' || value.trim() === '') return 0;
  const clean = value.includes(',')
    ? value.replace(/\./g, '').replace(',', '.')
    : value;
  const n = parseFloat(clean.replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
};

export const getLiquidReserve = (profile: LiquiditySource | null | undefined): number => {
  if (!profile) return 0;
  const raw = profile.raw_onboarding_data ?? null;

  if (raw) {
    const declaredReserve = parseBRL(raw.emergencyFundValue);
    if (declaredReserve > 0) return declaredReserve;

    const invested = parseBRL(raw.investedEquity);
    if (invested > 0) return invested;

    const immobilized = parseBRL(raw.immobilizedEquity);
    const total = parseBRL(profile.total_equity);
    if (immobilized > 0 && total > immobilized) return total - immobilized;
  }

  return 0;
};

export const getEmergencyMonths = (profile: LiquiditySource | null | undefined): number => {
  const costs = parseBRL(profile?.fixed_costs);
  if (costs <= 0) return 0;
  return Number((getLiquidReserve(profile) / costs).toFixed(1));
};
