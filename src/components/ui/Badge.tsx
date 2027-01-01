import React from 'react';
import { cn } from '../../lib/format';

export type BadgeTone = 'neutral' | 'accent' | 'emerald' | 'amber' | 'rose' | 'sky';

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral:
    'bg-[rgba(255,255,255,0.055)] text-[var(--text-secondary)] border-[var(--border-default)]',
  accent:
    'bg-[var(--accent-soft)] text-[#FF7A5C] border-[var(--accent-border)]',
  emerald:
    'bg-[var(--status-emerald-bg)] text-[var(--status-emerald-text)] border-[var(--status-emerald-border)]',
  amber:
    'bg-[var(--status-amber-bg)] text-[var(--status-amber-text)] border-[var(--status-amber-border)]',
  rose:
    'bg-[var(--status-rose-bg)] text-[var(--status-rose-text)] border-[var(--status-rose-border)]',
  sky:
    'bg-[var(--status-sky-bg)] text-[var(--status-sky-text)] border-[var(--status-sky-border)]',
};

export interface BadgeProps {
  tone?: BadgeTone;
  mono?: boolean;
  dot?: boolean;
  className?: string;
  children: React.ReactNode;
}

export const Badge: React.FC<BadgeProps> = ({
  tone = 'neutral',
  mono = false,
  dot = false,
  className,
  children,
}) => {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 h-[22px] px-2 text-[11px] font-medium rounded-full border leading-none whitespace-nowrap select-none',
        TONE_CLASSES[tone],
        mono && 'font-tabular tracking-[0.02em]',
        className
      )}
    >
      {dot && (
        <span
          className="w-1.5 h-1.5 rounded-full shrink-0"
          style={{ backgroundColor: 'currentColor' }}
        />
      )}
      {children}
    </span>
  );
};
