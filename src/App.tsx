import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { PhoneCalendar, WideCalendar, type CalendarProps } from './Calendar';
import { Editor, type Editing } from './Editor';
import { addDays, addMonths, defaultList, fmt, move, remove, removeFuture, save, startOfWeek, toggle, type Chore, type Data, type Day } from './model';
import { useData, useToday } from './store';
import { useTheme } from './theme';
import { Todo } from './Todo';
import { Btn, isWeb } from './ui';

function Segments<T extends string>({ options, value, onChange, fill }: {
  options: [T, string][]; value: T; onChange: (v: T) => void; fill?: boolean;
}) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: t.hover, borderRadius: 8, padding: 2, flex: fill ? 1 : undefined }}>
      {options.map(([id, name]) => (
        <Pressable
          key={id} role="button" aria-selected={id === value} onPress={() => onChange(id)}
          style={{
            paddingHorizontal: 14, minHeight: isWeb ? 28 : 36, justifyContent: 'center', alignItems: 'center', borderRadius: 6,
            flex: fill ? 1 : undefined, backgroundColor: id === value ? t.bg : 'transparent',
          }}>
          <Text style={{ fontSize: 14, color: t.text }}>{name}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function Main() {
  const t = useTheme();
  const { data, update, status } = useData();
  const today = useToday();
  const phone = useWindowDimensions().width < 700;
  const [cursor, setCursor] = useState(today);
  const [tab, setTab] = useState<'calendar' | 'todo'>('calendar');
  const [editing, setEditing] = useState<Editing | null>(null);

  // At midnight, follow today if that's the day being looked at.
  const [lastToday, setLastToday] = useState(today);
  if (lastToday !== today) {
    setLastToday(today);
    if (cursor === lastToday) setCursor(today);
  }

  const setView = (view: Data['view']) => update(d => ({ ...d, view }));
  const go = (dir: number) => {
    if (data.view === 'week') return setCursor(addDays(cursor, dir * 7));
    const first = addMonths(cursor, dir);
    setCursor(first.slice(0, 7) === today.slice(0, 7) ? today : first);
  };
  const onOpen = (chore: Chore, day: Day | null) => setEditing({ chore, day });
  const onAdd = (day: Day) => setEditing({ chore: null, day });
  const onToggle = (c: Chore, day: Day | null) => update(d => toggle(d, c.id, day));
  const onNew = () => onAdd(phone && tab === 'calendar' ? cursor : today);
  const close = () => setEditing(null);

  // Keyboard shortcuts on Windows, Mac and web
  useEffect(() => {
    if (!isWeb || editing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).matches('input, textarea')) return;
      const actions: Record<string, () => void> = {
        ArrowLeft: () => go(-1), ArrowRight: () => go(1), t: () => setCursor(today), n: onNew,
        m: () => setView('month'), w: () => setView('week'),
      };
      const action = actions[e.key];
      if (action) { e.preventDefault(); action(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (status === 'loading') return <View style={{ flex: 1, backgroundColor: t.bg }} />;

  const calendar: CalendarProps = {
    data, today, cursor, onAdd, onOpen, onToggle,
    onMove: (id, from, to) => update(d => move(d, id, from, to)),
    onWeek: day => { setCursor(day); setView('week'); },
  };
  const shown = data.view === 'week' && !phone ? addDays(startOfWeek(cursor), 3) : cursor;
  const viewSwitch = <Segments options={[['month', 'Month'], ['week', 'Week']]} value={data.view} onChange={setView} />;
  const nav = (
    <View style={{ flexDirection: 'row', gap: 4 }}>
      <Btn label="‹" accessibilityLabel="Previous" onPress={() => go(-1)} />
      <Btn label="Today" onPress={() => setCursor(today)} />
      <Btn label="›" accessibilityLabel="Next" onPress={() => go(1)} />
    </View>
  );
  const heading = (
    <Text role="heading" numberOfLines={1} style={{ flex: 1, fontSize: 26, color: t.text }}>
      <Text style={{ fontWeight: '700' }}>{fmt(shown, { month: 'long' })}</Text> {shown.slice(0, 4)}
    </Text>
  );
  const warning = status === 'unsaved' && (
    <Text role="alert" style={{ color: t.danger, paddingHorizontal: 16, paddingBottom: 8 }}>
      Storage isn't working, so changes will be lost when you close the app.
    </Text>
  );
  const todo = <Todo data={data} today={today} update={update} onToggle={onToggle} onOpen={onOpen} />;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }}>
      <StatusBar style="auto" />
      {phone ? (
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 8 }}>
            {tab === 'calendar' ? heading : <Text role="heading" style={{ flex: 1, fontSize: 26, fontWeight: '700', color: t.text }}>To do</Text>}
            <Btn kind="primary" label="New chore" onPress={onNew} />
          </View>
          {warning}
          {tab === 'todo' ? todo : (
            <>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 10 }}>
                {viewSwitch}{nav}
              </View>
              <PhoneCalendar {...calendar} onPick={setCursor} />
            </>
          )}
          <View style={{ flexDirection: 'row', padding: 8, borderTopWidth: 1, borderColor: t.line }}>
            <Segments fill options={[['calendar', 'Calendar'], ['todo', 'To do']]} value={tab} onChange={setTab} />
          </View>
        </View>
      ) : (
        <View style={{ flex: 1, flexDirection: 'row' }}>
          <View style={{ width: 270, borderRightWidth: 1, borderColor: t.line }}>{todo}</View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingVertical: 14 }}>
              {heading}{viewSwitch}{nav}
              <Btn kind="primary" label="New chore" onPress={onNew} />
            </View>
            {warning}
            <WideCalendar {...calendar} />
          </View>
        </View>
      )}
      {editing && (
        <Editor
          key={`${editing.chore?.id}|${editing.day}`} editing={editing} list={defaultList(data)} onClose={close}
          onSave={v => { update(d => save(d, editing.chore?.id ?? null, v)); close(); }}
          onDelete={() => { update(d => remove(d, editing.chore!, editing.day)); close(); }}
          onDeleteFuture={() => { update(d => removeFuture(d, editing.chore!, editing.day!)); close(); }}
        />
      )}
    </SafeAreaView>
  );
}

export default function App() {
  return <SafeAreaProvider><Main /></SafeAreaProvider>;
}
