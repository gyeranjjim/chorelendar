import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { TAG_COLOR_IDS, TAG_COLORS, UNTAGGED_COLOR, type TagColor } from './model';
import { useTags, useTheme } from './theme';
import { Btn, isWeb } from './ui';

export type AddTag = (name: string, color: TagColor) => { id: string } | { error: string };

function Dot({ color, size = 10 }: { color: string; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, flexShrink: 0 }} />;
}

/** Pick a chore's tag: every tag as color + name, then a button that makes a new one. */
export function TagPicker({ value, onChange, onAdd }: { value: string | null; onChange: (id: string | null) => void; onAdd: AddTag }) {
  const t = useTheme();
  const tags = useTags();
  const [adding, setAdding] = useState(false);
  const options: [string | null, string, string][] = [[null, 'None', UNTAGGED_COLOR], ...tags.map((x): [string, string, string] => [x.id, x.name, TAG_COLORS[x.color].color])];
  const pill = (on: boolean) => ({
    flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 11, minHeight: isWeb ? 30 : 36, borderRadius: 18, borderWidth: 1,
    borderColor: on ? t.text : t.line, backgroundColor: on ? t.hover : t.bg,
  } as const);

  return (
    <View style={{ gap: 10 }}>
      <View role="radiogroup" aria-label="Tag" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {options.map(([id, name, color]) => {
          const on = id === value;
          return (
            <Pressable key={id ?? 'none'} role="radio" aria-checked={on} aria-label={name} onPress={() => onChange(id)} style={pill(on)}>
              <Dot color={color} />
              <Text style={{ fontSize: 13, color: t.text, fontWeight: on ? '600' : '400' }}>{name}</Text>
            </Pressable>
          );
        })}
        {!adding && (
          <Pressable role="button" aria-label="New tag" onPress={() => setAdding(true)} style={[pill(false), { borderStyle: 'dashed' }]}>
            <Text style={{ fontSize: 13, color: t.muted }}>+ New tag</Text>
          </Pressable>
        )}
      </View>
      {adding && <NewTag onCancel={() => setAdding(false)} onAdd={(name, color) => {
        const r = onAdd(name, color);
        if ('id' in r) { onChange(r.id); setAdding(false); }
        return r;
      }} />}
    </View>
  );
}

/** Name a tag and pick its color. */
function NewTag({ onAdd, onCancel }: { onAdd: AddTag; onCancel: () => void }) {
  const t = useTheme();
  const tags = useTags();
  // Start on a color no tag uses yet, so new tags are easy to tell apart.
  const [color, setColor] = useState<TagColor>(() => TAG_COLOR_IDS.find(c => !tags.some(x => x.color === c)) ?? 'blue');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const submit = () => { const r = onAdd(name, color); if ('error' in r) setError(r.error); };

  return (
    <View role="group" aria-label="New tag" style={{ gap: 10, padding: 12, borderRadius: 10, borderWidth: 1, borderColor: t.line, backgroundColor: t.side }}>
      <TextInput
        aria-label="Tag name" placeholder="Tag name, e.g. Kitchen" placeholderTextColor={t.muted} value={name} autoFocus maxLength={30}
        onChangeText={x => { setName(x); setError(''); }} onSubmitEditing={submit} returnKeyType="done"
        style={{ borderWidth: 1, borderColor: error ? t.danger : t.line, borderRadius: 7, paddingHorizontal: 9, minHeight: isWeb ? 34 : 44, color: t.text, backgroundColor: t.bg, fontSize: isWeb ? 14 : 16 }}
      />
      <View role="radiogroup" aria-label="Tag color" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {TAG_COLOR_IDS.map(id => {
          const on = id === color;
          return (
            <Pressable
              key={id} role="radio" aria-checked={on} aria-label={TAG_COLORS[id].name} onPress={() => setColor(id)}
              style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: on ? t.text : 'transparent' }}>
              <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: TAG_COLORS[id].color, alignItems: 'center', justifyContent: 'center' }}>
                {on && <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>✓</Text>}
              </View>
            </Pressable>
          );
        })}
      </View>
      {!!error && <Text role="alert" style={{ fontSize: 13, color: t.danger }}>{error}</Text>}
      <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end' }}>
        <Btn label="Cancel" onPress={onCancel} />
        <Btn kind="primary" label="Add tag" disabled={!name.trim()} onPress={submit} />
      </View>
    </View>
  );
}
