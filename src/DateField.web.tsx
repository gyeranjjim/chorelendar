import { createElement } from 'react';
import type { DateFieldProps } from './DateField';
import { useTheme } from './theme';

export function DateField({ mode, label, value, onChange, disabled }: DateFieldProps) {
  const t = useTheme();
  return createElement('input', {
    type: mode, value, disabled, 'aria-label': label,
    onChange: (e: { target: { value: string } }) => onChange(e.target.value),
    style: {
      boxSizing: 'border-box', width: '100%', height: 36, padding: '0 9px', fontSize: 14,
      fontFamily: 'system-ui, sans-serif', border: `1px solid ${t.line}`, borderRadius: 7,
      background: t.bg, color: t.text, colorScheme: t.dark ? 'dark' : 'light', opacity: disabled ? 0.5 : 1,
    },
  });
}
