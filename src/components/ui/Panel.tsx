import React from 'react';
import { cn } from '../../lib/format';

export interface PanelProps {
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}

export const Panel: React.FC<PanelProps> = ({
  title,
  subtitle,
  action,
  children,
  className,
  bodyClassName,
}) => {
  return (
    <section
      className={cn(
        'bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-lg)] flex flex-col overflow-hidden',
        className
      )}
    >
      {(title || action) && (
        <header className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            {title && (
              <h3 className="text-[13px] font-semibold text-[var(--text-primary)] tracking-[-0.01em] truncate">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="text-[11.5px] text-[var(--text-muted)] mt-0.5 truncate">
                {subtitle}
              </p>
            )}
          </div>
          {action && <div className="shrink-0 flex items-center gap-2">{action}</div>}
        </header>
      )}
      <div className={cn('p-4', bodyClassName)}>{children}</div>
    </section>
  );
};
