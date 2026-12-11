import React from 'react';
import { X, Clock, CheckCircle2, BookOpen, Lightbulb, Sparkles } from 'lucide-react';
import { Button } from '../../../components/ui/Button';

export interface EducationItem {
  id: string;
  title: string;
  category: 'Fundamentos' | 'Baldes' | 'Renda Fixa' | 'FIIs' | 'Ações' | 'Internacional' | 'Planejamento';
  duration: string;
  level: 'Iniciante' | 'Intermediário' | 'Avançado';
  type: 'video' | 'card';
  summary: string;
  videoUrl?: string;
  contentPoints: string[];
  keyTakeaway: string;
}

interface EducationCardModalProps {
  item: EducationItem | null;
  onClose: () => void;
  onMarkCompleted?: (id: string) => void;
  isCompleted?: boolean;
}

export const EducationCardModal: React.FC<EducationCardModalProps> = ({
  item,
  onClose,
  onMarkCompleted,
  isCompleted = false
}) => {
  if (!item) return null;

  return (
    <div className="tx-modal-overlay" style={{ zIndex: 1100, backdropFilter: 'blur(12px)' }} role="dialog" aria-modal="true" aria-labelledby="education-modal-title">
      <div className="tx-modal anim-fade-up" style={{ maxWidth: '680px', width: '95%', maxHeight: '90vh', overflowY: 'auto' }}>
        
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem' }}>
          <div>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.5rem' }}>
              <span className="afic-badge afic-badge--brand" style={{ textTransform: 'uppercase', fontSize: '0.7rem', letterSpacing: '0.5px' }}>
                {item.category}
              </span>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <Clock size={14} /> {item.duration}
              </span>
              <span style={{ fontSize: '0.8rem', color: 'var(--brand-primary)', fontWeight: 600 }}>
                • {item.level}
              </span>
            </div>
            <h2 id="education-modal-title" style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.25 }}>
              {item.title}
            </h2>
          </div>
          <button 
            onClick={onClose} 
            style={{ background: 'var(--bg-input)', border: 'none', color: 'var(--text-muted)', padding: '0.5rem', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            aria-label="Fechar modal"
          >
            <X size={20} />
          </button>
        </div>

        {/* Video Player or Feature Banner */}
        {item.type === 'video' && item.videoUrl ? (
          <div style={{ position: 'relative', width: '100%', paddingTop: '56.25%', borderRadius: 'var(--r-md)', overflow: 'hidden', marginBottom: '1.5rem', background: '#000' }}>
            <iframe
              src={item.videoUrl}
              title={item.title}
              style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 'none' }}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <div style={{ 
            padding: '1.25rem 1.5rem', 
            background: 'var(--grad-surface)', 
            borderRadius: 'var(--r-md)', 
            border: '1px solid var(--border-brand)',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem'
          }}>
            <div style={{ 
              width: '44px',
              height: '44px',
              borderRadius: 'var(--r-md)', 
              background: 'var(--grad-brand)', 
              color: '#0A0A0C',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              <BookOpen size={22} />
            </div>
            <div>
              <h4 style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.2rem', fontSize: '0.95rem' }}>
                Pílula Estratégica AFIC Consultoria
              </h4>
              <p style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', margin: 0 }}>
                Conceito descomplicado com foco em eficiência, rentabilidade real e autonomia.
              </p>
            </div>
          </div>
        )}

        {/* Summary */}
        <div style={{ marginBottom: '1.5rem' }}>
          <p style={{ fontSize: '0.975rem', color: 'var(--text-primary)', lineHeight: 1.6, fontWeight: 500 }}>
            {item.summary}
          </p>
        </div>

        {/* Key Content Points */}
        <div style={{ background: 'var(--bg-input)', padding: '1.25rem', borderRadius: 'var(--r-md)', marginBottom: '1.5rem', border: '1px solid var(--border-color)' }}>
          <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            <Sparkles size={16} color="var(--brand-primary)" /> Pontos Essenciais
          </h4>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {item.contentPoints.map((pt, idx) => (
              <li key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem', fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                <CheckCircle2 size={16} color="var(--success)" style={{ marginTop: '0.15rem', flexShrink: 0 }} />
                <span>{pt}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Key Takeaway Box */}
        <div style={{ 
          padding: '1rem 1.25rem', 
          background: 'rgba(234, 179, 8, 0.08)', 
          borderLeft: '4px solid var(--brand-primary)', 
          borderRadius: '4px', 
          marginBottom: '1.5rem' 
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--brand-primary)', fontWeight: 700, fontSize: '0.825rem', marginBottom: '0.35rem' }}>
            <Lightbulb size={16} /> CONCLUSÃO PRÁTICA DO CONSULTOR
          </div>
          <p style={{ fontSize: '0.925rem', color: 'var(--text-primary)', margin: 0, fontWeight: 600, lineHeight: 1.45 }}>
            {item.keyTakeaway}
          </p>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '1rem', borderTop: '1px solid var(--border-color)', gap: '1rem' }}>
          <Button variant="outline" onClick={onClose}>
            Fechar
          </Button>
          {onMarkCompleted && (
            <Button 
              variant={isCompleted ? 'outline' : 'primary'} 
              onClick={() => onMarkCompleted(item.id)}
            >
              {isCompleted ? '✓ Concluído' : 'Marcar como Concluído'}
            </Button>
          )}
        </div>

      </div>
    </div>
  );
};
