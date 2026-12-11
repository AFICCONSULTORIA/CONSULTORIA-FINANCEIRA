import React, { useEffect, useMemo, useState } from 'react';
import { PDFDownloadLink } from '@react-pdf/renderer';
import {
  Download,
  Printer,
  Loader2,
  PenLine,
  Check,
  Sparkles,
  Trophy,
  AlertTriangle,
  Compass,
} from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { ClientExecutivePdfDocument, type ClientExecutivePdfProps } from './ClientExecutivePdfDocument';
import {
  REPORT_TYPES,
  generateReportNarrative,
  getReportTypeMeta,
  type ReportType,
} from './reportTemplates';

interface ClientExecutiveReportViewProps {
  clientId?: string;
  reportData: ClientExecutivePdfProps;
}

const PORTFOLIO_CLASSES = [
  { name: 'Renda Fixa (IPCA+ 40% • CDI 30% • Prefixado 30%)', target: '50%' },
  { name: 'Internacional — ETFs UCITS (IUCS, VFEA, SPXS, WSML, IGLN)', target: '22%' },
  { name: 'Ações Brasil — 13 empresas perenes ponderadas por nota', target: '20%' },
  { name: 'Fundos Imobiliários — 6 FIIs de Tijolo', target: '5%' },
  { name: 'Criptoativos — Bitcoin (2%) e Ethereum (1%)', target: '3%' },
];

export const ClientExecutiveReportView: React.FC<ClientExecutiveReportViewProps> = ({
  clientId,
  reportData,
}) => {
  const storageKey = clientId ? `afic_consultant_report_note_${clientId}` : null;

  const [reportType, setReportType] = useState<ReportType>(reportData.reportType || 'monthly_executive');
  const [consultantNotes, setConsultantNotes] = useState<string>(() => {
    if (reportData.consultantNotes) return reportData.consultantNotes;
    if (storageKey) {
      try {
        return localStorage.getItem(storageKey) || '';
      } catch {
        return '';
      }
    }
    return '';
  });
  const [savedFeedback, setSavedFeedback] = useState(false);

  const meta = getReportTypeMeta(reportType);
  const narrative = useMemo(() => generateReportNarrative(reportData), [reportData]);

  useEffect(() => {
    if (!storageKey) return;
    try {
      localStorage.setItem(storageKey, consultantNotes);
      if (consultantNotes.trim()) {
        setSavedFeedback(true);
        const t = window.setTimeout(() => setSavedFeedback(false), 1500);
        return () => window.clearTimeout(t);
      }
    } catch {}
  }, [consultantNotes, storageKey]);

  const enrichedData: ClientExecutivePdfProps = {
    ...reportData,
    reportType,
    consultantNotes,
    achievements: narrative.achievements,
    attentionPoints: narrative.attentionPoints,
    nextStepsTips: narrative.nextStepsTips,
  };

  const fileName = `AFIC_${meta.id}_${reportData.clientName.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`;

  const formatCurrency = (val: number) =>
    Number(val || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }} className="anim-fade-up">
      {/* Barra de Ações */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }} className="hide-on-print">
        <div>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
            Central de Emissão Personalizada
          </h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0.25rem 0 0' }}>
            Escolha o modelo de relatório, personalize seu parecer e baixe o PDF pronto para envio.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <Button variant="outline" onClick={() => window.print()} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Printer size={16} /> Imprimir
          </Button>

          <PDFDownloadLink
            document={<ClientExecutivePdfDocument {...enrichedData} />}
            fileName={fileName}
            style={{ textDecoration: 'none' }}
          >
            {({ loading }) => (
              <Button
                variant="primary"
                disabled={loading}
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: '190px', justifyContent: 'center' }}
              >
                {loading ? (
                  <>
                    <Loader2 size={16} className="anim-spin" /> Compilando PDF...
                  </>
                ) : (
                  <>
                    <Download size={16} /> Baixar {meta.shortLabel}
                  </>
                )}
              </Button>
            )}
          </PDFDownloadLink>
        </div>
      </div>

      {/* Seletor dos 4 Modelos de Relatório */}
      <div
        className="hide-on-print"
        style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}
      >
        {REPORT_TYPES.map((rt) => {
          const isSelected = rt.id === reportType;
          return (
            <button
              key={rt.id}
              type="button"
              onClick={() => setReportType(rt.id)}
              style={{
                textAlign: 'left',
                padding: '0.9rem 1.05rem',
                borderRadius: 'var(--r-lg)',
                border: isSelected ? '1.5px solid var(--brand-primary)' : '1px solid var(--border-color)',
                background: isSelected ? 'rgba(234, 179, 8, 0.08)' : 'var(--bg-card)',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontSize: '0.88rem', fontWeight: 800, color: isSelected ? 'var(--brand-primary)' : 'var(--text-primary)' }}>
                {rt.label}
              </div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: '0.25rem', lineHeight: 1.4 }}>
                {rt.subtitle}
              </div>
            </button>
          );
        })}
      </div>

      {/* Editor do Parecer Personalizado do Consultor */}
      <Card style={{ padding: '1.25rem 1.5rem', border: '1px solid var(--border-brand)' }} className="hide-on-print">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', marginBottom: '0.6rem', gap: '0.5rem' }}>
          <label htmlFor="consultant-report-notes" style={{ fontSize: '0.88rem', fontWeight: 800, color: 'var(--text-primary)', display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
            <PenLine size={16} color="var(--brand-primary)" />
            Mensagem Personalizada do Consultor
          </label>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            {savedFeedback && (
              <span style={{ fontSize: '0.75rem', color: 'var(--success)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                <Check size={13} /> Salvo
              </span>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setConsultantNotes(narrative.suggestedConsultantNote)}
              style={{ fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
            >
              <Sparkles size={13} color="var(--brand-primary)" /> Gerar sugestão de parecer
            </Button>
          </div>
        </div>
        <textarea
          id="consultant-report-notes"
          rows={3}
          value={consultantNotes}
          onChange={e => setConsultantNotes(e.target.value)}
          placeholder="Escreva uma mensagem personalizada parabenizando a evolução e destacando a prioridade do mês..."
          style={{ width: '100%', fontSize: '0.88rem', lineHeight: 1.5 }}
        />
      </Card>

      {/* Prévia Fiel Premium Gold */}
      <Card style={{ padding: '2.25rem', background: '#ffffff', color: '#0f172a', border: '1px solid #e2e8f0', boxShadow: '0 10px 25px rgba(0,0,0,0.06)' }}>
        {/* Header Banner */}
        <div style={{ background: '#0f172a', borderRadius: '8px', padding: '1.5rem 1.75rem', marginBottom: '1.5rem', borderBottom: '4px solid #eab308', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h2 style={{ fontSize: '1.45rem', fontWeight: 900, color: '#eab308', margin: 0, letterSpacing: '0.6px' }}>
              AFIC CONSULTORIA
            </h2>
            <p style={{ fontSize: '0.78rem', color: '#cbd5e1', margin: '0.25rem 0 0', textTransform: 'uppercase', letterSpacing: '0.8px', fontWeight: 700 }}>
              {meta.label}
            </p>
          </div>

          <div style={{ textAlign: 'right' }}>
            <strong style={{ fontSize: '1rem', color: '#ffffff', display: 'block' }}>{reportData.clientName}</strong>
            {reportData.referenceMonth && (
              <span style={{ fontSize: '0.82rem', color: '#facc15', fontWeight: 700, display: 'block' }}>
                Competência: {reportData.referenceMonth}
              </span>
            )}
            <span style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'block' }}>Emissão: {reportData.date}</span>
          </div>
        </div>

        {/* Parecer Personalizado */}
        {consultantNotes.trim() && (
          <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderLeft: '4px solid #d97706', borderRadius: '6px', padding: '1rem 1.25rem', marginBottom: '1.5rem' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#92400e', textTransform: 'uppercase', marginBottom: '0.35rem' }}>
              Mensagem Personalizada do seu Consultor
            </div>
            <p style={{ fontSize: '0.88rem', color: '#1e293b', margin: 0, lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>
              {consultantNotes}
            </p>
          </div>
        )}

        {/* Panorama KPIs */}
        <div style={{ marginBottom: '1.5rem' }}>
          <h4 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0f172a', background: '#f8fafc', borderLeft: '4px solid #d97706', padding: '0.45rem 0.85rem', textTransform: 'uppercase', marginBottom: '0.9rem' }}>
            Panorama Patrimonial & Saúde Financeira
          </h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '0.85rem' }}>
            <div style={{ background: '#f8fafc', padding: '0.9rem', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
              <span style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Health Score</span>
              <h3 style={{ fontSize: '1.4rem', fontWeight: 900, color: '#b45309', margin: '0.2rem 0 0' }}>{reportData.healthScore}/100</h3>
            </div>
            <div style={{ background: '#f8fafc', padding: '0.9rem', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
              <span style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Renda Mensal</span>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: '0.2rem 0 0' }}>{formatCurrency(reportData.monthlyIncome)}</h3>
              <span style={{ fontSize: '0.72rem', color: '#15803d', fontWeight: 700 }}>Poupança: {reportData.savingRate}%</span>
            </div>
            <div style={{ background: '#f8fafc', padding: '0.9rem', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
              <span style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Custos Fixos</span>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: '0.2rem 0 0' }}>{formatCurrency(reportData.fixedCosts)}</h3>
            </div>
            <div style={{ background: '#f8fafc', padding: '0.9rem', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
              <span style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Patrimônio & Liquidez</span>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#15803d', margin: '0.2rem 0 0' }}>{formatCurrency(reportData.totalEquity)}</h3>
              <span style={{ fontSize: '0.72rem', color: '#64748b' }}>Reserva: {reportData.emergencyFundMonths} meses</span>
            </div>
          </div>
        </div>

        {/* Evolução & Conquistas + Pontos de Atenção */}
        {(meta.sections.showAchievements || meta.sections.showAttention) && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
            {meta.sections.showAchievements && (
              <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderLeft: '4px solid #16a34a', borderRadius: '6px', padding: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', fontWeight: 800, color: '#166534', textTransform: 'uppercase', marginBottom: '0.55rem' }}>
                  <Trophy size={15} /> Evolução & Conquistas
                </div>
                <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.84rem', color: '#1e293b', lineHeight: 1.5, display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  {narrative.achievements.map((a, i) => <li key={i}>{a}</li>)}
                </ul>
              </div>
            )}

            {meta.sections.showAttention && (
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderLeft: '4px solid #dc2626', borderRadius: '6px', padding: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', fontWeight: 800, color: '#991b1b', textTransform: 'uppercase', marginBottom: '0.55rem' }}>
                  <AlertTriangle size={15} /> Pontos de Atenção
                </div>
                <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.84rem', color: '#1e293b', lineHeight: 1.5, display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  {narrative.attentionPoints.map((p, i) => <li key={i}>{p}</li>)}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Dicas de Próximos Passos */}
        {meta.sections.showNextSteps && (
          <div style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderLeft: '4px solid #0f172a', borderRadius: '6px', padding: '1rem 1.25rem', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', marginBottom: '0.55rem' }}>
              <Compass size={15} color="#b45309" /> Dicas de Próximos Passos (Próximos 30 Dias)
            </div>
            <ol style={{ margin: 0, paddingLeft: '1.2rem', fontSize: '0.84rem', color: '#1e293b', lineHeight: 1.55, display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              {narrative.nextStepsTips.map((tip, i) => <li key={i}>{tip}</li>)}
            </ol>
          </div>
        )}

        {/* 5 Baldes */}
        {meta.sections.showBuckets && (
          <div style={{ marginBottom: '1.5rem' }}>
            <h4 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0f172a', background: '#f8fafc', borderLeft: '4px solid #d97706', padding: '0.45rem 0.85rem', textTransform: 'uppercase', marginBottom: '0.9rem' }}>
              Estratégia dos 5 Baldes de Orçamento
            </h4>
            <div style={{ border: '1px solid #e2e8f0', borderRadius: '6px', overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.83rem' }}>
                <thead>
                  <tr style={{ background: '#0f172a', color: '#ffffff' }}>
                    <th style={{ padding: '0.6rem 0.85rem' }}>Balde</th>
                    <th style={{ padding: '0.6rem 0.85rem', textAlign: 'center' }}>% Alvo</th>
                    <th style={{ padding: '0.6rem 0.85rem', textAlign: 'right' }}>Valor Mensal</th>
                    <th style={{ padding: '0.6rem 0.85rem' }}>Diretriz</th>
                  </tr>
                </thead>
                <tbody>
                  {reportData.buckets.map((b, i) => (
                    <tr key={b.type || i} style={{ borderTop: '1px solid #e2e8f0', background: i % 2 === 1 ? '#f8fafc' : '#ffffff' }}>
                      <td style={{ padding: '0.6rem 0.85rem', fontWeight: 700 }}>{b.label}</td>
                      <td style={{ padding: '0.6rem 0.85rem', textAlign: 'center', fontWeight: 800, color: '#b45309' }}>{b.percentage}%</td>
                      <td style={{ padding: '0.6rem 0.85rem', textAlign: 'right', fontWeight: 600 }}>{formatCurrency(b.amount)}</td>
                      <td style={{ padding: '0.6rem 0.85rem', color: '#475569' }}>{b.description || 'Alocação planejada.'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Política AFIC */}
        {meta.sections.showPortfolio && (
          <div style={{ marginBottom: '1.5rem' }}>
            <h4 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0f172a', background: '#f8fafc', borderLeft: '4px solid #d97706', padding: '0.45rem 0.85rem', textTransform: 'uppercase', marginBottom: '0.9rem' }}>
              Política AFIC — Balanceado Acumulação (50% RF / 50% RV)
            </h4>
            <div style={{ border: '1px solid #e2e8f0', borderRadius: '6px', overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.83rem' }}>
                <thead>
                  <tr style={{ background: '#0f172a', color: '#ffffff' }}>
                    <th style={{ padding: '0.55rem 0.85rem' }}>Classe de Ativos</th>
                    <th style={{ padding: '0.55rem 0.85rem', textAlign: 'right' }}>Peso Alvo</th>
                  </tr>
                </thead>
                <tbody>
                  {PORTFOLIO_CLASSES.map((c, idx) => (
                    <tr key={c.name} style={{ borderTop: '1px solid #e2e8f0', background: idx % 2 === 1 ? '#f8fafc' : '#ffffff' }}>
                      <td style={{ padding: '0.55rem 0.85rem', color: '#334155' }}>{c.name}</td>
                      <td style={{ padding: '0.55rem 0.85rem', textAlign: 'right', fontWeight: 800, color: '#b45309' }}>{c.target}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Plano de Ação */}
        {meta.sections.showActionPlan && (
          <div>
            <h4 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0f172a', background: '#f8fafc', borderLeft: '4px solid #d97706', padding: '0.45rem 0.85rem', textTransform: 'uppercase', marginBottom: '0.9rem' }}>
              Plano de Ação & Checklist
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              {reportData.actionPlans.length === 0 ? (
                <p style={{ fontSize: '0.83rem', color: '#64748b', fontStyle: 'italic' }}>
                  Nenhuma pendência crítica registrada para este ciclo.
                </p>
              ) : (
                reportData.actionPlans.map((plan, i) => (
                  <div key={plan.id || i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.55rem 0.85rem', background: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ fontWeight: 800, color: '#b45309', fontSize: '0.83rem' }}>{i + 1}.</span>
                      <span style={{ fontWeight: 700, fontSize: '0.83rem', color: '#1e293b' }}>{plan.title}</span>
                    </div>
                    <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '0.18rem 0.5rem', borderRadius: '4px', background: plan.status === 'completed' ? '#dcfce7' : '#fef3c7', color: plan.status === 'completed' ? '#166534' : '#92400e' }}>
                      {plan.status === 'completed' ? 'Concluída' : 'Em andamento'}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};
