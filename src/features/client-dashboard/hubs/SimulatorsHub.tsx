import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { TrendingUp, Clock } from 'lucide-react';
import { InvestmentSimulator } from '../components/InvestmentSimulator';
import { TimeCalculator } from '../components/TimeCalculator';

export const SimulatorsHub: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTool = searchParams.get('tool') === 'tempo' ? 'tempo' : 'juros';
  const [tool, setTool] = useState<'juros' | 'tempo'>(initialTool);

  useEffect(() => {
    const param = searchParams.get('tool');
    if (param === 'tempo' || param === 'juros') {
      setTool(param);
    }
  }, [searchParams]);

  const handleSelect = (next: 'juros' | 'tempo') => {
    setTool(next);
    setSearchParams({ tool: next }, { replace: true });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
        <button
          type="button"
          onClick={() => handleSelect('juros')}
          style={{
            textAlign: 'left',
            padding: '1.15rem 1.25rem',
            borderRadius: 'var(--r-lg)',
            border: tool === 'juros' ? '1.5px solid var(--brand-primary)' : '1px solid var(--border-color)',
            background: tool === 'juros' ? 'rgba(234, 179, 8, 0.08)' : 'var(--bg-card)',
            cursor: 'pointer',
            display: 'flex',
            gap: '0.85rem',
            alignItems: 'flex-start',
          }}
        >
          <TrendingUp size={20} color="var(--brand-primary)" style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>
            <div style={{ fontWeight: 800, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
              Simulador de Juros Compostos
            </div>
            <div style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
              Projete quanto seu patrimônio cresce com aportes mensais e taxa de retorno.
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleSelect('tempo')}
          style={{
            textAlign: 'left',
            padding: '1.15rem 1.25rem',
            borderRadius: 'var(--r-lg)',
            border: tool === 'tempo' ? '1.5px solid var(--brand-primary)' : '1px solid var(--border-color)',
            background: tool === 'tempo' ? 'rgba(234, 179, 8, 0.08)' : 'var(--bg-card)',
            cursor: 'pointer',
            display: 'flex',
            gap: '0.85rem',
            alignItems: 'flex-start',
          }}
        >
          <Clock size={20} color="var(--brand-primary)" style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>
            <div style={{ fontWeight: 800, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
              Choque de Realidade (Horas de Vida)
            </div>
            <div style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
              Veja quantas horas de trabalho uma compra custa antes de decidir gastar.
            </div>
          </div>
        </button>
      </div>

      <div>
        {tool === 'juros' ? <InvestmentSimulator /> : <TimeCalculator />}
      </div>
    </div>
  );
};
