import React from 'react';
import { Lock, TrendingUp, Compass, GraduationCap, ArrowRight, ShieldCheck } from 'lucide-react';
import { Button } from './Button';
import { Card } from './Card';
import { useAuth } from '../../context/AuthContext';

export type PremiumFeature = 'portfolio' | 'the-plan' | 'academy';

interface FeatureCopy {
  title: string;
  subtitle: string;
  cta: string;
}

const FEATURE_COPY: Record<PremiumFeature, FeatureCopy> = {
  portfolio: {
    title: 'Desbloqueie a Carteira AFIC',
    subtitle:
      'Acesse nossas carteiras recomendadas com rebalanceamento inteligente, estratégia BESST e acompanhamento mensal de ativos.',
    cta: 'Desbloquear Acesso Premium',
  },
  'the-plan': {
    title: 'Desbloqueie O Plano Patrimonial',
    subtitle:
      'Compare financiamentos, consórcios, amortização SAC e custos reais de imóveis e veículos com precisão matemática antes de decidir.',
    cta: 'Desbloquear Acesso Premium',
  },
  academy: {
    title: 'Desbloqueie a Academia AFIC',
    subtitle:
      'Aulas curtas e guias práticos sobre os 5 Baldes, Reserva de Emergência, estratégia BESST, amortização e eficiência tributária no IRPF.',
    cta: 'Desbloquear Acesso Premium',
  },
};

export const PremiumPaywall: React.FC<{ feature: PremiumFeature }> = ({ feature }) => {
  const { user } = useAuth();
  const copy = FEATURE_COPY[feature];

  const handleCheckout = () => {
    const params = new URLSearchParams();
    if (user?.id) params.set('client_reference_id', user.id);
    if (user?.email) params.set('prefilled_email', user.email);
    const query = params.toString();
    const url = `https://buy.stripe.com/cNiaEX7SZ25daMZbop3ZK00${query ? `?${query}` : ''}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div
      className="anim-fade-up"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2.5rem 1.5rem',
        textAlign: 'center',
        minHeight: '62vh',
      }}
    >
      <div
        style={{
          background: 'rgba(234, 179, 8, 0.14)',
          border: '1px solid rgba(234, 179, 8, 0.3)',
          padding: '1.25rem',
          borderRadius: '50%',
          marginBottom: '1.25rem',
          color: 'var(--brand-primary)',
          boxShadow: '0 0 24px rgba(234, 179, 8, 0.12)',
        }}
      >
        <Lock size={40} />
      </div>

      <span className="afic-badge afic-badge--brand" style={{ marginBottom: '0.75rem' }}>
        <ShieldCheck size={13} /> Exclusivo Plano AFIC Premium
      </span>

      <h2
        style={{
          fontSize: 'clamp(1.6rem, 3vw, 2.1rem)',
          fontWeight: 800,
          color: 'var(--text-primary)',
          marginBottom: '0.6rem',
        }}
      >
        {copy.title}
      </h2>

      <p
        style={{
          fontSize: '1.02rem',
          color: 'var(--text-secondary)',
          maxWidth: '620px',
          marginBottom: '2.25rem',
          lineHeight: 1.6,
        }}
      >
        {copy.subtitle}
      </p>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '1rem',
          width: '100%',
          maxWidth: '840px',
          marginBottom: '2.5rem',
        }}
      >
        <Card
          style={{
            padding: '1.25rem',
            textAlign: 'left',
            display: 'flex',
            gap: '0.85rem',
            alignItems: 'flex-start',
            borderColor: feature === 'portfolio' ? 'var(--brand-primary)' : undefined,
          }}
        >
          <TrendingUp color="var(--brand-primary)" size={22} style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>
            <h4 style={{ fontWeight: 700, marginBottom: '0.25rem', color: 'var(--text-primary)' }}>
              Carteira AFIC
            </h4>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0 }}>
              Alocação recomendada por perfil de risco, cotações B3 e rebalanceamento inteligente.
            </p>
          </div>
        </Card>

        <Card
          style={{
            padding: '1.25rem',
            textAlign: 'left',
            display: 'flex',
            gap: '0.85rem',
            alignItems: 'flex-start',
            borderColor: feature === 'the-plan' ? 'var(--brand-primary)' : undefined,
          }}
        >
          <Compass color="var(--brand-primary)" size={22} style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>
            <h4 style={{ fontWeight: 700, marginBottom: '0.25rem', color: 'var(--text-primary)' }}>
              O Plano
            </h4>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0 }}>
              GPS patrimonial para decisões de imóveis, veículos, financiamento vs. consórcio e SAC.
            </p>
          </div>
        </Card>

        <Card
          style={{
            padding: '1.25rem',
            textAlign: 'left',
            display: 'flex',
            gap: '0.85rem',
            alignItems: 'flex-start',
            borderColor: feature === 'academy' ? 'var(--brand-primary)' : undefined,
          }}
        >
          <GraduationCap color="var(--brand-primary)" size={22} style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>
            <h4 style={{ fontWeight: 700, marginBottom: '0.25rem', color: 'var(--text-primary)' }}>
              Academia AFIC
            </h4>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0 }}>
              Trilhas práticas de educação financeira, dividendos e proteção tributária.
            </p>
          </div>
        </Card>
      </div>

      <div
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-brand)',
          borderRadius: 'var(--r-lg)',
          padding: '2rem',
          maxWidth: '460px',
          width: '100%',
          boxShadow: 'var(--shadow-xl)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '1.25rem',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <span
            style={{
              fontSize: '0.8rem',
              textTransform: 'uppercase',
              letterSpacing: '1px',
              fontWeight: 700,
              color: 'var(--brand-primary)',
            }}
          >
            Carteira + O Plano + Academia
          </span>
          <div
            style={{
              marginTop: '0.45rem',
              display: 'flex',
              alignItems: 'baseline',
              justifyContent: 'center',
              gap: '0.25rem',
            }}
          >
            <span style={{ fontSize: '1.35rem', fontWeight: 600, color: 'var(--text-muted)' }}>R$</span>
            <span style={{ fontSize: '3.1rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1 }}>
              19,90
            </span>
            <span style={{ fontSize: '0.95rem', color: 'var(--text-muted)' }}>/mês</span>
          </div>
        </div>

        <Button
          size="lg"
          onClick={handleCheckout}
          style={{
            width: '100%',
            fontSize: '1.05rem',
            padding: '1.1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.65rem',
          }}
        >
          {copy.cta} <ArrowRight size={18} />
        </Button>

        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>
          Pagamento 100% seguro via Stripe. Liberação imediata dos 3 módulos. Cancele quando quiser.
        </p>
      </div>
    </div>
  );
};
