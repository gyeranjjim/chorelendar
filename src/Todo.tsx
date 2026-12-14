import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useDrop } from './dnd';
import {
  clearDone, deleteTag, editTag, fmt, fmtTime, isDone, move, save, TAG_COLORS, tagUses, todoSections,
  type Chore, type Data, type Day, type Entry,
} from './model';
import { useSettings, useTags, useTheme } from './theme';
import { TagEditor } from './TagPicker';
import { Btn, Check, isWeb, Row } from './ui';

function Section({ title, color, children, action, onDrop }: {
  title: string; color?: string; children: ReactNode; action?: ReactNode; onDrop?: (id: string, from: Day | null) => void;
}) {
  const t = useTheme();
  const [ref, over] = useDrop(item => onDrop?.(item.id, item.day));
  return (
    <View ref={onDrop ? ref : undefined} style={{ paddingTop: 14, borderRadius: 6, backgroundColor: over ? t.hover : 'transparent' }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
        <Text role="heading" style={{ fontSize: isWeb ? 15 : 18, fontWeight: '700', color: color ?? t.text }}>{title}</Text>
        {action}
      </View>
      {children}
    </View>
  );
}

export function Todo({ data, today, update, onToggle, onOpen }: {
  data: Data; today: Day;
  update: (change: (d: Data) => Data) => void;
  onToggle: (c: Chore, day: Day | null) => void;
  onOpen: (c: Chore, day: Day | null) => void;
}) {
  const t = useTheme();
  const { showTimes } = useSettings();
  const tags = useTags();
  const [editingTag, setEditingTag] = useState<string | null>(null);
  const editing = tags.find(x => x.id === editingTag);
  const [quick, setQuick] = useState('');
  const { overdue, today: todays, soon, anytime } = todoSections(data, today);

  const rows = (entries: Entry[], showDay: boolean, empty: string) =>
    entries.length === 0
      ? <Text style={{ color: t.muted, fontSize: 13 }}>{empty}</Text>
      : entries.map(({ chore, day }) => {
          const parts: string[] = [];
          if (day && showDay) parts.push(fmt(day, { weekday: 'short', month: 'short', day: 'numeric' }));
          if (day && chore.time && showTimes) parts.push(fmtTime(chore.time));
          return <Row key={chore.id} chore={chore} day={day} detail={parts.join(', ')} onToggle={onToggle} onOpen={onOpen} />;
        });

  const add = () => {
    const title = quick.trim();
    if (!title) return;
    update(d => save(d, null, { title, date: null, time: '', tag: null, repeat: 'none', notes: '' }));
    setQuick('');
  };

  return (
    <View style={{ flex: 1, backgroundColor: isWeb ? t.side : t.bg }}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 16 }} keyboardShouldPersistTaps="handled">
        {overdue.length > 0 && <Section title="Overdue" color={t.danger}>{rows(overdue, true, '')}</Section>}
        <Section title="Today" onDrop={(id, from) => update(d => move(d, id, from, today))}>
          {rows(todays, false, 'Nothing due today.')}
        </Section>
        <Section title="Next 7 days">{rows(soon, true, 'Nothing coming up.')}</Section>
        <Section
          title="Anytime"
          onDrop={(id, from) => update(d => move(d, id, from, null))}
          action={anytime.some(e => isDone(e.chore, null)) && (
            <Pressable role="button" hitSlop={8} onPress={() => update(clearDone)}>
              <Text style={{ color: t.muted, fontSize: 12, textDecorationLine: 'underline' }}>Clear done</Text>
            </Pressable>
          )}>
          {rows(anytime, false, 'Chores with no date go here.')}
        </Section>
      </ScrollView>

      <View style={{ flexDirection: 'row', gap: 6, paddingHorizontal: 16, paddingVertical: 10, borderTopWidth: 1, borderColor: t.line }}>
        <TextInput
          value={quick} onChangeText={setQuick} onSubmitEditing={add} submitBehavior="submit" maxLength={120}
          aria-label="Add a chore without a date" placeholder="Add a chore for anytime" placeholderTextColor={t.muted}
          style={{
            flex: 1, minWidth: 0, minHeight: isWeb ? 32 : 40, paddingHorizontal: 9, borderWidth: 1, borderColor: t.line, borderRadius: 7,
            color: t.text, backgroundColor: t.bg, fontSize: isWeb ? 14 : 16,
          }}
        />
        <Btn label="Add" onPress={add} />
      </View>

      <View style={{ paddingHorizontal: 16, paddingVertical: 10, gap: isWeb ? 6 : 14, borderTopWidth: 1, borderColor: t.line, flexDirection: isWeb ? 'column' : 'row', flexWrap: 'wrap' }}>
        {tags.length === 0 && <Text style={{ color: t.muted, fontSize: 13 }}>Tags you add to chores show up here.</Text>}
        {tags.map(tag => {
          const on = !data.hidden.includes(tag.id);
          const flip = () => update(d => ({ ...d, hidden: on ? [...d.hidden, tag.id] : d.hidden.filter(x => x !== tag.id) }));
          return (
            <View key={tag.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Check square done={on} color={TAG_COLORS[tag.color].color} label={`Show ${tag.name}`} onPress={flip} />
              <Text onPress={flip} numberOfLines={1} style={{ color: t.text, fontSize: 14, flexShrink: 1 }}>{tag.name}</Text>
              <Pressable
                role="button" aria-label={`Edit ${tag.name}`} hitSlop={6} onPress={() => setEditingTag(tag.id)}
                style={({ pressed }) => ({ marginLeft: 'auto', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5, backgroundColor: pressed ? t.hover : 'transparent' })}>
                <Text style={{ color: t.muted, fontSize: 13 }}>✎</Text>
              </Pressable>
            </View>
          );
        })}
      </View>
      {editing && (
        <TagEditor
          key={editing.id} tag={editing} uses={tagUses(data, editing.id)} onClose={() => setEditingTag(null)}
          onSave={(name, color) => {
            const r = editTag(data, editing.id, name, color);
            if ('error' in r) return r;
            update(d => { const now = editTag(d, editing.id, name, color); return 'data' in now ? now.data : d; });
            setEditingTag(null);
          }}
          onDelete={() => { update(d => deleteTag(d, editing.id)); setEditingTag(null); }}
        />
      )}
    </View>
  );
}
