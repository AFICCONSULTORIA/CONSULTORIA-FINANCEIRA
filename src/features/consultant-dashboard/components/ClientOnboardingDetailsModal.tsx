import React from 'react';
import { X, FileText } from 'lucide-react';

interface ClientOnboardingDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  rawData: any;
  clientName?: string;
}

export const ClientOnboardingDetailsModal: React.FC<ClientOnboardingDetailsModalProps> = ({
  isOpen,
  onClose,
  rawData,
  clientName
}) => {
  if (!isOpen || !rawData) return null;

  const formatBrl = (val: any) => {
    if (!val) return 'R$ 0,00';
    if (typeof val === 'string' && val.includes('R$')) return val;
    const num = typeof val === 'number' ? val : parseFloat(String(val).replace(/\./g, '').replace(',', '.')) || 0;
    return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
  };

  const isNewFormat = rawData.age || rawData.monthlyIncome || rawData.totalEquity || rawData.emergencyFundValue || rawData.mainGoal;

  return (
    <div 
      style={{ 
        position: 'fixed', 
        top: 0, left: 0, right: 0, bottom: 0, 
        background: 'rgba(0,0,0,0.85)', 
        backdropFilter: 'blur(8px)', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center', 
        zIndex: 9999, 
        padding: '1rem' 
      }}
      role="dialog"
      aria-modal="true"
    >
      <div 
        className="anim-fade-up" 
        style={{ 
          background: 'var(--bg-card-solid)', 
          padding: '2rem', 
          borderRadius: 'var(--r-xl)', 
          width: '100%', 
          maxWidth: '850px', 
          maxHeight: '88vh', 
          overflowY: 'auto', 
          border: '1px solid var(--border-color)', 
          position: 'relative', 
          boxShadow: '0 20px 50px rgba(0,0,0,0.8)' 
        }}
      >
        <button 
          onClick={onClose} 
          style={{ 
            position: 'absolute', 
            top: '1.5rem', 
            right: '1.5rem', 
            background: 'var(--bg-input)', 
            border: '1px solid var(--border-color)', 
            color: 'var(--text-muted)', 
            cursor: 'pointer', 
            borderRadius: 'var(--r-sm)', 
            padding: '0.4rem', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center' 
          }}
          aria-label="Fechar modal"
        >
          <X size={20} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
          <div style={{ width: '42px', height: '42px', borderRadius: 'var(--r-md)', background: 'var(--grad-brand)', color: '#0A0A0C', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <FileText size={22} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 900, color: 'var(--text-primary)', margin: 0 }}>
              Dossiê de Diagnóstico 360° {clientName ? `• ${clientName}` : ''}
            </h2>
            <p style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0' }}>
              Respostas detalhadas fornecidas pelo cliente no questionário oficial AFIC.
            </p>
          </div>
        </div>

        {!isNewFormat ? (
          <pre style={{ background: 'var(--bg-input)', padding: '1.25rem', borderRadius: 'var(--r-md)', fontSize: '0.85rem', color: 'var(--text-primary)', overflowX: 'auto', whiteSpace: 'pre-wrap' }}>
            {JSON.stringify(rawData, null, 2)}
          </pre>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            
            {/* Bloco 1: Perfil Pessoal & Família */}
            <div style={{ background: 'var(--bg-surface)', padding: '1.25rem', borderRadius: 'var(--r-lg)', border: '1px solid var(--border-color)' }}>
              <h3 style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--brand-primary)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '0.75rem' }}>
                1. Perfil Pessoal & Estilo de Vida
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem', fontSize: '0.875rem' }}>
                <div><strong style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Idade</strong>{rawData.age ? `${rawData.age} anos` : 'Não informada'}</div>
                <div><strong style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Profissão</strong>{rawData.profession || 'Não informada'}</div>
                <div><strong style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Estado Civil</strong>{rawData.maritalStatus || 'Não informado'}</div>
                <div><strong style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Dependentes / Filhos</strong>{rawData.dependentsInfo || 'Nenhum'}</div>
                <div style={{ gridColumn: 'span 2' }}><strong style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Hobbies & Interesses</strong>{rawData.hobbies || 'Não informados'}</div>
              </div>
            </div>

            {/* Bloco 2: Renda, Orçamento & Bancos */}
            <div style={{ background: 'var(--bg-surface)', padding: '1.25rem', borderRadius: 'var(--r-lg)', border: '1px solid var(--border-color)' }}>
              <h3 style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--brand-primary)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '0.75rem' }}>
                2. Renda, Orçamento & Fluxo de Caixa
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem', fontSize: '0.875rem' }}>
                <div><strong style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Renda Mensal Atual</strong><span style={{ color: 'var(--success)', fontWeight: 800 }}>{formatBrl(rawData.monthlyIncome)}</span></div>
                <div><strong style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Custos Mensais Totais</strong><span style={{ color: 'var(--danger)', fontWeight: 800 }}>{formatBrl(rawData.monthlyCosts)}</span></div>
                <div><strong style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Capacidade de Aporte</strong><span style={{ color: 'var(--brand-primary)', fontWeight: 800 }}>{formatBrl(rawData.monthlyContribution)}</span></div>
                <div><strong style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Cartões de Crédito</strong>{rawData.creditCards || (rawData.usesCreditCard === 'Não' ? 'Não utiliza' : 'Sim')}</div>
                <div><strong style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Bancos / Instituições</strong>{rawData.banks || 'Não informado'}</div>
                <div style={{ gridColumn: 'span 2' }}><strong style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Dívidas e Financiamentos Ativos</strong>{rawData.debtsInfo || 'Nenhuma dívida declarada'}</div>
              </div>
            </div>

            {/* Bloco 3: Arquitetura Patrimonial */}
            <div style={{ background: 'var(--bg-surface)', padding: '1.25rem', borderRadius: 'var(--r-lg)', border: '1px solid var(--border-color)' }}>
              <h3 style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--brand-primary)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '0.75rem' }}>
                3. Arquitetura Patrimonial & Imobilizados
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem', fontSize: '0.875rem' }}>
                <div><strong style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Patrimônio Total Declarado</strong><span style={{ fontWeight: 800 }}>{formatBrl(rawData.totalEquity)}</span></div>
                <div><strong style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Patrimônio Investido</strong><span>{formatBrl(rawData.investedEquity)}</span></div>
                <div><strong style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Patrimônio Imobilizado</strong><span>{formatBrl(rawData.immobilizedEquity)}</span></div>
                <div><strong style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Situação de Moradia</strong>{rawData.housingStatus || 'Não informada'}</div>
                <div style={{ gridColumn: 'span 2' }}><strong style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Veículos & Valor de Mercado</strong>{rawData.carInfo || 'Não informado'}</div>
              </div>
            </div>

            {/* Bloco 4: Blindagem & Proteção */}
            <div style={{ background: 'var(--bg-surface)', padding: '1.25rem', borderRadius: 'var(--r-lg)', border: '1px solid var(--border-color)' }}>
              <h3 style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--brand-primary)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '0.75rem' }}>
                4. Blindagem, Liquidez & Reserva
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem', fontSize: '0.875rem' }}>
                <div><strong style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Valor da Reserva de Emergência</strong><span style={{ fontWeight: 800, color: 'var(--success)' }}>{formatBrl(rawData.emergencyFundValue)}</span></div>
                <div><strong style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Alocação da Reserva</strong>{rawData.emergencyFundLocation || 'Separada'}</div>
                <div><strong style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Produto Utilizado</strong>{rawData.emergencyFundProduct || 'Tesouro Selic / CDB'}</div>
                <div><strong style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Seguro de Vida</strong><span className={rawData.hasLifeInsurance === 'Sim' ? 'afic-badge afic-badge--success' : 'afic-badge afic-badge--warning'}>{rawData.hasLifeInsurance || 'Não'}</span></div>
                <div><strong style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Plano de Saúde</strong><span className={rawData.hasHealthInsurance === 'Sim' ? 'afic-badge afic-badge--success' : 'afic-badge afic-badge--warning'}>{rawData.hasHealthInsurance || 'Sim'}</span></div>
              </div>
            </div>

            {/* Bloco 5: Objetivos & Risco */}
            <div style={{ background: 'var(--bg-surface)', padding: '1.25rem', borderRadius: 'var(--r-lg)', border: '1px solid var(--border-color)' }}>
              <h3 style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--brand-primary)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '0.75rem' }}>
                5. Objetivos, Filosofia de Investimento & Risco
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem', fontSize: '0.875rem' }}>
                <div style={{ gridColumn: 'span 2' }}><strong style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Principal Objetivo com Acúmulo de Patrimônio</strong><span style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)' }}>{rawData.mainGoal || 'Não informado'}</span></div>
                <div><strong style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Renda Mensal Necessária para Viver de Renda</strong><span style={{ fontWeight: 800, color: 'var(--brand-primary)' }}>{formatBrl(rawData.targetPassiveIncome)}</span></div>
                <div><strong style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Perfil Autodeclarado</strong><span style={{ textTransform: 'capitalize', fontWeight: 800 }}>{rawData.riskProfile || 'Não especificado'}</span></div>
                <div><strong style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Experiência com Investimentos</strong>{rawData.investmentExperience || 'Iniciante / Fundamentos'}</div>
                <div><strong style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>O que Deseja Melhorar</strong>{rawData.improvementGoals || 'Rentabilidade e Organização'}</div>
                <div><strong style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Restrição de Ativos / Setores</strong>{rawData.assetRestrictions || 'Nenhuma'}</div>
                <div><strong style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Histórico com Assessoria</strong>{rawData.previousAdvisory || 'Primeira vez'}</div>
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
  );
};

