import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ChevronLeft, ChevronRight, Send, User, Receipt, 
  Building2, ShieldCheck, Target, Loader2, CheckCircle, AlertTriangle, LogOut, Cloud 
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { MoneyInput } from '../../components/ui/MoneyInput';
import { calculateHealthScore, getScoreStatus } from '../../utils/scoreCalculator';
import { Logo } from '../../components/ui/Logo';
import { ThemeToggle } from '../../components/ui/ThemeToggle';

import '../../components/ui/ui.css';
import './ClientOnboarding.css';

const STEPS = [
  { id: 1, icon: User,        color: '#EAB308', title: 'Perfil & Família',         subtitle: 'Identificação pessoal, profissão e estilo de vida.' },
  { id: 2, icon: Receipt,     color: '#06B6D4', title: 'Renda & Orçamento',        subtitle: 'Fluxo de caixa mensal, custos e relacionamento bancário.' },
  { id: 3, icon: Building2,   color: '#8B5CF6', title: 'Arquitetura Patrimonial',  subtitle: 'Patrimônio total, ativos investidos e bens imobilizados.' },
  { id: 4, icon: ShieldCheck, color: '#10B981', title: 'Blindagem & Reserva',      subtitle: 'Liquidez para emergências, seguros e proteção.' },
  { id: 5, icon: Target,      color: '#F59E0B', title: 'Objetivos & Filosofia',    subtitle: 'Metas patrimoniais, viver de renda e perfil de risco.' },
];

export const ClientOnboarding: React.FC = () => {
  const { user, signOut, refreshUserData } = useAuth();
  const navigate = useNavigate();
  const [syncStatus, setSyncStatus] = useState<'local' | 'saving' | 'synced'>('local');
  const hasHydratedRemoteRef = useRef(false);
  const remoteAvailableRef = useRef(true);

  const DRAFT_KEY = user?.id ? `afic_onboarding_draft_${user.id}` : 'afic_onboarding_draft_guest';

  // Restaura a etapa do rascunho salvo
  const [step, setStep] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.step && parsed.step >= 1 && parsed.step <= 5) return parsed.step;
      }
    } catch {}
    return 1;
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const initialData = {
    // Passo 1: Perfil Pessoal & Família
    age: '',
    profession: '',
    maritalStatus: 'Solteiro(a)',
    dependentsInfo: '',
    hobbies: '',

    // Passo 2: Renda, Orçamento & Bancos
    monthlyIncome: '',
    monthlyCosts: '',
    monthlyContribution: '',
    usesCreditCard: 'Sim',
    creditCards: '',
    banks: '',
    debtsInfo: '',

    // Passo 3: Estrutura Patrimonial & Imobilizados
    totalEquity: '',
    investedEquity: '',
    immobilizedEquity: '',
    housingStatus: 'Casa própria quitada',
    carInfo: '',

    // Passo 4: Blindagem & Reserva de Emergência
    emergencyFundValue: '',
    emergencyFundLocation: 'Em conta/banco separado dos investimentos',
    emergencyFundProduct: 'Tesouro Selic / CDB Liquidez Diária (100%+ CDI)',
    hasLifeInsurance: 'Não',
    hasHealthInsurance: 'Sim',

    // Passo 5: Objetivos, Experiência & Perfil
    mainGoal: '',
    targetPassiveIncome: '',
    investmentExperience: '',
    improvementGoals: '',
    assetRestrictions: 'Nenhuma restrição',
    previousAdvisory: 'Nunca contratei assessoria',
    riskProfile: 'moderado' as 'conservador' | 'moderado' | 'arrojado'
  };

  // Restaura dados do rascunho com valores iniciais como fallback
  const [formData, setFormData] = useState<typeof initialData>(() => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.formData) return { ...initialData, ...parsed.formData };
      }
    } catch {}
    return initialData;
  });

  // 1. Hidrata rascunho da nuvem (Supabase) caso exista e seja mais recente que o local
  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;

    const loadRemoteDraft = async () => {
      try {
        const { data, error: fetchError } = await supabase
          .from('onboarding_drafts')
          .select('step, form_data, updated_at')
          .eq('user_id', user.id)
          .maybeSingle();

        if (cancelled) return;

        if (fetchError) {
          // Tabela ainda não criada ou sem permissão: mantém fallback local silencioso
          remoteAvailableRef.current = false;
          hasHydratedRemoteRef.current = true;
          return;
        }

        if (data) {
          let localSavedAt = 0;
          try {
            const localRaw = localStorage.getItem(DRAFT_KEY);
            if (localRaw) {
              const localParsed = JSON.parse(localRaw);
              localSavedAt = localParsed.lastSaved ? Date.parse(localParsed.lastSaved) : 0;
            }
          } catch {}

          const remoteSavedAt = data.updated_at ? Date.parse(data.updated_at) : 0;
          if (remoteSavedAt >= localSavedAt) {
            if (data.step && data.step >= 1 && data.step <= 5) {
              setStep(data.step);
            }
            if (data.form_data && typeof data.form_data === 'object') {
              setFormData(prev => ({ ...prev, ...data.form_data }));
            }
            setSyncStatus('synced');
          }
        }
      } catch {
        remoteAvailableRef.current = false;
      } finally {
        if (!cancelled) hasHydratedRemoteRef.current = true;
      }
    };

    loadRemoteDraft();
    return () => { cancelled = true; };
  }, [user?.id, DRAFT_KEY]);

  // 2. Salva automaticamente no localStorage (instantâneo) e sincroniza com Supabase (debounce 900ms)
  useEffect(() => {
    const nowIso = new Date().toISOString();
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({
        step,
        formData,
        lastSaved: nowIso
      }));
    } catch (e) {
      console.warn('Erro ao salvar rascunho local:', e);
    }

    if (!user?.id || !hasHydratedRemoteRef.current || !remoteAvailableRef.current) return;

    setSyncStatus('saving');
    const timer = window.setTimeout(async () => {
      try {
        const { error: upsertErr } = await supabase
          .from('onboarding_drafts')
          .upsert({
            user_id: user.id,
            step,
            form_data: formData,
            updated_at: new Date().toISOString()
          });

        if (upsertErr) {
          remoteAvailableRef.current = false;
          setSyncStatus('local');
        } else {
          setSyncStatus('synced');
        }
      } catch {
        setSyncStatus('local');
      }
    }, 900);

    return () => window.clearTimeout(timer);
  }, [step, formData, DRAFT_KEY, user?.id]);

  const handleChange = (field: keyof typeof formData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSaveAndExit = async () => {
    const nowIso = new Date().toISOString();
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({
        step,
        formData,
        lastSaved: nowIso
      }));
      if (user?.id && remoteAvailableRef.current) {
        await supabase.from('onboarding_drafts').upsert({
          user_id: user.id,
          step,
          form_data: formData,
          updated_at: nowIso
        });
      }
      await signOut();
      navigate('/login');
    } catch (err) {
      console.error('Erro ao salvar e sair:', err);
    }
  };

  const total = STEPS.length;
  const current = STEPS[step - 1];
  const StepIcon = current.icon;

  const parseCurrency = (val: string) => {
    if (!val) return 0;
    const clean = val.replace(/\./g, '').replace(',', '.');
    return parseFloat(clean) || 0;
  };

  const handleSubmit = async () => {
    if (!user) return;
    setLoading(true);
    setError(null);

    const income = parseCurrency(formData.monthlyIncome);
    const costs = parseCurrency(formData.monthlyCosts);
    const totalEq = parseCurrency(formData.totalEquity) || 
      (parseCurrency(formData.investedEquity) + parseCurrency(formData.immobilizedEquity));
    
    // Identificar valor de dívidas caso informado
    let parsedDebt = 0;
    const matches = formData.debtsInfo.match(/\d+([.,]\d+)?/g);
    if (matches && matches.length > 0) {
      parsedDebt = parseCurrency(matches[0]);
    }

    const calculatedScore = calculateHealthScore(income, costs, parsedDebt, totalEq);
    const calculatedStatus = getScoreStatus(calculatedScore);

    try {
      // 1. Salvar na tabela financial_profiles com as 27 respostas completas em raw_onboarding_data
      const { error: profileError } = await supabase.from('financial_profiles').upsert({
        user_id: user.id,
        monthly_income: income,
        fixed_costs: costs,
        total_debt: parsedDebt,
        total_equity: totalEq,
        health_score: calculatedScore,
        status: calculatedStatus,
        goal_long: formData.mainGoal,
        raw_onboarding_data: formData
      });

      if (profileError) throw profileError;

      // 2. Atualizar user para has_completed_onboarding = true
      const { error: userError } = await supabase
        .from('users')
        .update({ has_completed_onboarding: true })
        .eq('id', user.id);

      if (userError) throw userError;

      // 3. Status de Sucesso, limpa rascunho (local + nuvem) e redireciona via SPA
      try {
        localStorage.removeItem(DRAFT_KEY);
        if (remoteAvailableRef.current) {
          await supabase.from('onboarding_drafts').delete().eq('user_id', user.id);
        }
      } catch {}

      await refreshUserData();
      setSuccess(true);
      setTimeout(() => {
        navigate('/client', { replace: true });
      }, 1800);

    } catch (err: any) {
      console.error(err);
      setError(`Erro ao salvar diagnóstico: ${err.message || err.toString()}`);
    } finally {
      setLoading(false);
    }
  };

  const isStepValid = (currentStep: number) => {
    switch (currentStep) {
      case 1:
        return formData.age.trim() !== '' && formData.profession.trim() !== '';
      case 2:
        return formData.monthlyIncome !== '' && formData.monthlyCosts !== '';
      case 3:
        return formData.totalEquity !== '' || (formData.investedEquity !== '' && formData.immobilizedEquity !== '');
      case 4:
        return formData.emergencyFundValue !== '';
      case 5:
        return formData.mainGoal.trim() !== '' && formData.targetPassiveIncome !== '';
      default:
        return true;
    }
  };

  return (
    <>
      {(success || error) && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100dvh', position: 'fixed', top: 0, left: 0, width: '100vw', zIndex: 9999, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(12px)' }}>
          <div className="anim-fade-up" style={{ textAlign: 'center', background: 'var(--bg-card-solid)', padding: '3rem', borderRadius: 'var(--r-xl)', border: `1px solid ${error ? 'var(--danger)' : 'var(--brand-primary)'}`, boxShadow: '0 15px 50px rgba(0,0,0,0.6)', maxWidth: '520px', width: '90%' }}>
            {error ? (
              <AlertTriangle size={56} color="var(--danger)" style={{ margin: '0 auto 1.5rem auto' }} />
            ) : (
              <CheckCircle size={56} color="var(--brand-primary)" style={{ margin: '0 auto 1.5rem auto' }} />
            )}
            <h2 style={{ fontSize: '1.75rem', fontWeight: 900, color: 'var(--text-primary)', marginBottom: '0.75rem' }}>
              {error ? 'Ops, algo deu errado' : 'Diagnóstico Concluído com Sucesso!'}
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', lineHeight: 1.6, whiteSpace: 'pre-line' }}>
              {error ? error : 'Seu dossiê inicial foi processado e seu consultor especialista AFIC já tem acesso ao seu panorama completo.'}
            </p>
            
            {error ? (
              <button className="afic-btn afic-btn--primary" style={{ marginTop: '2rem', width: '100%' }} onClick={() => setError(null)}>
                Voltar e Tentar Novamente
              </button>
            ) : (
              <div style={{ marginTop: '2rem' }}>
                <Loader2 className="anim-spin" size={26} color="var(--brand-primary)" style={{ margin: '0 auto' }} />
              </div>
            )}
          </div>
        </div>
      )}

      <div className="onboard-wrapper">
        <header className="onboard-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <Logo size={26} textSuffix="Consultoria" />
            <span className="onboard-save-pill" aria-live="polite">
              {syncStatus === 'saving' ? (
                <>
                  <Loader2 size={14} className="anim-spin" color="var(--brand-primary)" />
                  Sincronizando...
                </>
              ) : syncStatus === 'synced' ? (
                <>
                  <Cloud size={14} color="var(--brand-primary)" />
                  Salvo na nuvem
                </>
              ) : (
                <>
                  <CheckCircle size={14} color="var(--brand-primary)" />
                  Salvo automaticamente
                </>
              )}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <ThemeToggle />
            <button 
              type="button" 
              className="onboard-exit-btn" 
              onClick={handleSaveAndExit}
              title="Seu progresso está salvo. Você poderá continuar quando voltar."
            >
              <LogOut size={14} />
              <span>Salvar e Sair</span>
            </button>
          </div>
        </header>

        <div className="onboard container" style={{ filter: (success || error) ? 'blur(4px)' : 'none', pointerEvents: (success || error) ? 'none' : 'auto' }}>
        
        {/* Step Track Desktop */}
        <div className="onboard__track">
          {STEPS.map((s, i) => {
            const Icon = s.icon;
            const done = s.id < step;
            const active = s.id === step;
            const canClick = s.id <= step;
            
            return (
              <React.Fragment key={s.id}>
                <button
                  className={`onboard__step-btn ${done ? 'done' : ''} ${active ? 'active' : ''} ${!canClick ? 'disabled' : ''}`}
                  style={{ '--step-color': s.color, opacity: canClick ? 1 : 0.5, cursor: canClick ? 'pointer' : 'not-allowed' } as React.CSSProperties}
                  onClick={() => {
                    if (canClick) setStep(s.id);
                  }}
                  disabled={!canClick}
                  title={s.title}
                >
                  <span className="onboard__step-num">
                    {done ? '✓' : <Icon size={16} />}
                  </span>
                  <span className="onboard__step-label">{s.title}</span>
                </button>
                {i < STEPS.length - 1 && (
                  <div className="onboard__connector">
                    <div className="onboard__connector-fill" style={{ width: done ? '100%' : '0%', background: s.color }} />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Mobile Progress */}
        <div className="onboard__mobile-progress">
          <div className="onboard__mobile-bar">
            <div className="onboard__mobile-fill" style={{ width: `${((step) / total) * 100}%` }} />
          </div>
          <span>Etapa {step} de {total}: {current.title}</span>
        </div>

        <div className="onboard__card anim-fade-up">
          <div className="onboard__card-header">
            <div className="onboard__icon-wrap" style={{ background: `${current.color}15`, border: `1px solid ${current.color}35` }}>
              <StepIcon size={28} color={current.color} />
            </div>
            <div>
              <h2 className="onboard__card-title">{current.title}</h2>
              <p className="onboard__card-sub">{current.subtitle}</p>
            </div>
          </div>

          <hr className="afic-divider" />

          <div className="onboard__form-body">
            
            {/* ── PASSO 1: PERFIL PESSOAL & FAMÍLIA ── */}
            {step === 1 && (
              <div className="onboard__grid">
                <Field label="Qual é a sua idade? *" hint="Ex: 34">
                  <input
                    type="number"
                    placeholder="Sua idade em anos"
                    value={formData.age}
                    onChange={e => handleChange('age', e.target.value)}
                    className="money-input-field"
                    style={{ paddingLeft: '1rem' }}
                  />
                </Field>

                <Field label="Qual é a sua profissão? *" hint="Ex: Médico, Engenheiro, Empresário, CLT">
                  <input
                    type="text"
                    placeholder="Sua ocupação principal"
                    value={formData.profession}
                    onChange={e => handleChange('profession', e.target.value)}
                    className="money-input-field"
                    style={{ paddingLeft: '1rem' }}
                  />
                </Field>

                <Field label="Qual é o seu estado civil?">
                  <select 
                    value={formData.maritalStatus} 
                    onChange={e => handleChange('maritalStatus', e.target.value)}
                    className="money-input-field"
                    style={{ paddingLeft: '1rem' }}
                  >
                    <option value="Solteiro(a)">Solteiro(a)</option>
                    <option value="Casado(a) / União Estável">Casado(a) / União Estável</option>
                    <option value="Divorciado(a)">Divorciado(a)</option>
                    <option value="Viúvo(a)">Viúvo(a)</option>
                  </select>
                </Field>

                <Field label="Possui filhos ou outros dependentes financeiros? Se sim, qual é a idade deles?" hint="Ex: Sim, 2 filhos (5 e 9 anos) ou Não possuo">
                  <input
                    type="text"
                    placeholder="Descreva dependentes e idades"
                    value={formData.dependentsInfo}
                    onChange={e => handleChange('dependentsInfo', e.target.value)}
                    className="money-input-field"
                    style={{ paddingLeft: '1rem' }}
                  />
                </Field>

                <div style={{ gridColumn: 'span 2' }}>
                  <Field label="Quais são os seus hobbies?" hint="Ex: Tênis, viagens internacionais, vinhos, leitura. Ajuda a calibrar seu balde de lazer.">
                    <input
                      type="text"
                      placeholder="Seus principais interesses e atividades de lazer"
                      value={formData.hobbies}
                      onChange={e => handleChange('hobbies', e.target.value)}
                      className="money-input-field"
                      style={{ paddingLeft: '1rem' }}
                    />
                  </Field>
                </div>
              </div>
            )}

            {/* ── PASSO 2: RENDA, ORÇAMENTO & BANCOS ── */}
            {step === 2 && (
              <div className="onboard__grid">
                <Field label="Qual é a sua renda mensal atual? *" hint="Renda líquida média recebida por mês">
                  <MoneyInput value={formData.monthlyIncome} onChange={v => handleChange('monthlyIncome', v)} />
                </Field>

                <Field label="Quais são os seus custos mensais totais? *" hint="Soma de moradia, contas, alimentação e despesas correntes">
                  <MoneyInput value={formData.monthlyCosts} onChange={v => handleChange('monthlyCosts', v)} />
                </Field>

                <Field label="Qual é a sua capacidade de aporte mensal?" hint="Quanto sobra ou quanto você consegue poupar todo mês">
                  <MoneyInput value={formData.monthlyContribution} onChange={v => handleChange('monthlyContribution', v)} />
                </Field>

                <Field label="Utiliza cartão de crédito?">
                  <select 
                    value={formData.usesCreditCard} 
                    onChange={e => handleChange('usesCreditCard', e.target.value)}
                    className="money-input-field"
                    style={{ paddingLeft: '1rem' }}
                  >
                    <option value="Sim">Sim, utilizo regularmente</option>
                    <option value="Não">Não utilizo cartão de crédito</option>
                  </select>
                </Field>

                {formData.usesCreditCard === 'Sim' && (
                  <Field label="Caso utilize cartão de crédito, quais cartões possui?" hint="Ex: XP Visa Infinite, BTG Black, Nubank Ultravioleta">
                    <input
                      type="text"
                      placeholder="Bandeira e nível dos seus cartões"
                      value={formData.creditCards}
                      onChange={e => handleChange('creditCards', e.target.value)}
                      className="money-input-field"
                      style={{ paddingLeft: '1rem' }}
                    />
                  </Field>
                )}

                <Field label="Possui conta em quais bancos ou instituições financeiras?" hint="Ex: Itaú Personnalité, BTG Pactual, Inter, NuBank, XP">
                  <input
                    type="text"
                    placeholder="Principais bancos onde você opera"
                    value={formData.banks}
                    onChange={e => handleChange('banks', e.target.value)}
                    className="money-input-field"
                    style={{ paddingLeft: '1rem' }}
                  />
                </Field>

                <div style={{ gridColumn: 'span 2' }}>
                  <Field label="Possui alguma dívida atualmente?" hint="Ex: Financiamento imobiliário (saldo R$ 180.000), consignado ou Nenhuma dívida">
                    <input
                      type="text"
                      placeholder="Descreva saldos devedores ou digite 'Nenhuma'"
                      value={formData.debtsInfo}
                      onChange={e => handleChange('debtsInfo', e.target.value)}
                      className="money-input-field"
                      style={{ paddingLeft: '1rem' }}
                    />
                  </Field>
                </div>
              </div>
            )}

            {/* ── PASSO 3: ESTRUTURA PATRIMONIAL & IMOBILIZADOS ── */}
            {step === 3 && (
              <div className="onboard__grid">
                <Field label="Qual é o seu patrimônio total? *" hint="Soma de todos os seus bens (investimentos + imóveis + veículos)">
                  <MoneyInput value={formData.totalEquity} onChange={v => handleChange('totalEquity', v)} />
                </Field>

                <Field label="Qual é o seu patrimônio total investido?" hint="Aplicações financeiras (Renda Fixa, Ações, FIIs, Fundos, Dólar)">
                  <MoneyInput value={formData.investedEquity} onChange={v => handleChange('investedEquity', v)} />
                </Field>

                <Field label="Qual é o valor total do seu patrimônio imobilizado?" hint="Carro, casa, terreno, etc... tudo que não tem liquidez imediata">
                  <MoneyInput value={formData.immobilizedEquity} onChange={v => handleChange('immobilizedEquity', v)} />
                </Field>

                <Field label="Possui casa própria?">
                  <select 
                    value={formData.housingStatus} 
                    onChange={e => handleChange('housingStatus', e.target.value)}
                    className="money-input-field"
                    style={{ paddingLeft: '1rem' }}
                  >
                    <option value="Casa própria quitada">Casa própria quitada</option>
                    <option value="Moro de aluguel">Moro de aluguel</option>
                    <option value="Imóvel financiado">Imóvel financiado</option>
                    <option value="Moro com os pais / familiares">Moro com os pais / familiares</option>
                  </select>
                </Field>

                <div style={{ gridColumn: 'span 2' }}>
                  <Field label="Possui carro próprio? Se sim, qual é o valor de mercado dele?" hint="Ex: Sim, Honda Civic 2021 (R$ 130.000) ou Não possuo veículo">
                    <input
                      type="text"
                      placeholder="Modelo, ano e valor estimado do veículo"
                      value={formData.carInfo}
                      onChange={e => handleChange('carInfo', e.target.value)}
                      className="money-input-field"
                      style={{ paddingLeft: '1rem' }}
                    />
                  </Field>
                </div>
              </div>
            )}

            {/* ── PASSO 4: BLINDAGEM & RESERVA DE EMERGÊNCIA ── */}
            {step === 4 && (
              <div className="onboard__grid">
                <Field label="Qual é o valor da sua reserva de emergência? *" hint="Capital reservado estritamente para imprevistos">
                  <MoneyInput value={formData.emergencyFundValue} onChange={v => handleChange('emergencyFundValue', v)} />
                </Field>

                <Field label="Sua reserva está alocada junto ou separada?">
                  <select 
                    value={formData.emergencyFundLocation} 
                    onChange={e => handleChange('emergencyFundLocation', e.target.value)}
                    className="money-input-field"
                    style={{ paddingLeft: '1rem' }}
                  >
                    <option value="Em conta/banco separado dos investimentos">Em conta/banco separado dos investimentos</option>
                    <option value="Alocada junto aos demais investimentos">Alocada junto aos demais investimentos</option>
                  </select>
                </Field>

                <Field label="Qual produto você utiliza para a reserva de emergência?" hint="Ex: Tesouro Selic, CDB 100%+ CDI, Conta Nubank/Inter">
                  <input
                    type="text"
                    placeholder="Produto onde a reserva está aplicada"
                    value={formData.emergencyFundProduct}
                    onChange={e => handleChange('emergencyFundProduct', e.target.value)}
                    className="money-input-field"
                    style={{ paddingLeft: '1rem' }}
                  />
                </Field>

                <Field label="Possui seguro de vida?">
                  <select 
                    value={formData.hasLifeInsurance} 
                    onChange={e => handleChange('hasLifeInsurance', e.target.value)}
                    className="money-input-field"
                    style={{ paddingLeft: '1rem' }}
                  >
                    <option value="Sim">Sim, possuo apólice ativa</option>
                    <option value="Não">Não possuo seguro de vida</option>
                  </select>
                </Field>

                <Field label="Possui plano de saúde?">
                  <select 
                    value={formData.hasHealthInsurance} 
                    onChange={e => handleChange('hasHealthInsurance', e.target.value)}
                    className="money-input-field"
                    style={{ paddingLeft: '1rem' }}
                  >
                    <option value="Sim">Sim (individual ou corporativo)</option>
                    <option value="Não">Não possuo plano de saúde</option>
                  </select>
                </Field>
              </div>
            )}

            {/* ── PASSO 5: OBJETIVOS & FILOSOFIA DE INVESTIMENTO ── */}
            {step === 5 && (
              <div className="onboard__grid">
                <div style={{ gridColumn: 'span 2' }}>
                  <Field label="Qual é o seu principal objetivo com o acúmulo de patrimônio? *" hint="Ex: Independência financeira, viver de renda passiva, comprar imóvel próprio, segurança da família">
                    <input
                      type="text"
                      placeholder="Descreva seu maior propósito financeiro"
                      value={formData.mainGoal}
                      onChange={e => handleChange('mainGoal', e.target.value)}
                      className="money-input-field"
                      style={{ paddingLeft: '1rem' }}
                    />
                  </Field>
                </div>

                <Field label="Renda mensal necessária para viver de investimentos? *" hint="Valor que traria total liberdade financeira hoje">
                  <MoneyInput value={formData.targetPassiveIncome} onChange={v => handleChange('targetPassiveIncome', v)} />
                </Field>

                <Field label="Você se considera um investidor:">
                  <select 
                    value={formData.riskProfile} 
                    onChange={e => handleChange('riskProfile', e.target.value as any)}
                    className="money-input-field"
                    style={{ paddingLeft: '1rem' }}
                  >
                    <option value="conservador">Conservador (Foco em proteção e previsibilidade)</option>
                    <option value="moderado">Moderado (Equilíbrio entre dividendos e valorização)</option>
                    <option value="arrojado">Arrojado (Foco em multiplicação e longo prazo)</option>
                  </select>
                </Field>

                <Field label="Com quais investimentos você já possui experiência?" hint="Ex: Poupança, Renda Fixa/CDB, FIIs, Ações, Cripto, Dólar">
                  <input
                    type="text"
                    placeholder="Classes de ativos que já investiu"
                    value={formData.investmentExperience}
                    onChange={e => handleChange('investmentExperience', e.target.value)}
                    className="money-input-field"
                    style={{ paddingLeft: '1rem' }}
                  />
                </Field>

                <Field label="O que você deseja melhorar nas suas alocações?" hint="Ex: Quero mais dividendos mensais, reduzir taxa de corretagem, internacionalizar">
                  <input
                    type="text"
                    placeholder="Seus maiores gargalos nos investimentos atuais"
                    value={formData.improvementGoals}
                    onChange={e => handleChange('improvementGoals', e.target.value)}
                    className="money-input-field"
                    style={{ paddingLeft: '1rem' }}
                  />
                </Field>

                <Field label="Possui alguma restrição em relação a ativos ou setores?" hint="Ex: Não invisto em estatais, não gosto de criptoativos, etc.">
                  <input
                    type="text"
                    placeholder="Alguma restrição ou 'Nenhuma'"
                    value={formData.assetRestrictions}
                    onChange={e => handleChange('assetRestrictions', e.target.value)}
                    className="money-input-field"
                    style={{ paddingLeft: '1rem' }}
                  />
                </Field>

                <Field label="Já contratou alguma assessoria ou consultoria anteriormente?" hint="Ex: Nunca contratei, ou já tive assessor de corretora / banco">
                  <input
                    type="text"
                    placeholder="Histórico com profissionais do mercado"
                    value={formData.previousAdvisory}
                    onChange={e => handleChange('previousAdvisory', e.target.value)}
                    className="money-input-field"
                    style={{ paddingLeft: '1rem' }}
                  />
                </Field>
              </div>
            )}

          </div>

          <div className="onboard__footer">
            <button className="afic-btn afic-btn--ghost" onClick={() => setStep(s => Math.max(1, s - 1))} disabled={step === 1 || loading}>
              <ChevronLeft size={18} /> Voltar
            </button>

            <span className="onboard__pager">{step} / {total}</span>

            {step < total ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.25rem' }}>
                <button 
                  className="afic-btn afic-btn--primary" 
                  onClick={() => setStep(s => Math.min(total, s + 1))}
                  disabled={!isStepValid(step)}
                  style={{ opacity: !isStepValid(step) ? 0.5 : 1, cursor: !isStepValid(step) ? 'not-allowed' : 'pointer' }}
                >
                  Avançar <ChevronRight size={18} />
                </button>
                {!isStepValid(step) && <span style={{ fontSize: '0.75rem', color: 'var(--danger)' }}>Preencha os campos obrigatórios (*)</span>}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.25rem' }}>
                <button 
                  className="afic-btn afic-btn--primary" 
                  onClick={handleSubmit} 
                  disabled={loading || !isStepValid(step)}
                  style={{ opacity: (!isStepValid(step) || loading) ? 0.5 : 1, cursor: (!isStepValid(step) || loading) ? 'not-allowed' : 'pointer' }}
                >
                  {loading ? <Loader2 className="anim-spin" size={16} /> : <><Send size={16} /> Finalizar Diagnóstico</>}
                </button>
                {!isStepValid(step) && <span style={{ fontSize: '0.75rem', color: 'var(--danger)' }}>Preencha os campos obrigatórios (*)</span>}
              </div>
            )}
          </div>
        </div>
      </div>
      </div>
    </>
  );
};

const Field: React.FC<{ label: string; hint?: string; children: React.ReactNode }> = ({ label, hint, children }) => (
  <div className="onboard__field">
    <label className="afic-label" style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{label}</label>
    {children}
    {hint && <span className="onboard__hint" style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem', display: 'block' }}>{hint}</span>}
  </div>
);
