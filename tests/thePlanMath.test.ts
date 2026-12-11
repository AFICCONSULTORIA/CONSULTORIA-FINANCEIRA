import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { calculateFinancing, calculateAmortizationHack } from '../src/features/the-plan/thePlanMath.ts';

describe('thePlanMath — financiamentos e amortização extraordinária', () => {
  it('SAC começa com parcela maior que a última e paga menos juros totais que PRICE', () => {
    const sac = calculateFinancing(400000, 80000, 10.5, 240, 'SAC', true);
    const price = calculateFinancing(400000, 80000, 10.5, 240, 'PRICE', true);

    assert.equal(sac.financedAmount, 320000);
    assert.ok(sac.initialPayment > sac.finalPayment, 'No SAC a primeira parcela deve ser maior que a última');
    assert.ok(sac.totalInterest < price.totalInterest, 'SAC deve gerar menos juros totais que PRICE');
    assert.equal(sac.months, 240);
    const lastEntry = sac.paymentSchedule[sac.paymentSchedule.length - 1];
    assert.equal(lastEntry.month, 240);
    assert.ok(lastEntry.balance < 0.01, 'Saldo final deve estar zerado');
  });

  it('amortização extraordinária reduz prazo e economiza juros', () => {
    const result = calculateAmortizationHack(300000, 10.5, 300, 500, 3000);
    assert.ok(result.monthsSaved > 0, 'Deve economizar meses de financiamento');
    assert.ok(result.interestSaved > 0, 'Deve economizar juros totais');
    assert.ok(result.newMonths < result.originalMonths);
  });
});
