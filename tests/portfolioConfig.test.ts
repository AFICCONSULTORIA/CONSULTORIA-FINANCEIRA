import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  AFIC_RECOMMENDED_PORTFOLIO,
  RECOMMENDED_PROFILES,
} from '../src/features/portfolio/aficPortfolioConfig.ts';

describe('aficPortfolioConfig — Carteira Recomendada AFIC (Balanceado Acumulação)', () => {
  it('mantém um único perfil oficial unificado (50% RF / 50% RV)', () => {
    assert.equal(RECOMMENDED_PROFILES.length, 1);
    assert.equal(AFIC_RECOMMENDED_PORTFOLIO.id, 'moderado');
  });

  it('soma exatamente 100% na alocação alvo por classe', () => {
    const classSum = AFIC_RECOMMENDED_PORTFOLIO.classTargets.reduce((acc, c) => acc + c.weight, 0);
    assert.equal(classSum, 100);
  });

  it('soma ~100% nos pesos individuais de todos os ativos', () => {
    const total = AFIC_RECOMMENDED_PORTFOLIO.assets.reduce((acc, a) => acc + a.targetWeight, 0);
    assert.ok(Math.abs(total - 100) < 0.05, `Soma dos pesos esperada ~100%, obtida ${total}`);
  });

  it('reproduz as frações exatas por nota do relatório oficial', () => {
    const byTicker = new Map(AFIC_RECOMMENDED_PORTFOLIO.assets.map(a => [a.ticker, a]));

    // Renda Fixa (50% = 20% IPCA+, 15% CDI, 15% Prefixado)
    assert.equal(byTicker.get('IPCA+')?.targetWeight, 20);
    assert.equal(byTicker.get('PÓS-CDI')?.targetWeight, 15);
    assert.equal(byTicker.get('PREFIXADO')?.targetWeight, 15);

    // Ações Brasil (20%, 13 ações, soma notas = 41)
    assert.equal(byTicker.get('EGIE3')?.targetWeight, 2.439);
    assert.equal(byTicker.get('ALUP11')?.targetWeight, 1.951);
    assert.equal(byTicker.get('BBAS3')?.targetWeight, 1.463);
    assert.equal(byTicker.get('BBSE3')?.targetWeight, 0.976);
    assert.equal(byTicker.get('VALE3')?.targetWeight, 0.488);
    assert.equal(byTicker.has('PRIO3'), false);

    // Internacional UCITS (22%, 5 ETFs, soma notas = 7; IGLN no lugar de IAU)
    assert.equal(byTicker.get('IUCS')?.targetWeight, 6.286);
    assert.equal(byTicker.get('VFEA')?.targetWeight, 6.286);
    assert.equal(byTicker.get('SPXS')?.targetWeight, 3.143);
    assert.equal(byTicker.get('WSML')?.targetWeight, 3.143);
    assert.equal(byTicker.get('IGLN')?.targetWeight, 3.143);
    assert.equal(byTicker.has('IAU'), false);

    // FIIs de Tijolo (5%, 6 FIIs, soma notas = 22)
    assert.equal(byTicker.get('XPLG11')?.targetWeight, 0.909);
    assert.equal(byTicker.get('XPML11')?.targetWeight, 0.682);

    // Criptoativos (3% = 2% BTC + 1% ETH)
    assert.equal(byTicker.get('BTC')?.targetWeight, 2);
    assert.equal(byTicker.get('ETH')?.targetWeight, 1);
  });
});
