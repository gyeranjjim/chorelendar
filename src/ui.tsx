import { Platform, Pressable, Text, View } from 'react-native';
import { useDrag } from './dnd';
import { fmtTime, isDone, type Chore, type Day } from './model';
import { useSettings, useTagColor, useTheme } from './theme';

export const isWeb = Platform.OS === 'web';

interface BtnProps {
  label: string;
  onPress: () => void;
  kind?: 'plain' | 'primary' | 'danger';
  disabled?: boolean;
  accessibilityLabel?: string;
}
export function Btn({ label, onPress, kind = 'plain', disabled, accessibilityLabel }: BtnProps) {
  const t = useTheme();
  const primary = kind === 'primary';
  return (
    <Pressable
      role="button" aria-label={accessibilityLabel ?? label} disabled={disabled} onPress={onPress}
      style={({ pressed }) => ({
        minHeight: isWeb ? 32 : 40, paddingHorizontal: 12, borderRadius: 7, borderWidth: 1, justifyContent: 'center',
        alignItems: 'center', backgroundColor: primary ? t.accent : pressed ? t.hover : t.bg,
        borderColor: primary ? t.accent : t.line, opacity: disabled ? 0.5 : pressed && primary ? 0.8 : 1,
      })}>
      <Text numberOfLines={1} style={{ fontSize: 14, color: primary ? t.onAccent : kind === 'danger' ? t.danger : t.text }}>{label}</Text>
    </Pressable>
  );
}

/** A row of choices where exactly one is picked. */
export function Choice<T extends string>({ label, options, value, onChange, disabled }: {
  label: string; options: [T, string][]; value: T; onChange: (v: T) => void; disabled?: boolean;
}) {
  const t = useTheme();
  return (
    <View role="radiogroup" aria-label={label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, opacity: disabled ? 0.5 : 1 }}>
      {options.map(([id, name]) => {
        const on = id === value;
        return (
          <Pressable
            key={id} role="radio" aria-checked={on} disabled={disabled} onPress={() => onChange(id)}
            style={{
              paddingHorizontal: 11, minHeight: isWeb ? 30 : 36, justifyContent: 'center', borderRadius: 18, borderWidth: 1,
              borderColor: on ? t.text : t.line, backgroundColor: on ? t.text : t.bg,
            }}>
            <Text style={{ fontSize: 13, color: on ? t.bg : t.text }}>{name}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Check({ done, color, size = 17, label, onPress, square }: {
  done: boolean; color: string; size?: number; label: string; onPress: () => void; square?: boolean;
}) {
  return (
    <Pressable
      role="checkbox" aria-checked={done} aria-label={label} hitSlop={10} onPress={onPress}
      style={{
        width: size, height: size, borderRadius: square ? 4 : size / 2, borderWidth: 1.5, borderColor: color,
        backgroundColor: done ? color : 'transparent', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
      }}>
      {done && <Text style={{ color: '#fff', fontSize: size * 0.6, lineHeight: size * 0.8, fontWeight: '700' }}>✓</Text>}
    </Pressable>
  );
}

interface ItemProps {
  chore: Chore;
  day: Day | null;
  onToggle: (c: Chore, day: Day | null) => void;
  onOpen: (c: Chore, day: Day | null) => void;
}

/** A chore inside a calendar day. */
export function Chip({ chore, day, onToggle, onOpen, wrap }: ItemProps & { wrap?: boolean }) {
  const t = useTheme();
  const ref = useDrag({ id: chore.id, day });
  const { showTimes } = useSettings();
  const done = isDone(chore, day);
  const color = useTagColor(chore.tag);
  return (
    <View
      ref={ref}
      style={{
        flexDirection: 'row', alignItems: wrap ? 'flex-start' : 'center', gap: 5, paddingHorizontal: 5, borderRadius: 5, flexShrink: 0,
        minHeight: 22, paddingVertical: wrap ? 4 : 0, backgroundColor: color + t.tint, opacity: done ? 0.65 : 1,
      }}>
      <Check done={done} color={color} size={13} label={`Done: ${chore.title}`} onPress={() => onToggle(chore, day)} />
      <Pressable
        role="button" aria-label={chore.title} onPress={() => onOpen(chore, day)}
        style={{ flex: 1, minWidth: 0, flexDirection: wrap ? 'column' : 'row', alignItems: wrap ? 'flex-start' : 'center', gap: wrap ? 0 : 4 }}>
        <Text
          numberOfLines={wrap ? undefined : 1}
          style={{ flexGrow: 1, flexShrink: 1, minWidth: 0, fontSize: 12, color: done ? t.muted : t.text, textDecorationLine: done ? 'line-through' : 'none' }}>
          {chore.title}
        </Text>
        {showTimes && !!chore.time && <Text numberOfLines={1} style={{ fontSize: 11, color: t.muted, flexShrink: 0 }}>{fmtTime(chore.time)}</Text>}
      </Pressable>
    </View>
  );
}

/** A chore in a list. */
export function Row({ chore, day, onToggle, onOpen, detail }: ItemProps & { detail?: string }) {
  const t = useTheme();
  const ref = useDrag({ id: chore.id, day });
  const done = isDone(chore, day);
  const color = useTagColor(chore.tag);
  return (
    <View ref={ref} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start', paddingVertical: isWeb ? 5 : 8 }}>
      <View style={{ paddingTop: 2 }}>
        <Check
          done={done} color={color} size={isWeb ? 17 : 22}
          label={`Done: ${chore.title}`} onPress={() => onToggle(chore, day)}
        />
      </View>
      <Pressable role="button" onPress={() => onOpen(chore, day)} style={{ flex: 1, minWidth: 0, alignItems: 'flex-start' }}>
        <Text style={{ fontSize: isWeb ? 14 : 16, color: done ? t.muted : t.text, textDecorationLine: done ? 'line-through' : 'none' }}>{chore.title}</Text>
        {!!detail && <Text style={{ fontSize: 12, color: t.muted }}>{detail}</Text>}
      </Pressable>
    </View>
  );
}
