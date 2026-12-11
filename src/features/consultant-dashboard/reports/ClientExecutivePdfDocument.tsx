import React from 'react';
import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer';
import {
  generateReportNarrative,
  getReportTypeMeta,
  type ReportType,
} from './reportTemplates';

export interface ClientProfileSummary {
  profession?: string;
  age?: string;
  maritalStatus?: string;
  dependentsInfo?: string;
  housingStatus?: string;
  hasLifeInsurance?: string;
  hasHealthInsurance?: string;
  mainGoal?: string;
  targetPassiveIncome?: string;
  emergencyFundProduct?: string;
}

export interface ClientExecutivePdfProps {
  clientName: string;
  clientEmail?: string;
  clientPhone?: string;
  consultantName?: string;
  date: string;
  referenceMonth?: string;
  reportType?: ReportType;
  healthScore: number;
  healthStatus: string;
  monthlyIncome: number;
  fixedCosts: number;
  totalDebt: number;
  totalEquity: number;
  liquidReserve?: number;
  savingRate: number;
  emergencyFundMonths: number;
  riskProfile?: string;
  consultantNotes?: string;
  profileSummary?: ClientProfileSummary;
  achievements?: string[];
  attentionPoints?: string[];
  nextStepsTips?: string[];
  buckets: {
    type: string;
    label: string;
    percentage: number;
    amount: number;
    description?: string;
  }[];
  actionPlans: {
    id: string;
    title: string;
    description?: string;
    category?: 'urgent' | 'organization' | 'growth';
    status: 'pending' | 'completed';
    due_date?: string;
  }[];
}

const PORTFOLIO_CLASSES = [
  { name: 'Renda Fixa (IPCA+ 40% • CDI 30% • Prefixado 30%)', target: '50%' },
  { name: 'Internacional — ETFs UCITS (IUCS, VFEA, SPXS, WSML, IGLN)', target: '22%' },
  { name: 'Ações Brasil — 13 empresas perenes ponderadas por nota', target: '20%' },
  { name: 'Fundos Imobiliários — 6 FIIs de Tijolo (Logística, Híbrido, Shoppings)', target: '5%' },
  { name: 'Criptoativos — Bitcoin (2%) e Ethereum (1%)', target: '3%' },
];

const STATUS_PT: Record<string, string> = {
  excellent: 'EXCELENTE',
  good: 'BOM',
  attention: 'ATENÇÃO',
  critical: 'CRÍTICO',
};

const CATEGORY_PT: Record<string, string> = {
  urgent: 'PRIORITÁRIA',
  organization: 'ORGANIZAÇÃO',
  growth: 'CRESCIMENTO',
};

const styles = StyleSheet.create({
  page: {
    paddingTop: 30,
    paddingBottom: 46,
    paddingHorizontal: 36,
    backgroundColor: '#ffffff',
    color: '#0f172a',
    fontSize: 8.8,
    fontFamily: 'Helvetica',
  },
  headerBanner: {
    backgroundColor: '#0f172a',
    borderRadius: 6,
    padding: 15,
    marginBottom: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 3,
    borderBottomColor: '#eab308',
  },
  brandTitle: {
    fontSize: 14.5,
    fontWeight: 'bold',
    color: '#eab308',
    letterSpacing: 0.8,
  },
  brandSubtitle: {
    fontSize: 7.5,
    color: '#cbd5e1',
    marginTop: 3,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  headerMeta: { alignItems: 'flex-end' },
  metaName: { fontSize: 10, fontWeight: 'bold', color: '#ffffff' },
  metaHighlight: { fontSize: 8, fontWeight: 'bold', color: '#facc15', marginTop: 2 },
  metaMuted: { fontSize: 7.3, color: '#94a3b8', marginTop: 1.5 },

  sectionTitleBox: {
    backgroundColor: '#f8fafc',
    borderLeftWidth: 3,
    borderLeftColor: '#d97706',
    paddingVertical: 4.5,
    paddingHorizontal: 8,
    marginBottom: 7,
    marginTop: 9,
  },
  sectionTitleText: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#0f172a',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },

  kpiRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8, gap: 7 },
  kpiCard: {
    flex: 1,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 5,
    padding: 8,
  },
  kpiLabel: { fontSize: 6.5, color: '#64748b', textTransform: 'uppercase', fontWeight: 'bold' },
  kpiValue: { fontSize: 12, fontWeight: 'bold', color: '#0f172a', marginTop: 3 },
  kpiGold: { color: '#b45309' },
  kpiGreen: { color: '#15803d' },
  kpiSub: { fontSize: 6.8, color: '#64748b', marginTop: 2 },

  notesBox: {
    backgroundColor: '#fffbeb',
    borderWidth: 1,
    borderColor: '#fde68a',
    borderLeftWidth: 3,
    borderLeftColor: '#d97706',
    borderRadius: 5,
    padding: 9,
    marginBottom: 8,
  },
  notesTitle: { fontSize: 7.8, fontWeight: 'bold', color: '#92400e', textTransform: 'uppercase', marginBottom: 3 },
  notesText: { fontSize: 8.3, color: '#1e293b', lineHeight: 1.45 },

  twoColRow: { flexDirection: 'row', gap: 8, marginBottom: 6 },
  boxGreen: {
    flex: 1,
    backgroundColor: '#f0fdf4',
    borderWidth: 1,
    borderColor: '#bbf7d0',
    borderLeftWidth: 3,
    borderLeftColor: '#16a34a',
    borderRadius: 5,
    padding: 8,
  },
  boxGreenTitle: { fontSize: 7.8, fontWeight: 'bold', color: '#166534', textTransform: 'uppercase', marginBottom: 4 },
  boxAmber: {
    flex: 1,
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    borderLeftWidth: 3,
    borderLeftColor: '#dc2626',
    borderRadius: 5,
    padding: 8,
  },
  boxAmberTitle: { fontSize: 7.8, fontWeight: 'bold', color: '#991b1b', textTransform: 'uppercase', marginBottom: 4 },
  bulletRow: { flexDirection: 'row', marginBottom: 3.5 },
  bulletDot: { width: 10, fontSize: 8, fontWeight: 'bold', color: '#334155' },
  bulletText: { flex: 1, fontSize: 7.8, color: '#1e293b', lineHeight: 1.38 },

  tipsBox: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderLeftWidth: 3,
    borderLeftColor: '#0f172a',
    borderRadius: 5,
    padding: 9,
    marginBottom: 8,
  },
  tipsTitle: { fontSize: 7.8, fontWeight: 'bold', color: '#0f172a', textTransform: 'uppercase', marginBottom: 4 },

  profileGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 6 },
  profileChip: {
    width: '32%',
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 4,
    padding: 6,
  },
  profileChipLabel: { fontSize: 6.3, color: '#64748b', textTransform: 'uppercase', fontWeight: 'bold' },
  profileChipValue: { fontSize: 7.8, color: '#0f172a', fontWeight: 'bold', marginTop: 2 },

  table: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 5,
    overflow: 'hidden',
    marginBottom: 7,
  },
  tableHeaderRow: { flexDirection: 'row', backgroundColor: '#0f172a', paddingVertical: 5.5, paddingHorizontal: 8 },
  tableHeaderCol: { color: '#f8fafc', fontSize: 7.3, fontWeight: 'bold', textTransform: 'uppercase' },
  tableRow: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#e2e8f0', paddingVertical: 5.5, paddingHorizontal: 8, alignItems: 'center' },
  tableRowEven: { backgroundColor: '#f8fafc' },
  colBucketName: { width: '24%' },
  colBucketPct: { width: '12%', textAlign: 'center' },
  colBucketAmount: { width: '20%', textAlign: 'right', paddingRight: 8 },
  colBucketDesc: { width: '44%' },
  colClassName: { width: '82%' },
  colClassTarget: { width: '18%', textAlign: 'right' },
  cellText: { fontSize: 7.8, color: '#334155' },
  cellTextBold: { fontSize: 7.8, fontWeight: 'bold', color: '#0f172a' },

  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 4,
    marginBottom: 4,
    backgroundColor: '#ffffff',
  },
  actionLeft: { flexDirection: 'row', alignItems: 'center', width: '76%' },
  actionBadge: { fontSize: 6.3, fontWeight: 'bold', paddingVertical: 2, paddingHorizontal: 5, borderRadius: 3, marginRight: 7, textTransform: 'uppercase' },
  badgeUrgent: { backgroundColor: '#fee2e2', color: '#991b1b' },
  badgeOrg: { backgroundColor: '#fef3c7', color: '#92400e' },
  badgeGrowth: { backgroundColor: '#dcfce7', color: '#166534' },
  actionTitle: { fontSize: 7.8, color: '#0f172a', fontWeight: 'bold' },
  actionDue: { fontSize: 7, color: '#64748b', width: '22%', textAlign: 'right', fontWeight: 'bold' },

  signaturesContainer: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 18, paddingHorizontal: 24 },
  signatureBlock: { width: '40%', alignItems: 'center' },
  signatureLine: { width: '100%', borderBottomWidth: 1, borderBottomColor: '#334155', marginBottom: 4 },
  signatureLabel: { fontSize: 8, fontWeight: 'bold', color: '#0f172a' },
  signatureRole: { fontSize: 7, color: '#64748b' },

  footer: {
    position: 'absolute',
    bottom: 18,
    left: 36,
    right: 36,
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    paddingTop: 5,
  },
  footerText: { fontSize: 7, color: '#94a3b8' },
});

export const ClientExecutivePdfDocument: React.FC<ClientExecutivePdfProps> = (props) => {
  const {
    clientName,
    clientEmail,
    clientPhone,
    consultantName = 'Consultor Especialista AFIC',
    date,
    referenceMonth,
    reportType = 'monthly_executive',
    healthScore,
    healthStatus,
    monthlyIncome,
    fixedCosts,
    totalDebt,
    totalEquity,
    liquidReserve,
    savingRate,
    emergencyFundMonths,
    consultantNotes,
    profileSummary,
    buckets,
    actionPlans,
  } = props;

  const meta = getReportTypeMeta(reportType);
  const autoNarrative = generateReportNarrative(props);
  const achievements = props.achievements ?? autoNarrative.achievements;
  const attentionPoints = props.attentionPoints ?? autoNarrative.attentionPoints;
  const nextStepsTips = props.nextStepsTips ?? autoNarrative.nextStepsTips;

  const formatCurrency = (val: number) =>
    Number(val || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

  const fixedCostPct = monthlyIncome > 0 ? Math.round((fixedCosts / monthlyIncome) * 100) : 0;
  const statusLabel = STATUS_PT[healthStatus] || healthStatus.toUpperCase();

  return (
    <Document title={`${meta.label}_${clientName.replace(/\s+/g, '_')}`} author="AFIC Consultoria Financeira">
      <Page size="A4" style={styles.page}>
        {/* Cabeçalho Premium Gold */}
        <View style={styles.headerBanner}>
          <View>
            <Text style={styles.brandTitle}>AFIC CONSULTORIA</Text>
            <Text style={styles.brandSubtitle}>{meta.label}</Text>
          </View>
          <View style={styles.headerMeta}>
            <Text style={styles.metaName}>{clientName}</Text>
            {referenceMonth ? <Text style={styles.metaHighlight}>Competência: {referenceMonth}</Text> : null}
            {clientEmail ? <Text style={styles.metaMuted}>{clientEmail}</Text> : null}
            {clientPhone ? <Text style={styles.metaMuted}>{clientPhone}</Text> : null}
            <Text style={styles.metaMuted}>Emissão: {date}</Text>
          </View>
        </View>

        {/* Parecer Personalizado do Consultor */}
        {consultantNotes && consultantNotes.trim() !== '' && (
          <View style={styles.notesBox} wrap={false}>
            <Text style={styles.notesTitle}>Mensagem Personalizada do seu Consultor</Text>
            <Text style={styles.notesText}>{consultantNotes.trim()}</Text>
          </View>
        )}

        {/* Panorama Patrimonial */}
        <View style={styles.sectionTitleBox}>
          <Text style={styles.sectionTitleText}>Panorama Patrimonial & Saúde Financeira</Text>
        </View>

        <View style={styles.kpiRow} wrap={false}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Health Score</Text>
            <Text style={[styles.kpiValue, styles.kpiGold]}>{healthScore}/100</Text>
            <Text style={styles.kpiSub}>Status: {statusLabel}</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Renda Mensal</Text>
            <Text style={styles.kpiValue}>{formatCurrency(monthlyIncome)}</Text>
            <Text style={styles.kpiSub}>Poupança estimada: {savingRate}%</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Custos Fixos</Text>
            <Text style={styles.kpiValue}>{formatCurrency(fixedCosts)}</Text>
            <Text style={styles.kpiSub}>{fixedCostPct}% da renda</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Patrimônio & Liquidez</Text>
            <Text style={[styles.kpiValue, styles.kpiGreen]}>{formatCurrency(totalEquity)}</Text>
            <Text style={styles.kpiSub}>
              Reserva: {emergencyFundMonths}m{liquidReserve ? ` (${formatCurrency(liquidReserve)})` : ''}
            </Text>
          </View>
        </View>

        {/* Perfil & Proteção */}
        {meta.sections.showProfile && profileSummary && (profileSummary.profession || profileSummary.mainGoal || profileSummary.hasLifeInsurance) && (
          <View style={styles.profileGrid} wrap={false}>
            {profileSummary.profession && (
              <View style={styles.profileChip}>
                <Text style={styles.profileChipLabel}>Profissão / Idade</Text>
                <Text style={styles.profileChipValue}>
                  {profileSummary.profession}{profileSummary.age ? ` • ${profileSummary.age} anos` : ''}
                </Text>
              </View>
            )}
            {profileSummary.mainGoal && (
              <View style={styles.profileChip}>
                <Text style={styles.profileChipLabel}>Objetivo Principal</Text>
                <Text style={styles.profileChipValue}>{profileSummary.mainGoal}</Text>
              </View>
            )}
            <View style={styles.profileChip}>
              <Text style={styles.profileChipLabel}>Blindagem / Passivos</Text>
              <Text style={styles.profileChipValue}>
                Vida: {profileSummary.hasLifeInsurance || 'N/I'} • Dívidas: {totalDebt > 0 ? formatCurrency(totalDebt) : 'Zero'}
              </Text>
            </View>
          </View>
        )}

        {/* Evolução & Conquistas + Pontos de Atenção */}
        {(meta.sections.showAchievements || meta.sections.showAttention) && (
          <View style={styles.twoColRow} wrap={false}>
            {meta.sections.showAchievements && (
              <View style={styles.boxGreen}>
                <Text style={styles.boxGreenTitle}>Evolução & Conquistas</Text>
                {achievements.map((item, idx) => (
                  <View key={idx} style={styles.bulletRow}>
                    <Text style={[styles.bulletDot, { color: '#15803d' }]}>+</Text>
                    <Text style={styles.bulletText}>{item}</Text>
                  </View>
                ))}
              </View>
            )}

            {meta.sections.showAttention && (
              <View style={styles.boxAmber}>
                <Text style={styles.boxAmberTitle}>Pontos de Atenção</Text>
                {attentionPoints.map((item, idx) => (
                  <View key={idx} style={styles.bulletRow}>
                    <Text style={[styles.bulletDot, { color: '#dc2626' }]}>!</Text>
                    <Text style={styles.bulletText}>{item}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Dicas de Próximos Passos */}
        {meta.sections.showNextSteps && nextStepsTips.length > 0 && (
          <View style={styles.tipsBox} wrap={false}>
            <Text style={styles.tipsTitle}>Dicas de Próximos Passos (Próximos 30 Dias)</Text>
            {nextStepsTips.map((tip, idx) => (
              <View key={idx} style={styles.bulletRow}>
                <Text style={[styles.bulletDot, styles.kpiGold]}>{idx + 1}.</Text>
                <Text style={styles.bulletText}>{tip}</Text>
              </View>
            ))}
          </View>
        )}

        {/* 5 Baldes */}
        {meta.sections.showBuckets && (
          <View wrap={false}>
            <View style={styles.sectionTitleBox}>
              <Text style={styles.sectionTitleText}>Estratégia dos 5 Baldes de Orçamento</Text>
            </View>
            <View style={styles.table}>
              <View style={styles.tableHeaderRow}>
                <Text style={[styles.tableHeaderCol, styles.colBucketName]}>Balde</Text>
                <Text style={[styles.tableHeaderCol, styles.colBucketPct]}>% Alvo</Text>
                <Text style={[styles.tableHeaderCol, styles.colBucketAmount]}>Valor Mensal</Text>
                <Text style={[styles.tableHeaderCol, styles.colBucketDesc]}>Diretriz</Text>
              </View>
              {buckets.map((b, index) => (
                <View key={b.type || index} style={[styles.tableRow, index % 2 === 1 ? styles.tableRowEven : {}]}>
                  <Text style={[styles.cellTextBold, styles.colBucketName]}>{b.label}</Text>
                  <Text style={[styles.cellTextBold, styles.colBucketPct, styles.kpiGold]}>{b.percentage}%</Text>
                  <Text style={[styles.cellText, styles.colBucketAmount]}>{formatCurrency(b.amount)}</Text>
                  <Text style={[styles.cellText, styles.colBucketDesc]}>{b.description || 'Alocação planejada.'}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Política AFIC 50/50 */}
        {meta.sections.showPortfolio && (
          <View wrap={false}>
            <View style={styles.sectionTitleBox}>
              <Text style={styles.sectionTitleText}>Política AFIC — Balanceado Acumulação (50% RF / 50% RV)</Text>
            </View>
            <View style={styles.table}>
              <View style={styles.tableHeaderRow}>
                <Text style={[styles.tableHeaderCol, styles.colClassName]}>Classe de Ativos</Text>
                <Text style={[styles.tableHeaderCol, styles.colClassTarget]}>Peso Alvo</Text>
              </View>
              {PORTFOLIO_CLASSES.map((item, idx) => (
                <View key={item.name} style={[styles.tableRow, idx % 2 === 1 ? styles.tableRowEven : {}]}>
                  <Text style={[styles.cellText, styles.colClassName]}>{item.name}</Text>
                  <Text style={[styles.cellTextBold, styles.colClassTarget, styles.kpiGold]}>{item.target}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Plano de Ação */}
        {meta.sections.showActionPlan && (
          <View wrap={false}>
            <View style={styles.sectionTitleBox}>
              <Text style={styles.sectionTitleText}>Plano de Ação & Checklist</Text>
            </View>
            <View style={{ marginBottom: 6 }}>
              {actionPlans.length === 0 ? (
                <Text style={{ fontSize: 8, color: '#64748b', fontStyle: 'italic', padding: 6 }}>
                  Nenhuma pendência crítica registrada para este ciclo.
                </Text>
              ) : (
                actionPlans.slice(0, 7).map((plan) => (
                  <View key={plan.id} style={styles.actionRow}>
                    <View style={styles.actionLeft}>
                      <Text
                        style={[
                          styles.actionBadge,
                          plan.category === 'urgent'
                            ? styles.badgeUrgent
                            : plan.category === 'growth'
                            ? styles.badgeGrowth
                            : styles.badgeOrg,
                        ]}
                      >
                        {CATEGORY_PT[plan.category || 'organization'] || 'AÇÃO'}
                      </Text>
                      <Text style={styles.actionTitle}>{plan.title}</Text>
                    </View>
                    <Text style={styles.actionDue}>
                      {plan.status === 'completed'
                        ? 'CONCLUÍDO'
                        : plan.due_date
                        ? `Prazo: ${new Date(plan.due_date).toLocaleDateString('pt-BR')}`
                        : 'EM ANDAMENTO'}
                    </Text>
                  </View>
                ))
              )}
            </View>
          </View>
        )}

        {/* Assinaturas */}
        <View style={styles.signaturesContainer} wrap={false}>
          <View style={styles.signatureBlock}>
            <View style={styles.signatureLine} />
            <Text style={styles.signatureLabel}>{consultantName}</Text>
            <Text style={styles.signatureRole}>Consultor Especialista • AFIC</Text>
          </View>
          <View style={styles.signatureBlock}>
            <View style={styles.signatureLine} />
            <Text style={styles.signatureLabel}>{clientName}</Text>
            <Text style={styles.signatureRole}>Cliente AFIC</Text>
          </View>
        </View>

        {/* Rodapé */}
        <View style={styles.footer} fixed>
          <Text style={styles.footerText}>
            AFIC Consultoria Financeira • {meta.label}
          </Text>
          <Text
            style={styles.footerText}
            render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`}
          />
        </View>
      </Page>
    </Document>
  );
};
