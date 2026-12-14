import DateTimePicker from '@react-native-community/datetimepicker';
import { View } from 'react-native';
import { toDate, toKey, toTime } from './model';
import { useTheme } from './theme';
import { Btn } from './ui';

export interface DateFieldProps {
  mode: 'date' | 'time';
  label: string;
  value: string; // 'YYYY-MM-DD' or 'HH:MM', or '' for none
  onChange: (value: string) => void;
  disabled?: boolean;
}

export function DateField({ mode, label, value, onChange, disabled }: DateFieldProps) {
  const t = useTheme();
  const format = mode === 'date' ? toKey : toTime;
  if (!value) {
    const start = mode === 'date' ? toKey(new Date()) : '09:00';
    return <Btn label={`Add ${label.toLowerCase()}`} disabled={disabled} onPress={() => onChange(start)} />;
  }
  const date = mode === 'date' ? toDate(value) : new Date(`2000-01-01T${value}:00`);
  return (
    <View style={{ gap: 6, alignItems: 'flex-start' }}>
      <DateTimePicker
        mode={mode} display="compact" value={date} accentColor={t.accent} accessibilityLabel={label}
        themeVariant={t.dark ? 'dark' : 'light'} onValueChange={(_e, picked) => onChange(format(picked))}
      />
      <Btn label={`Remove ${label.toLowerCase()}`} onPress={() => onChange('')} />
    </View>
  );
}
