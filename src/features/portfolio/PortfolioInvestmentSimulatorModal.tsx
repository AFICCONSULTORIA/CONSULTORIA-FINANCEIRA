import React, { useState, useEffect, useMemo } from 'react';
import { 
  X, Calculator, Minus, Plus, Sparkles, RefreshCw, CheckCircle2, TrendingUp
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { fetchMultipleQuotes } from '../../lib/brapi';
import { RECOMMENDED_PROFILES, type RecommendedAsset } from './RecommendedPortfolio';
import { Button } from '../../components/ui/Button';
import toast from 'react-hot-toast';

interface PortfolioInvestmentSimulatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialProfileId?: 'conservador' | 'moderado' | 'arrojado';
  targetUserId?: string;
  livePrices?: Record<string, number>;
  onSuccess?: () => void;
}

interface SimulatedItem {
  asset: RecommendedAsset;
  selected: boolean;
  targetBudget: number;
  calculatedQuantity: number;
  allocatedAmount: number;
  unitPrice: number;
  currentHolding: number;
  currentWeightPct: number;
  rebalancePriority: 'high' | 'aligned' | 'overweight';
}

export const PortfolioInvestmentSimulatorModal: React.FC<PortfolioInvestmentSimulatorModalProps> = ({
  isOpen,
  onClose,
  initialProfileId = 'moderado',
  targetUserId,
  livePrices = {},
  onSuccess
}) => {
  const [selectedProfileId, setSelectedProfileId] = useState<'conservador' | 'moderado' | 'arrojado'>(initialProfileId);
  const [amountInput, setAmountInput] = useState<string>('5000');
  const [customQuantities, setCustomQuantities] = useState<Record<string, number>>({});
  const [selectedMap, setSelectedMap] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState<boolean>(false);
  const [internalLivePrices, setInternalLivePrices] = useState<Record<string, number>>({});
  const [existingAssetsList, setExistingAssetsList] = useState<any[]>([]);

  // Sync profile when opened
  useEffect(() => {
    if (isOpen) {
      setSelectedProfileId(initialProfileId);
    }
  }, [isOpen, initialProfileId]);

  // Load existing client assets for intelligent rebalancing calculation
  useEffect(() => {
    if (!isOpen) return;

    const fetchExisting = async () => {
      try {
        const { data: userData } = await supabase.auth.getUser();
        const uid = targetUserId || userData?.user?.id;
        if (!uid) return;

        const { data, error } = await supabase
          .from('client_assets')
          .select('*')
          .eq('user_id', uid);

        if (!error && data) {
          setExistingAssetsList(data);
        }
      } catch (err) {
        console.error('Error fetching existing assets:', err);
      }
    };
    fetchExisting();
  }, [isOpen, targetUserId]);

  const activeProfile = useMemo(() => {
    return RECOMMENDED_PROFILES.find(p => p.id === selectedProfileId) || RECOMMENDED_PROFILES[0];
  }, [selectedProfileId]);

  const numericAmount = useMemo(() => {
    const clean = amountInput.replace(/[^\d.,]/g, '').replace(',', '.');
    const val = parseFloat(clean);
    return isNaN(val) || val < 0 ? 0 : val;
  }, [amountInput]);

  // Initialize selected map when active profile changes
  useEffect(() => {
    const newSelected: Record<string, boolean> = {};
    activeProfile.assets.forEach(a => {
      newSelected[a.id] = true;
    });
    setSelectedMap(newSelected);
    setCustomQuantities({});
  }, [activeProfile]);

  // Fetch prices internally
  useEffect(() => {
    if (!isOpen) return;
    
    const fetchPrices = async () => {
      const tickersToFetch = activeProfile.assets
        .filter(a => a.category !== 'Renda Fixa' && a.category !== 'Cripto')
        .map(a => a.ticker);

      if (tickersToFetch.length > 0) {
        try {
          const quotes = await fetchMultipleQuotes(tickersToFetch);
          const priceMap: Record<string, number> = {};
          quotes.forEach(q => {
            priceMap[q.symbol.toUpperCase()] = q.regularMarketPrice;
          });
          setInternalLivePrices(priceMap);
        } catch (err) {
          console.error('Failed to fetch live prices in simulator', err);
        }
      }
    };
    fetchPrices();
  }, [activeProfile, isOpen]);

  // Calculate intelligent rebalancing allocations per asset
  const simulatedItems: SimulatedItem[] = useMemo(() => {
    // 1. Map existing holdings and calculate current portfolio value
    const existingMap = new Map<string, number>();
    let totalExistingValue = 0;

    existingAssetsList.forEach(a => {
      const val = Number(a.total_value) || (Number(a.quantity) * Number(a.current_price || a.average_price));
      existingMap.set(a.ticker.trim().toUpperCase(), val);
      totalExistingValue += val;
    });

    const projectedTotal = totalExistingValue + numericAmount;

    // 2. Calculate deficit towards ideal targetWeight
    let totalDeficits = 0;
    const deficitsMap = new Map<string, number>();

    activeProfile.assets.forEach(asset => {
      const upperTicker = asset.ticker.trim().toUpperCase();
      const currentHolding = existingMap.get(upperTicker) || 0;
      const idealHolding = (projectedTotal * asset.targetWeight) / 100;
      const deficit = Math.max(0, idealHolding - currentHolding);
      deficitsMap.set(asset.id, deficit);
      totalDeficits += deficit;
    });

    const isRebalanceModeActive = totalExistingValue > 0 && totalDeficits > 0;

    return activeProfile.assets.map(asset => {
      const isSelected = selectedMap[asset.id] !== false;
      const upperTicker = asset.ticker.trim().toUpperCase();
      const currentHolding = existingMap.get(upperTicker) || 0;
      const currentWeightPct = totalExistingValue > 0 ? (currentHolding / totalExistingValue) * 100 : 0;

      // Intelligent allocation vs. proportional allocation
      let targetBudget = 0;
      if (isRebalanceModeActive) {
        const deficit = deficitsMap.get(asset.id) || 0;
        targetBudget = totalDeficits > 0 ? (deficit / totalDeficits) * numericAmount : 0;
      } else {
        targetBudget = (numericAmount * asset.targetWeight) / 100;
      }
      
      const realTimePrice = livePrices[upperTicker] || internalLivePrices[upperTicker] || asset.currentPrice;
      const unitPrice = realTimePrice > 0 ? realTimePrice : 100;

      let calculatedQuantity = 0;
      let allocatedAmount = 0;

      if (asset.category === 'Renda Fixa') {
        calculatedQuantity = customQuantities[asset.id] !== undefined ? customQuantities[asset.id] : 1;
        allocatedAmount = isSelected ? (customQuantities[asset.id] !== undefined ? customQuantities[asset.id] : targetBudget) : 0;
      } else {
        if (customQuantities[asset.id] !== undefined) {
          calculatedQuantity = customQuantities[asset.id];
        } else {
          calculatedQuantity = unitPrice > 0 ? Math.floor(targetBudget / unitPrice) : 0;
        }
        allocatedAmount = isSelected ? calculatedQuantity * unitPrice : 0;
      }

      let rebalancePriority: 'high' | 'aligned' | 'overweight' = 'aligned';
      if (currentWeightPct < asset.targetWeight - 1) {
        rebalancePriority = 'high';
      } else if (currentWeightPct > asset.targetWeight + 2) {
        rebalancePriority = 'overweight';
      }

      return {
        asset,
        selected: isSelected,
        targetBudget,
        calculatedQuantity,
        allocatedAmount,
        unitPrice,
        currentHolding,
        currentWeightPct,
        rebalancePriority
      };
    });
  }, [activeProfile, numericAmount, selectedMap, customQuantities, livePrices, internalLivePrices, existingAssetsList]);

  const totalAllocated = useMemo(() => {
    return simulatedItems.reduce((sum, item) => sum + (item.selected ? item.allocatedAmount : 0), 0);
  }, [simulatedItems]);

  const cashLeftover = useMemo(() => {
    return Math.max(0, numericAmount - totalAllocated);
  }, [numericAmount, totalAllocated]);

  const toggleSelect = (assetId: string) => {
    setSelectedMap(prev => ({
      ...prev,
      [assetId]: !prev[assetId]
    }));
  };

  const handleAdjustQuantity = (assetId: string, delta: number, currentQty: number) => {
    const nextQty = Math.max(0, currentQty + delta);
    setCustomQuantities(prev => ({
      ...prev,
      [assetId]: nextQty
    }));
  };

  const handleSelectAll = (select: boolean) => {
    const newSelected: Record<string, boolean> = {};
    activeProfile.assets.forEach(a => {
      newSelected[a.id] = select;
    });
    setSelectedMap(newSelected);
  };

  // Confirm and insert/update in database
  const handleConfirmAndSave = async () => {
    if (totalAllocated <= 0) {
      toast.error('Nenhum valor ou ativo foi alocado para compra.');
      return;
    }

    setSaving(true);
    const toastId = toast.loading('Consolidando e salvando na sua carteira...');

    try {
      const { data: userData } = await supabase.auth.getUser();
      const userId = targetUserId || userData?.user?.id;

      if (!userId) {
        toast.error('Usuário não autenticado.', { id: toastId });
        setSaving(false);
        return;
      }

      // Fetch existing client assets for consolidation
      const { data: existingAssets, error: fetchErr } = await supabase
        .from('client_assets')
        .select('*')
        .eq('user_id', userId);

      if (fetchErr) {
        console.error('Erro ao buscar ativos existentes:', fetchErr);
      }

      const existingMap = new Map<string, any>();
      (existingAssets || []).forEach(ea => {
        existingMap.set(ea.ticker.trim().toUpperCase(), ea);
      });

      const itemsToBuy = simulatedItems.filter(item => item.selected && item.allocatedAmount > 0);

      let insertedCount = 0;
      let updatedCount = 0;

      for (const item of itemsToBuy) {
        const upperTicker = item.asset.ticker.trim().toUpperCase();
        const existing = existingMap.get(upperTicker);

        if (item.asset.category === 'Renda Fixa') {
          if (existing) {
            const newTotalVal = (existing.total_value || 0) + item.allocatedAmount;
            const newQty = (existing.quantity || 1) + 1;
            await supabase
              .from('client_assets')
              .update({
                total_value: newTotalVal,
                quantity: newQty,
                updated_at: new Date().toISOString()
              })
              .eq('id', existing.id);
            updatedCount++;
          } else {
            await supabase.from('client_assets').insert([{
              user_id: userId,
              ticker: upperTicker,
              name: item.asset.name,
              category: item.asset.category,
              quantity: 1,
              average_price: item.allocatedAmount,
              current_price: item.allocatedAmount,
              total_value: item.allocatedAmount,
              institution: 'Carteira Recomendada AFIC',
              notes: `Alocação recomendada (${activeProfile.name})`,
              updated_at: new Date().toISOString()
            }]);
            insertedCount++;
          }
        } else {
          const buyQty = item.calculatedQuantity;
          const buyPrice = item.unitPrice;

          if (existing) {
            const currentQty = existing.quantity || 0;
            const currentAvgPrice = existing.average_price || buyPrice;
            const totalQty = currentQty + buyQty;
            const weightedAvgPrice = totalQty > 0 
              ? ((currentQty * currentAvgPrice) + (buyQty * buyPrice)) / totalQty 
              : buyPrice;
            const currentP = livePrices[upperTicker] || internalLivePrices[upperTicker] || item.asset.currentPrice || weightedAvgPrice;
            const newTotalVal = totalQty * currentP;

            await supabase
              .from('client_assets')
              .update({
                quantity: totalQty,
                average_price: parseFloat(weightedAvgPrice.toFixed(2)),
                current_price: currentP,
                total_value: parseFloat(newTotalVal.toFixed(2)),
                updated_at: new Date().toISOString()
              })
              .eq('id', existing.id);
            updatedCount++;
          } else {
            const totalVal = buyQty * buyPrice;
            await supabase.from('client_assets').insert([{
              user_id: userId,
              ticker: upperTicker,
              name: item.asset.name,
              category: item.asset.category,
              quantity: buyQty,
              average_price: parseFloat(buyPrice.toFixed(2)),
              current_price: parseFloat((livePrices[upperTicker] || internalLivePrices[upperTicker] || item.asset.currentPrice).toFixed(2)),
              total_value: parseFloat(totalVal.toFixed(2)),
              institution: 'Carteira Recomendada AFIC',
              notes: `Alocação recomendada (${activeProfile.name})`,
              updated_at: new Date().toISOString()
            }]);
            insertedCount++;
          }
        }
      }

      toast.success(
        `Sucesso! ${insertedCount} novos ativos adicionados e ${updatedCount} posições consolidadas.`, 
        { id: toastId, duration: 4000 }
      );

      if (onSuccess) {
        onSuccess();
      }
      onClose();
    } catch (err: any) {
      console.error(err);
      toast.error('Erro ao salvar na carteira: ' + (err.message || 'Erro inesperado'), { id: toastId });
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="pf-sim-overlay"
      style={{ 
        zIndex: 999999,
        position: 'fixed',
        top: 0, left: 0, right: 0, bottom: 0,
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        padding: '1rem',
        background: 'rgba(0, 0, 0, 0.85)',
        backdropFilter: 'blur(10px)',
        overflowY: 'auto'
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="simulator-modal-title"
    >
      <div className="pf-sim-dialog"
        style={{ 
          maxWidth: '1100px', 
          width: '100%', 
          maxHeight: 'calc(100vh - 2rem)', 
          display: 'flex', 
          flexDirection: 'column', 
          borderRadius: 'var(--r-xl)',
          background: 'var(--bg-card-solid)',
          border: '1px solid var(--border-color)',
          boxShadow: '0 25px 60px rgba(0,0,0,0.85)',
          overflow: 'hidden',
          margin: 'auto 0'
        }}
      >
        {/* Modal Header */}
        <div style={{ 
          flex: '0 0 auto',
          padding: '1.25rem 1.5rem', 
          borderBottom: '1px solid var(--border-color)', 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          background: 'var(--grad-surface)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ 
              width: '42px', 
              height: '42px', 
              borderRadius: 'var(--r-md)', 
              background: 'var(--grad-brand)', 
              color: '#0A0A0C', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              boxShadow: '0 4px 14px var(--brand-glow-sm)'
            }}>
              <Calculator size={22} />
            </div>
            <div>
              <h2 id="simulator-modal-title" style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                Simulador de Aporte & Rebalanceamento Inteligente
                <span className="afic-badge afic-badge--brand" style={{ fontSize: '0.7rem' }}>
                  AFIC WEALTH
                </span>
              </h2>
              <p style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0' }}>
                Algoritmo automático: direciona o novo aporte para os ativos que estão abaixo da meta ideal, sem precisar vender nada.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <button 
              onClick={onClose} 
              style={{ 
                background: 'var(--bg-input)', 
                border: '1px solid var(--border-color)', 
                color: 'var(--text-muted)', 
                cursor: 'pointer', 
                padding: '0.5rem',
                borderRadius: 'var(--r-sm)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
              aria-label="Fechar simulador"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div style={{ padding: '1.5rem', overflowY: 'auto', flex: '1 1 auto', minHeight: 0, display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          
          {/* Top Controls: Profile Selection & Amount Input */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
            
            {/* Strategy Profile Picker */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                1. Estratégia Recomendada
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '0.5rem' }}>
                {RECOMMENDED_PROFILES.map(p => {
                  const isSelected = p.id === selectedProfileId;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedProfileId(p.id)}
                      style={{
                        padding: '0.65rem 0.5rem',
                        borderRadius: 'var(--r-md)',
                        border: isSelected ? '2px solid var(--brand-primary)' : '1px solid var(--border-color)',
                        background: isSelected ? 'rgba(234, 179, 8, 0.12)' : 'var(--bg-input)',
                        color: isSelected ? 'var(--brand-primary)' : 'var(--text-primary)',
                        fontWeight: 700,
                        fontSize: '0.8rem',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '0.2rem',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <span>{p.name.replace('Carteira ', '')}</span>
                      <span style={{ fontSize: '0.68rem', opacity: 0.8, fontWeight: 500 }}>
                        {p.id === 'conservador' ? 'Preservação' : p.id === 'moderado' ? 'Equilíbrio' : 'Crescimento'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Investment Amount Input */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                2. Valor do Aporte Mensal (R$)
              </label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <span style={{ position: 'absolute', left: '12px', fontWeight: 800, color: 'var(--brand-primary)', fontSize: '1.1rem' }}>
                  R$
                </span>
                <input
                  type="text"
                  value={amountInput}
                  onChange={e => setAmountInput(e.target.value)}
                  placeholder="Ex: 5000"
                  className="money-input-field"
                  style={{
                    paddingLeft: '2.5rem',
                    fontSize: '1.15rem',
                    fontWeight: 800
                  }}
                />
              </div>
              <div style={{ display: 'flex', gap: '0.35rem', marginTop: '0.2rem' }}>
                {['1000', '3000', '5000', '10000', '25000', '50000'].map(shortcut => (
                  <button
                    key={shortcut}
                    type="button"
                    onClick={() => setAmountInput(shortcut)}
                    style={{
                      flex: 1,
                      padding: '0.3rem',
                      borderRadius: 'var(--r-sm)',
                      border: '1px solid var(--border-color)',
                      background: 'var(--bg-input)',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      color: 'var(--text-secondary)',
                      cursor: 'pointer'
                    }}
                  >
                    +{parseInt(shortcut) >= 1000 ? `${parseInt(shortcut)/1000}k` : shortcut}
                  </button>
                ))}
              </div>
            </div>

          </div>

          {/* Allocation Breakdown Table */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.875rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                Recomendação de Compra ({simulatedItems.filter(s => s.selected).length} de {simulatedItems.length} ativos selecionados)
              </span>
              <div style={{ display: 'flex', gap: '0.5rem', fontSize: '0.75rem' }}>
                <button 
                  type="button" 
                  onClick={() => handleSelectAll(true)}
                  style={{ background: 'none', border: 'none', color: 'var(--brand-primary)', cursor: 'pointer', fontWeight: 700 }}
                >
                  Marcar Todos
                </button>
                <span style={{ color: 'var(--border-color)' }}>|</span>
                <button 
                  type="button" 
                  onClick={() => handleSelectAll(false)}
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontWeight: 600 }}
                >
                  Desmarcar Todos
                </button>
              </div>
            </div>

            <div style={{ 
              borderRadius: 'var(--r-md)', 
              border: '1px solid var(--border-color)', 
              overflowX: 'auto', 
              background: 'var(--bg-surface)' 
            }}>
              <div style={{ minWidth: '780px' }}>
                <div style={{ 
                  display: 'grid', 
                  gridTemplateColumns: '40px 2fr 1.2fr 1.2fr 1.4fr 1.5fr', 
                  padding: '0.65rem 0.85rem', 
                  background: 'var(--bg-input)', 
                  borderBottom: '1px solid var(--border-color)',
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  color: 'var(--text-muted)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em'
                }}>
                  <div></div>
                  <div>Ativo / Ticker</div>
                  <div>Cotação</div>
                  <div>Peso Alvo</div>
                  <div style={{ textAlign: 'center' }}>Qtd Sugerida</div>
                  <div style={{ textAlign: 'right' }}>Total Alocado</div>
                </div>

                <div style={{ overflowY: 'visible' }}>
                {simulatedItems.map(item => {
                  const isRF = item.asset.category === 'Renda Fixa';
                  const isChecked = item.selected;

                  return (
                    <div 
                      key={item.asset.id}
                      style={{ 
                        display: 'grid', 
                        gridTemplateColumns: '40px 2fr 1.2fr 1.2fr 1.4fr 1.5fr', 
                        padding: '0.75rem 0.85rem', 
                        alignItems: 'center',
                        borderBottom: '1px solid var(--border-color)',
                        background: isChecked ? 'transparent' : 'rgba(0,0,0,0.02)',
                        opacity: isChecked ? 1 : 0.45,
                        fontSize: '0.825rem',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      {/* Checkbox */}
                      <div>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelect(item.asset.id)}
                          style={{ width: '16px', height: '16px', cursor: 'pointer', accentColor: 'var(--brand-primary)' }}
                          aria-label={`Selecionar ${item.asset.ticker}`}
                        />
                      </div>

                      {/* Ticker & Name */}
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                          <strong style={{ color: 'var(--text-primary)', fontSize: '0.875rem' }}>
                            {item.asset.ticker}
                          </strong>
                          <span className="afic-badge afic-badge--brand" style={{ fontSize: '0.65rem' }}>
                            {item.asset.category}
                          </span>
                          {item.rebalancePriority === 'high' && (
                            <span className="afic-badge afic-badge--warning" style={{ fontSize: '0.62rem', padding: '0.1rem 0.35rem' }}>
                              <TrendingUp size={11} style={{ marginRight: '2px', display: 'inline' }} /> Aporte Prioritário
                            </span>
                          )}
                        </div>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '200px' }}>
                          {item.asset.name}
                        </span>
                      </div>

                      {/* Current Price */}
                      <div style={{ color: 'var(--text-secondary)', fontSize: '0.825rem' }}>
                        {isRF 
                          ? '100% Taxa' 
                          : item.unitPrice.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                      </div>

                      {/* Target Weight */}
                      <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                        {item.asset.targetWeight}%
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block', fontWeight: 500 }}>
                          (Meta: {item.targetBudget.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })})
                        </span>
                      </div>

                      {/* Quantity Stepper */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem' }}>
                        {isRF ? (
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                            Valor Direto
                          </span>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => handleAdjustQuantity(item.asset.id, -1, item.calculatedQuantity)}
                              disabled={!isChecked || item.calculatedQuantity <= 0}
                              style={{
                                width: '24px',
                                height: '24px',
                                borderRadius: '4px',
                                border: '1px solid var(--border-color)',
                                background: 'var(--bg-input)',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: 'var(--text-primary)'
                              }}
                              aria-label="Diminuir quantidade"
                            >
                              <Minus size={12} />
                            </button>
                            <span style={{ fontWeight: 800, minWidth: '32px', textAlign: 'center', color: 'var(--text-primary)' }}>
                              {item.calculatedQuantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleAdjustQuantity(item.asset.id, 1, item.calculatedQuantity)}
                              disabled={!isChecked}
                              style={{
                                width: '24px',
                                height: '24px',
                                borderRadius: '4px',
                                border: '1px solid var(--border-color)',
                                background: 'var(--bg-input)',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: 'var(--text-primary)'
                              }}
                              aria-label="Aumentar quantidade"
                            >
                              <Plus size={12} />
                            </button>
                          </>
                        )}
                      </div>

                      {/* Allocated Total */}
                      <div style={{ textAlign: 'right', fontWeight: 800, color: isChecked ? 'var(--brand-primary)' : 'var(--text-muted)' }}>
                        {item.allocatedAmount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                      </div>

                    </div>
                  );
                })}
                </div>
              </div>
            </div>
          </div>

          {/* Consolidated Financial Summary Strip */}
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', 
            gap: '1rem', 
            padding: '1rem 1.25rem', 
            background: 'var(--bg-surface)', 
            border: '1px solid var(--border-color)', 
            borderRadius: 'var(--r-md)' 
          }}>
            <div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>
                Total do Aporte
              </span>
              <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '0.15rem' }}>
                {numericAmount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
              </div>
            </div>

            <div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>
                Total a Comprar
              </span>
              <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--success)', marginTop: '0.15rem' }}>
                {totalAllocated.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
              </div>
            </div>

            <div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>
                Sobra para Caixa
              </span>
              <div style={{ fontSize: '1.2rem', fontWeight: 800, color: cashLeftover > 0 ? 'var(--brand-primary)' : 'var(--text-muted)', marginTop: '0.15rem' }}>
                {cashLeftover.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
              </div>
            </div>
          </div>

        </div>

        {/* Modal Footer Actions */}
        <div style={{ 
          flex: '0 0 auto',
          padding: '1.25rem 1.5rem', 
          borderTop: '1px solid var(--border-color)', 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          flexWrap: 'wrap', 
          gap: '1rem',
          background: 'var(--bg-surface)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.825rem' }}>
            <Sparkles size={16} color="var(--brand-primary)" />
            <span>As novas posições serão consolidadas automaticamente no seu Preço Médio ponderado.</span>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <Button variant="outline" type="button" onClick={onClose} disabled={saving}>
              Cancelar
            </Button>
            <Button 
              type="button" 
              variant="primary"
              onClick={handleConfirmAndSave} 
              disabled={saving || totalAllocated <= 0}
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: '190px', justifyContent: 'center' }}
            >
              {saving ? (
                <>
                  <RefreshCw className="anim-spin" size={16} /> Salvando...
                </>
              ) : (
                <>
                  <CheckCircle2 size={18} /> Confirmar & Salvar na Carteira
                </>
              )}
            </Button>
          </div>
        </div>

      </div>
    </div>
  );
};
