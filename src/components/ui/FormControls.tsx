import React from 'react';
import { cn } from '../../lib/format';

const BASE_FIELD =
  'w-full bg-[var(--bg-elevated)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] border border-[var(--border-default)] rounded-[var(--radius-sm)] transition-colors duration-150 focus:outline-none focus:border-[var(--border-focus)] focus:bg-[#141720]';

export const FieldLabel: React.FC<{
  label: string;
  hint?: string;
  className?: string;
}> = ({ label, hint, className }) => (
  <div className={cn('flex items-center justify-between gap-2 mb-1.5', className)}>
    <span className="text-[11.5px] font-medium text-[var(--text-secondary)]">
      {label}
    </span>
    {hint && (
      <span className="font-tabular text-[11px] text-[var(--text-muted)]">{hint}</span>
    )}
  </div>
);

export const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = ({
  className,
  ...rest
}) => <input className={cn(BASE_FIELD, 'h-8 px-2.5 text-[12.5px]', className)} {...rest} />;

export const Textarea: React.FC<React.TextareaHTMLAttributes<HTMLTextAreaElement>> = ({
  className,
  ...rest
}) => (
  <textarea
    className={cn(
      BASE_FIELD,
      'px-3 py-2 text-[12.5px] leading-[1.6] resize-none studio-scroll',
      className
    )}
    {...rest}
  />
);

export const Select: React.FC<React.SelectHTMLAttributes<HTMLSelectElement>> = ({
  className,
  children,
  ...rest
}) => (
  <select
    className={cn(
      BASE_FIELD,
      'h-8 px-2.5 text-[12.5px] cursor-pointer',
      className
    )}
    {...rest}
  >
    {children}
  </select>
);

export const SliderField: React.FC<{
  label: string;
  valueDisplay: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
}> = ({ label, valueDisplay, min, max, step, value, onChange }) => (
  <div>
    <FieldLabel label={label} hint={valueDisplay} />
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="studio-slider"
    />
  </div>
);
