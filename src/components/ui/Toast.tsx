import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { cn } from '../../lib/format';

export interface ToastItem {
  id: string;
  tone: 'success' | 'error' | 'info';
  message: string;
}

export const ToastStack: React.FC<{
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-[360px] pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            'pointer-events-auto flex items-center gap-2.5 px-3.5 py-2.5 rounded-[var(--radius-md)] border shadow-[0_12px_32px_rgba(0,0,0,0.55)] backdrop-blur-md text-[12.5px]',
            t.tone === 'success' &&
              'bg-[#111916]/95 border-[var(--status-emerald-border)] text-[var(--text-primary)]',
            t.tone === 'error' &&
              'bg-[#1b1114]/95 border-[var(--status-rose-border)] text-[var(--text-primary)]',
            t.tone === 'info' &&
              'bg-[var(--bg-elevated)]/95 border-[var(--border-strong)] text-[var(--text-primary)]'
          )}
        >
          {t.tone === 'success' && (
            <CheckCircle2 className="w-4 h-4 text-[var(--status-emerald-text)] shrink-0" />
          )}
          {t.tone === 'error' && (
            <AlertCircle className="w-4 h-4 text-[var(--status-rose-text)] shrink-0" />
          )}
          {t.tone === 'info' && (
            <Info className="w-4 h-4 text-[var(--status-sky-text)] shrink-0" />
          )}
          <span className="flex-1 leading-snug">{t.message}</span>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer p-0.5"
            aria-label="关闭通知"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};
