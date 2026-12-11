import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseBRL, getLiquidReserve, getEmergencyMonths } from '../src/utils/liquidity.ts';

describe('liquidity — regras de reserva de emergência AFIC', () => {
  it('converte valores em formato pt-BR, decimal e numérico corretamente', () => {
    assert.equal(parseBRL('12.500,50'), 12500.5);
    assert.equal(parseBRL('R$ 30.000,00'), 30000);
    assert.equal(parseBRL('15000.25'), 15000.25);
    assert.equal(parseBRL(42000), 42000);
    assert.equal(parseBRL(''), 0);
    assert.equal(parseBRL(null), 0);
  });

  it('nunca conta patrimônio imobilizado (casa/carro) como reserva líquida', () => {
    const profileWithHouseOnly = {
      total_equity: 800000,
      fixed_costs: 8000,
      raw_onboarding_data: {
        emergencyFundValue: '',
        investedEquity: '',
        immobilizedEquity: '800.000,00',
      },
    };
    assert.equal(getLiquidReserve(profileWithHouseOnly), 0);
    assert.equal(getEmergencyMonths(profileWithHouseOnly), 0);
  });

  it('prioriza emergencyFundValue declarado sobre investedEquity e total_equity', () => {
    const profile = {
      total_equity: 500000,
      fixed_costs: 5000,
      raw_onboarding_data: {
        emergencyFundValue: '30.000,00',
        investedEquity: '120.000,00',
        immobilizedEquity: '380.000,00',
      },
    };
    assert.equal(getLiquidReserve(profile), 30000);
    assert.equal(getEmergencyMonths(profile), 6);
  });

  it('usa investedEquity como fallback quando emergencyFundValue não foi preenchido', () => {
    const profile = {
      total_equity: 500000,
      fixed_costs: 10000,
      raw_onboarding_data: {
        investedEquity: '45.000,00',
        immobilizedEquity: '455.000,00',
      },
    };
    assert.equal(getLiquidReserve(profile), 45000);
    assert.equal(getEmergencyMonths(profile), 4.5);
  });

  it('retorna 0 meses quando custos fixos forem 0', () => {
    assert.equal(getEmergencyMonths({ total_equity: 100000, fixed_costs: 0 }), 0);
  });
});
