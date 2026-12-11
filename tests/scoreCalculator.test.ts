import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { calculateHealthScore, getScoreStatus } from '../src/utils/scoreCalculator.ts';

describe('scoreCalculator — cálculo do Health Score AFIC', () => {
  it('retorna 0 quando a renda mensal é zero ou negativa', () => {
    assert.equal(calculateHealthScore(0, 5000, 0, 50000), 0);
    assert.equal(calculateHealthScore(-1000, 5000, 0, 50000), 0);
  });

  it('retorna score excelente (100) para cliente sem dívidas, custos controlados e reserva >= 6x renda', () => {
    const score = calculateHealthScore(10000, 4500, 0, 80000);
    assert.equal(score, 100);
    assert.equal(getScoreStatus(score), 'excellent');
  });

  it('penaliza fortemente custos acima de 90% da renda e endividamento acima de 40%', () => {
    const score = calculateHealthScore(10000, 9500, 5000, 2000);
    assert.equal(score, 20);
    assert.equal(getScoreStatus(score), 'critical');
  });

  it('classifica corretamente todas as faixas de status', () => {
    assert.equal(getScoreStatus(80), 'excellent');
    assert.equal(getScoreStatus(65), 'good');
    assert.equal(getScoreStatus(45), 'attention');
    assert.equal(getScoreStatus(39), 'critical');
  });
});
