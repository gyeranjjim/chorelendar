import { useRef, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DateField } from './DateField';
import { REPEATS, type Chore, type Day, type Repeat, type Values } from './model';
import { TagPicker, type AddTag, type Draft } from './TagPicker';
import { useSettings, useTags, useTheme } from './theme';
import { Btn, Choice, isWeb } from './ui';

export interface Editing { chore: Chore | null; day: Day | null }

function Field({ label, children, flex }: { label: string; children: ReactNode; flex?: boolean }) {
  const t = useTheme();
  return (
    <View style={{ gap: 4, marginBottom: 14, flex: flex ? 1 : undefined }}>
      <Text style={{ fontSize: 13, color: t.muted }}>{label}</Text>
      {children}
    </View>
  );
}

/** Add or edit a chore. Mounted fresh each time it opens. */
export function Editor({ editing: { chore, day }, onAddTag, onSave, onDelete, onDeleteFuture, onClose }: {
  editing: Editing; onAddTag: AddTag;
  onSave: (v: Values) => void; onDelete: () => void; onDeleteFuture: () => void; onClose: () => void;
}) {
  const t = useTheme();
  const { showTimes } = useSettings();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const phone = width < 700;
  const [v, setV] = useState<Values>(() => chore
    ? { title: chore.title, date: chore.date, time: chore.time, tag: chore.tag, repeat: chore.repeat, notes: chore.notes }
    : { title: '', date: day, time: '', tag: null, repeat: 'none', notes: '' });
  const set = (change: Partial<Values>) => setV(old => ({ ...old, ...change }));

  const series = !!chore && chore.repeat !== 'none';
  const title = v.title.trim();
  const tags = useTags();
  const draft = useRef<Draft | null>(null);
  const save = () => {
    if (!title) return;
    // A tag typed into New tag but not added yet: add it now and put the chore on it.
    // If that name is already a tag, use that tag.
    let tag = v.tag;
    const typed = draft.current?.name.trim().replace(/\s+/g, ' ');
    if (draft.current && typed) {
      const r = onAddTag(typed, draft.current.color);
      tag = 'id' in r ? r.id : tags.find(x => x.name.toLowerCase() === typed.toLowerCase())?.id ?? tag;
    }
    onSave({ ...v, tag, title, notes: v.notes.trim() });
  };
  const input = {
    borderWidth: 1, borderColor: t.line, borderRadius: 7, paddingHorizontal: 9, minHeight: isWeb ? 36 : 44,
    color: t.text, backgroundColor: t.bg, fontSize: isWeb ? 14 : 16,
  } as const;

  return (
    <Modal transparent visible animationType={phone ? 'slide' : 'fade'} onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1, justifyContent: phone ? 'flex-end' : 'center', alignItems: 'center', backgroundColor: '#00000066' }}>
        <View
          role="dialog" aria-label={chore ? 'Edit chore' : 'New chore'}
          style={{
            width: '100%', maxWidth: 520, maxHeight: height - insets.top - 20, backgroundColor: t.bg, flexShrink: 1,
            borderRadius: 14, borderBottomLeftRadius: phone ? 0 : 14, borderBottomRightRadius: phone ? 0 : 14,
            borderWidth: 1, borderColor: t.line,
          }}>
          <ScrollView keyboardShouldPersistTaps="handled" style={{ flexGrow: 0 }} contentContainerStyle={{ padding: 20, paddingBottom: 4 }}>
            <Text role="heading" style={{ fontSize: 18, fontWeight: '700', color: t.text, marginBottom: 14 }}>{chore ? 'Edit chore' : 'New chore'}</Text>
            <Field label="Chore">
              <TextInput
                aria-label="Chore" value={v.title} onChangeText={x => set({ title: x })} autoFocus={!chore || isWeb}
                maxLength={120} returnKeyType="done" onSubmitEditing={save} style={input}
              />
            </Field>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Field label="Date" flex><DateField mode="date" label="Date" value={v.date ?? ''} onChange={x => set({ date: x || null })} /></Field>
              {showTimes && <Field label="Time" flex><DateField mode="time" label="Time" value={v.date ? v.time : ''} disabled={!v.date} onChange={x => set({ time: x })} /></Field>}
            </View>
            <Field label="Repeat">
              <Choice label="Repeat" options={Object.entries(REPEATS) as [Repeat, string][]} value={v.date ? v.repeat : 'none'} disabled={!v.date} onChange={x => set({ repeat: x })} />
            </Field>
            <Field label="Tag">
              <TagPicker value={v.tag} onChange={x => set({ tag: x })} onAdd={onAddTag} onDraft={d => { draft.current = d; }} />
            </Field>
            <Field label="Notes">
              <TextInput aria-label="Notes" multiline value={v.notes} onChangeText={x => set({ notes: x })} style={[input, { minHeight: 68, paddingVertical: 8, textAlignVertical: 'top' }]} />
            </Field>
            {series && (
              <Text style={{ fontSize: 13, color: t.muted, marginBottom: 10 }}>
                Changes apply to every repeat. Date is when the series starts.
              </Text>
            )}
          </ScrollView>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 20, paddingTop: 8, paddingBottom: phone ? Math.max(20, insets.bottom) : 20 }}>
            {chore && <Btn kind="danger" label={series && day ? 'Delete this day' : 'Delete'} onPress={onDelete} />}
            {series && day && <Btn kind="danger" label="Delete this and future" onPress={onDeleteFuture} />}
            <View style={{ flex: 1 }} />
            <Btn label="Cancel" onPress={onClose} />
            <Btn kind="primary" label="Save" disabled={!title} onPress={save} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
