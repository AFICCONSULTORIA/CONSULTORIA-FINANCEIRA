import React from 'react';
import { ShieldCheck, ShieldAlert, Landmark, ArrowRight, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useFinancialProfile } from '../../../hooks/useFinancialProfile';
import { BentoGrid, BentoStat, BentoCard } from '../../../components/ui/BentoGrid';

const formatCurrency = (val: number) =>
  Number(val || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

export const EmergencyReservePanel: React.FC = () => {
  const { profile, metrics, isLoading } = useFinancialProfile();
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
        <Loader2 className="anim-spin" size={32} color="var(--brand-primary)" />
      </div>
    );
  }

  const fixedCosts = metrics.fixedCosts;
  const liquidReserve = metrics.liquidReserve;
  const monthsCovered = metrics.emergencyFundMonths;

  const target6Months = fixedCosts * 6;
  const target12Months = fixedCosts * 12;
  const progress6 = target6Months > 0 ? Math.min(100, Math.round((liquidReserve / target6Months) * 100)) : 0;
  const missingFor6 = Math.max(0, target6Months - liquidReserve);
  const isHealthy = monthsCovered >= 6;

  const raw = profile?.raw_onboarding_data ?? {};
  const reserveProduct = (raw.emergencyFundProduct as string) || 'Tesouro Selic ou CDB Liquidez Diária (100%+ CDI)';
  const reserveLocation = (raw.emergencyFundLocation as string) || 'Não informado no diagnóstico';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <BentoGrid>
        <BentoStat
          colSpan={4}
          label="Reserva Líquida Atual"
          value={formatCurrency(liquidReserve)}
          variant="brand"
          icon={Landmark}
          footerText="Apenas recursos com liquidez imediata (imóveis e veículos não entram)"
        />
        <BentoStat
          colSpan={4}
          label="Cobertura de Custo Fixo"
          value={`${monthsCovered.toFixed(1)} meses`}
          variant={isHealthy ? 'income' : 'expense'}
          icon={isHealthy ? ShieldCheck : ShieldAlert}
          progress={progress6}
          footerText={isHealthy ? 'Meta mínima de 6 meses atingida' : `Faltam ${formatCurrency(missingFor6)} para 6 meses`}
        />
        <BentoStat
          colSpan={4}
          label="Meta Recomendada (6 a 12 meses)"
          value={formatCurrency(target6Months)}
          variant="health"
          icon={ShieldCheck}
          footerText={`Blindagem máxima (12 meses): ${formatCurrency(target12Months)}`}
        />
      </BentoGrid>

      <BentoCard colSpan={12}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ maxWidth: '640px' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 0.4rem' }}>
              {isHealthy ? 'Sua reserva está blindada' : 'Priorize completar sua reserva antes de correr risco'}
            </h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: '0 0 1rem', lineHeight: 1.6 }}>
              {isHealthy
                ? 'Você já conta com liquidez para enfrentar imprevistos sem precisar resgatar investimentos de longo prazo na baixa. Agora seus novos aportes podem ir com tranquilidade para a Carteira AFIC.'
                : 'A reserva de emergência protege seu padrão de vida e evita endividamento caro em imprevistos. Mantenha o valor em ativos D+0 com risco soberano ou cobertura do FGC.'}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem', fontSize: '0.825rem', color: 'var(--text-muted)' }}>
              <span>
                <strong style={{ color: 'var(--text-primary)' }}>Onde está hoje:</strong> {reserveLocation}
              </span>
              <span>
                <strong style={{ color: 'var(--text-primary)' }}>Produto declarado:</strong> {reserveProduct}
              </span>
            </div>
          </div>

          <button
            type="button"
            className="afic-btn afic-btn--primary"
            onClick={() => navigate('/client/dinheiro/baldes')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
          >
            <span>Ajustar nos 5 Baldes</span>
            <ArrowRight size={15} />
          </button>
        </div>
      </BentoCard>
    </div>
  );
};
