import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  REPORT_TYPES,
  generateReportNarrative,
  getReportTypeMeta,
} from '../src/features/consultant-dashboard/reports/reportTemplates.ts';

describe('reportTemplates — narrativa personalizada e modelos de relatório', () => {
  it('oferece os 4 modelos oficiais de relatório AFIC', () => {
    assert.equal(REPORT_TYPES.length, 4);
    assert.equal(getReportTypeMeta('quick_summary').sections.showBuckets, false);
    assert.equal(getReportTypeMeta('monthly_executive').sections.showPortfolio, true);
    assert.equal(getReportTypeMeta('investment_review').sections.showPortfolio, true);
    assert.equal(getReportTypeMeta('initial_diagnostic').sections.showProfile, true);
  });

  it('parabeniza evolução e sugere aportes para cliente com reserva sólida e zero dívidas', () => {
    const narrative = generateReportNarrative({
      clientName: 'Carlos Eduardo',
      date: '11/12/2026',
      referenceMonth: 'Dezembro de 2026',
      healthScore: 88,
      healthStatus: 'excellent',
      monthlyIncome: 12000,
      fixedCosts: 5000,
      totalDebt: 0,
      totalEquity: 250000,
      liquidReserve: 40000,
      savingRate: 58,
      emergencyFundMonths: 8,
      buckets: [],
      actionPlans: [{ id: '1', title: 'Revisar carteira', status: 'completed' }],
    });

    assert.ok(narrative.achievements.some(a => a.includes('Parabéns, Carlos')));
    assert.ok(narrative.achievements.some(a => a.includes('Zero dívidas')));
    assert.ok(narrative.nextStepsTips.some(t => t.includes('Carteira AFIC')));
    assert.ok(narrative.suggestedConsultantNote.includes('Dezembro de 2026'));
  });

  it('destaca pontos de atenção reais quando há dívida, reserva baixa e sem seguro de vida', () => {
    const narrative = generateReportNarrative({
      clientName: 'Marina Silva',
      date: '11/12/2026',
      healthScore: 45,
      healthStatus: 'attention',
      monthlyIncome: 8000,
      fixedCosts: 6000,
      totalDebt: 18000,
      totalEquity: 12000,
      liquidReserve: 6000,
      savingRate: 25,
      emergencyFundMonths: 1,
      profileSummary: { hasLifeInsurance: 'Não', hasHealthInsurance: 'Sim' },
      buckets: [],
      actionPlans: [{ id: '1', title: 'Quitar cartão', status: 'pending' }],
    });

    assert.ok(narrative.attentionPoints.some(p => p.includes('Reserva líquida em 1 meses')));
    assert.ok(narrative.attentionPoints.some(p => p.includes('Passivos em aberto')));
    assert.ok(narrative.attentionPoints.some(p => p.includes('seguro de vida')));
    assert.ok(narrative.nextStepsTips.some(t => t.includes('Tesouro Selic')));
  });
});
