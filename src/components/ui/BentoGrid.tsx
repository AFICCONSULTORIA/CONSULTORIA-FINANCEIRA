import React from 'react';
import clsx from 'clsx';
import './ui.css';

/* ── BentoGrid Container ── */
export interface BentoGridProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
}

export const BentoGrid: React.FC<BentoGridProps> = ({ children, className, ...props }) => {
  return (
    <div className={clsx('afic-bento-grid', className)} {...props}>
      {children}
    </div>
  );
};

/* ── BentoCard ── */
export interface BentoCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  colSpan?: 3 | 4 | 6 | 8 | 9 | 12;
  rowSpan?: 1 | 2;
  variant?: 'default' | 'brand';
  interactive?: boolean;
}

export const BentoCard: React.FC<BentoCardProps> = ({
  children,
  className,
  colSpan = 12,
  rowSpan = 1,
  variant = 'default',
  interactive = false,
  ...props
}) => {
  const colClass = `afic-bento-col-${colSpan}`;
  const rowClass = rowSpan === 2 ? 'afic-bento-row-2' : '';

  return (
    <div
      className={clsx(
        'afic-bento-card',
        colClass,
        rowClass,
        variant === 'brand' && 'afic-bento-card--brand',
        interactive && 'afic-bento-card--interactive',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};

/* ── BentoStat (Private Banking Metric Tile) ── */
export interface BentoStatProps {
  label: string;
  value: React.ReactNode;
  subValue?: React.ReactNode;
  footerText?: React.ReactNode;
  icon?: React.ComponentType<{ size?: number; className?: string }>;
  variant?: 'default' | 'brand' | 'health' | 'income' | 'expense';
  progress?: number;
  colSpan?: 3 | 4 | 6 | 8 | 9 | 12;
  className?: string;
}

export const BentoStat: React.FC<BentoStatProps> = ({
  label,
  value,
  subValue,
  footerText,
  icon: Icon,
  variant = 'default',
  progress,
  colSpan = 3,
  className,
}) => {
  return (
    <BentoCard
      colSpan={colSpan}
      variant={variant === 'brand' ? 'brand' : 'default'}
      className={clsx('stat-card', variant === 'brand' && 'stat-card--brand', className)}
      role="region"
      aria-label={label}
    >
      <div className="stat-card__top">
        <span className="stat-card__label">{label}</span>
        {Icon && (
          <div className={clsx('stat-card__icon-wrap', `stat-card__icon-wrap--${variant}`)}>
            <Icon size={20} />
          </div>
        )}
      </div>

      <div className="stat-card__value-wrap">
        <span
          className={clsx(
            'stat-card__main-value',
            variant === 'brand' && 'gradient-text'
          )}
        >
          {value}
        </span>
        {subValue && <span className="stat-card__sub-value">{subValue}</span>}
      </div>

      {typeof progress === 'number' && (
        <div className="afic-progress" style={{ height: '7px', margin: '0.5rem 0' }}>
          <div
            className="afic-progress__bar"
            style={{ width: `${Math.min(100, Math.max(0, progress))}%`, background: 'var(--grad-brand)' }}
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
          />
        </div>
      )}

      {footerText && <div className="stat-card__footer-text">{footerText}</div>}
    </BentoCard>
  );
};

