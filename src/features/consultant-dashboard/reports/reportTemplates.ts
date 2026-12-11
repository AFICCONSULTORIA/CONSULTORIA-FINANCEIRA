import type { ClientExecutivePdfProps } from './ClientExecutivePdfDocument';

export type ReportType =
  | 'monthly_executive'
  | 'initial_diagnostic'
  | 'investment_review'
  | 'quick_summary';

export interface ReportTypeMeta {
  id: ReportType;
  label: string;
  shortLabel: string;
  subtitle: string;
  sections: {
    showProfile: boolean;
    showAchievements: boolean;
    showAttention: boolean;
    showBuckets: boolean;
    showPortfolio: boolean;
    showNextSteps: boolean;
    showActionPlan: boolean;
  };
}

export const REPORT_TYPES: ReportTypeMeta[] = [
  {
    id: 'monthly_executive',
    label: 'Relatório Mensal 360°',
    shortLabel: 'Mensal 360°',
    subtitle: 'Completo: evolução, atenção, 5 Baldes, Carteira AFIC, dicas e plano de ação.',
    sections: {
      showProfile: true,
      showAchievements: true,
      showAttention: true,
      showBuckets: true,
      showPortfolio: true,
      showNextSteps: true,
      showActionPlan: true,
    },
  },
  {
    id: 'quick_summary',
    label: 'Resumo Executivo (1 Página)',
    shortLabel: 'Resumo 1 Pág.',
    subtitle: 'Direto ao ponto para WhatsApp: KPIs, conquistas, pontos de atenção e próximos passos.',
    sections: {
      showProfile: false,
      showAchievements: true,
      showAttention: true,
      showBuckets: false,
      showPortfolio: false,
      showNextSteps: true,
      showActionPlan: true,
    },
  },
  {
    id: 'initial_diagnostic',
    label: 'Diagnóstico Inicial (Boas-Vindas)',
    shortLabel: 'Diagnóstico',
    subtitle: 'Raio-X inicial, blindagem patrimonial, divisão dos 5 Baldes e plano de 90 dias.',
    sections: {
      showProfile: true,
      showAchievements: true,
      showAttention: true,
      showBuckets: true,
      showPortfolio: false,
      showNextSteps: true,
      showActionPlan: true,
    },
  },
  {
    id: 'investment_review',
    label: 'Revisão de Carteira & Aportes',
    shortLabel: 'Carteira & Aportes',
    subtitle: 'Foco em patrimônio, reserva líquida, Política AFIC 50/50 e rebalanceamento.',
    sections: {
      showProfile: false,
      showAchievements: true,
      showAttention: true,
      showBuckets: false,
      showPortfolio: true,
      showNextSteps: true,
      showActionPlan: false,
    },
  },
];

export const getReportTypeMeta = (type: ReportType = 'monthly_executive'): ReportTypeMeta =>
  REPORT_TYPES.find(t => t.id === type) || REPORT_TYPES[0];

export interface ReportNarrative {
  achievements: string[];
  attentionPoints: string[];
  nextStepsTips: string[];
  suggestedConsultantNote: string;
}

const fmtBRL = (val: number) =>
  Number(val || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  });

/**
 * Gera automaticamente conquistas (parabenização), pontos de atenção e dicas práticas
 * de próximos passos com base nos números reais do cliente.
 */
export function generateReportNarrative(data: ClientExecutivePdfProps): ReportNarrative {
  const firstName = (data.clientName || 'Cliente').split(' ')[0];
  const fixedPct = data.monthlyIncome > 0 ? Math.round((data.fixedCosts / data.monthlyIncome) * 100) : 0;
  const completedActions = data.actionPlans.filter(a => a.status === 'completed').length;
  const pendingActions = data.actionPlans.filter(a => a.status !== 'completed').length;
  const target6Months = data.fixedCosts * 6;
  const missingReserve = Math.max(0, target6Months - (data.liquidReserve ?? 0));

  const achievements: string[] = [];
  const attentionPoints: string[] = [];
  const nextStepsTips: string[] = [];

  // ── 1. Conquistas & Evolução (Parabenizar o cliente) ──
  if (data.healthScore >= 80) {
    achievements.push(
      `Parabéns, ${firstName}! Seu Health Score atingiu ${data.healthScore}/100 (faixa Excelente), colocando sua gestão financeira em padrão de alta solidez.`
    );
  } else if (data.healthScore >= 60) {
    achievements.push(
      `Ótima evolução! Seu Health Score está em ${data.healthScore}/100, demonstrando boa consistência na organização do seu patrimônio.`
    );
  }

  if (data.emergencyFundMonths >= 6) {
    achievements.push(
      `Reserva de emergência blindada: sua liquidez cobre ${data.emergencyFundMonths} meses de custos fixos, protegendo sua família contra imprevistos.`
    );
  }

  if (data.totalDebt === 0) {
    achievements.push(
      'Zero dívidas mapeadas: você preserva 100% da sua capacidade de juros compostos trabalhando a seu favor.'
    );
  }

  if (fixedPct > 0 && fixedPct <= 55) {
    achievements.push(
      `Custos fixos bem controlados em ${fixedPct}% da renda mensal, liberando espaço saudável para aportes e qualidade de vida.`
    );
  }

  if (completedActions > 0) {
    achievements.push(
      `Disciplina na execução: ${completedActions} ${completedActions === 1 ? 'ação concluída' : 'ações concluídas'} no seu Plano de Ação Estratégico.`
    );
  }

  if (achievements.length === 0) {
    achievements.push(
      `Parabéns por dar o passo mais importante: estruturar seu diagnóstico patrimonial com clareza e acompanhamento profissional.`
    );
  }

  // ── 2. Pontos de Atenção ──
  if (data.emergencyFundMonths < 6 && data.fixedCosts > 0) {
    attentionPoints.push(
      `Reserva líquida em ${data.emergencyFundMonths} meses (meta mínima: 6 meses = ${fmtBRL(target6Months)}). Faltam aproximadamente ${fmtBRL(missingReserve)} em liquidez D+0.`
    );
  }

  if (data.totalDebt > 0) {
    attentionPoints.push(
      `Passivos em aberto de ${fmtBRL(data.totalDebt)}: vale revisar taxas e priorizar quitação/amortização das dívidas mais caras (Método Avalanche).`
    );
  }

  if (fixedPct > 65) {
    attentionPoints.push(
      `Custos fixos consomem ${fixedPct}% da renda mensal (ideal até 50%–55%). Pequenos ajustes em despesas recorrentes destravam mais capacidade de aporte.`
    );
  }

  if (data.profileSummary?.hasLifeInsurance === 'Não') {
    attentionPoints.push(
      'Proteção familiar: ainda não há seguro de vida ativo mapeado — importante avaliar uma apólice temporária sob medida para blindar renda e dependentes.'
    );
  }

  if (data.profileSummary?.hasHealthInsurance === 'Não') {
    attentionPoints.push(
      'Plano de saúde não informado: imprevistos médicos são uma das principais causas de descapitalização patrimonial.'
    );
  }

  if (attentionPoints.length === 0) {
    attentionPoints.push(
      'Nenhum ponto crítico identificado neste ciclo. O foco agora é manter a constância dos aportes mensais e revisar o rebalanceamento a cada trimestre.'
    );
  }

  // ── 3. Dicas de Próximos Passos (Próximos 30 dias) ──
  if (data.emergencyFundMonths < 6) {
    nextStepsTips.push(
      'Priorize direcionar os próximos aportes para Tesouro Selic ou CDB 100%+ CDI com liquidez diária até atingir 6 meses de custo fixo.'
    );
  } else {
    nextStepsTips.push(
      'Com a reserva blindada, direcione o novo aporte mensal para as classes abaixo da meta na Carteira AFIC (50% RF / 22% UCITS / 20% Ações / 5% FIIs / 3% Cripto).'
    );
  }

  if (data.totalDebt > 0) {
    nextStepsTips.push(
      'Sempre que houver sobra extra (13º, bônus ou restituição), simule amortização extraordinária reduzindo o prazo — reduz drasticamente os juros futuros.'
    );
  }

  if (data.monthlyIncome * 12 >= 60000) {
    nextStepsTips.push(
      `Eficiência tributária: avalie aportes em PGBL (até ${fmtBRL(data.monthlyIncome * 12 * 0.12)}/ano) caso faça a declaração completa do IRPF.`
    );
  }

  if (pendingActions > 0) {
    nextStepsTips.push(
      `Revise as ${pendingActions} ${pendingActions === 1 ? 'tarefa pendente' : 'tarefas pendentes'} no seu Plano de Ação e marque como concluídas assim que finalizar.`
    );
  }

  nextStepsTips.push(
    'Separe 15 minutos por semana para conferir seus lançamentos e o balde de Conforto & Lazer — constância vence intensidade.'
  );

  // Sugestão pronta de parecer personalizado para o consultor editar com 1 clique
  const refLabel = data.referenceMonth ? ` de ${data.referenceMonth}` : '';
  const suggestedConsultantNote =
    `Olá, ${firstName}! Segue o seu acompanhamento${refLabel} na AFIC Consultoria. ` +
    (data.healthScore >= 75
      ? `Parabéns pela consistência — seu Health Score de ${data.healthScore}/100 reflete disciplina real nas decisões financeiras. `
      : `Estamos avançando passo a passo na organização do seu patrimônio (Health Score atual: ${data.healthScore}/100). `) +
    (data.emergencyFundMonths < 6
      ? `Para os próximos 30 dias, nosso foco principal é fortalecer sua reserva líquida até 6 meses de custo fixo.`
      : `Com a liquidez protegida, nosso foco agora é acelerar os aportes na Carteira AFIC Balanceado Acumulação (50/50) e manter a execução do Plano de Ação.`);

  return {
    achievements,
    attentionPoints,
    nextStepsTips,
    suggestedConsultantNote,
  };
}
