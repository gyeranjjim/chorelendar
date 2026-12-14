import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useDrop } from './dnd';
import { choresOn, daysFrom, fmt, fmtTime, isDone, monthDays, TAG_COLORS, UNTAGGED_COLOR, startOfWeek, toDate, type Chore, type Data, type Day } from './model';
import { useSettings, useTags, useTheme } from './theme';
import { Btn, Chip, Row } from './ui';

export interface CalendarProps {
  data: Data;
  today: Day;
  cursor: Day;
  onAdd: (day: Day) => void;
  onOpen: (c: Chore, day: Day | null) => void;
  onToggle: (c: Chore, day: Day | null) => void;
  onMove: (id: string, from: Day | null, to: Day) => void;
  onWeek: (day: Day) => void;
}

const weeksOf = (days: Day[]) => Array.from({ length: days.length / 7 }, (_, i) => days.slice(i * 7, i * 7 + 7));

function WeekdayNames({ align }: { align: 'right' | 'center' }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: t.line }}>
      {daysFrom('2023-01-01', 7).map(d => ( // any Sunday will do
        <Text key={d} style={{ flex: 1, textAlign: align, paddingRight: align === 'right' ? 10 : 0, paddingBottom: 5, fontSize: 12, color: t.muted }}>
          {fmt(d, { weekday: 'short' })}
        </Text>
      ))}
    </View>
  );
}

/** fit is how many chores can show before "more"; null shows them all. */
function DayCell({ day, fit, last, out, ...p }: CalendarProps & { day: Day; fit: number | null; last: boolean; out: boolean }) {
  const t = useTheme();
  const [ref, over] = useDrop(item => p.onMove(item.id, item.day, day));
  const chores = choresOn(p.data, day);
  const shown = fit !== null && chores.length > fit ? chores.slice(0, fit - 1) : chores;
  const isToday = day === p.today;
  const shaded = out || toDate(day).getDay() % 6 === 0;
  return (
    <View
      ref={ref}
      style={{
        flex: 1, minWidth: 0, overflow: 'hidden', borderRightWidth: last ? 0 : 1, borderBottomWidth: 1, borderColor: t.line,
        backgroundColor: over ? t.hover : shaded ? t.off : t.bg,
      }}>
      {/* Blank space anywhere in the day adds a chore; the number does the same for keyboards. */}
      <Pressable tabIndex={-1} aria-hidden onPress={() => p.onAdd(day)} style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }} />
      <Pressable
        role="button" aria-label={`Add chore on ${fmt(day, { weekday: 'long', month: 'long', day: 'numeric' })}`}
        onPress={() => p.onAdd(day)}
        style={{
          alignSelf: 'flex-end', margin: 4, marginBottom: 2, minWidth: 24, height: 24, borderRadius: 12, paddingHorizontal: 4,
          alignItems: 'center', justifyContent: 'center', backgroundColor: isToday ? t.accent : 'transparent',
        }}>
        <Text style={{ fontSize: 14, color: isToday ? t.onAccent : out ? t.muted : t.text }}>{toDate(day).getDate()}</Text>
      </Pressable>
      <View style={{ paddingHorizontal: 4, gap: 2 }}>
        {shown.map(c => <Chip key={c.id} chore={c} day={day} wrap={fit === null} onOpen={p.onOpen} onToggle={p.onToggle} />)}
        {shown.length < chores.length && (
          <Pressable role="button" onPress={() => p.onWeek(day)} style={{ height: 20, justifyContent: 'center', paddingHorizontal: 5, alignItems: 'flex-start' }}>
            <Text style={{ fontSize: 12, color: t.muted }}>{`${chores.length - shown.length} more`}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

/** Month or week grid for Windows, Mac, iPad and wide browser windows. */
export function WideCalendar(p: CalendarProps) {
  const [height, setHeight] = useState(0);
  const month = p.cursor.slice(0, 7);

  if (p.data.view === 'week') {
    const days = daysFrom(startOfWeek(p.cursor), 7);
    return (
      <View style={{ flex: 1 }}>
        <WeekdayNames align="right" />
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, flexDirection: 'row' }}>
          {days.map((day, i) => <DayCell key={day} {...p} day={day} fit={null} last={i === 6} out={false} />)}
        </ScrollView>
      </View>
    );
  }

  const weeks = weeksOf(monthDays(p.cursor));
  const fit = Math.max(1, Math.floor((height / weeks.length - 34) / 24)); // rows of 24px under the day number
  return (
    <View style={{ flex: 1 }}>
      <WeekdayNames align="right" />
      <View style={{ flex: 1 }} onLayout={e => setHeight(e.nativeEvent.layout.height)}>
        {weeks.map(week => (
          <View key={week[0]} style={{ flex: 1, minHeight: 0, flexDirection: 'row' }}>
            {week.map((day, i) => <DayCell key={day} {...p} day={day} fit={fit} last={i === 6} out={!day.startsWith(month)} />)}
          </View>
        ))}
      </View>
    </View>
  );
}

/** Phone layout: a small month or week, with the chosen day's chores underneath. */
export function PhoneCalendar({ onPick, ...p }: CalendarProps & { onPick: (day: Day) => void }) {
  const t = useTheme();
  const { showTimes } = useSettings();
  const tags = useTags();
  const tagColor = (id: string | null) => { const tag = tags.find(x => x.id === id); return tag ? TAG_COLORS[tag.color].color : UNTAGGED_COLOR; };
  const month = p.cursor.slice(0, 7);
  const weekView = p.data.view === 'week';
  const weeks = weeksOf(weekView ? daysFrom(startOfWeek(p.cursor), 7) : monthDays(p.cursor));
  const chores = choresOn(p.data, p.cursor);
  return (
    <View style={{ flex: 1 }}>
      <WeekdayNames align="center" />
      {weeks.map(week => (
        <View key={week[0]} style={{ flexDirection: 'row' }}>
          {week.map(day => {
            const picked = day === p.cursor, isToday = day === p.today;
            const dayChores = choresOn(p.data, day);
            const open = dayChores.filter(c => !isDone(c, day)).slice(0, 3);
            return (
              <Pressable
                key={day} role="button" aria-selected={picked} onPress={() => onPick(day)}
                aria-label={`${fmt(day, { weekday: 'long', month: 'long', day: 'numeric' })}, ${dayChores.length} chores`}
                style={{ flex: 1, height: 48, alignItems: 'center', paddingTop: 4 }}>
                <View style={{
                  width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center',
                  backgroundColor: picked ? (isToday ? t.accent : t.text) : 'transparent',
                }}>
                  <Text style={{
                    fontSize: 17, fontWeight: picked || isToday ? '600' : '400',
                    color: picked ? (isToday ? t.onAccent : t.bg) : isToday ? t.danger : weekView || day.startsWith(month) ? t.text : t.muted,
                  }}>{toDate(day).getDate()}</Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 3, height: 5, marginTop: 2 }}>
                  {open.map(c => <View key={c.id} style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: tagColor(c.tag) }} />)}
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
      <ScrollView style={{ flex: 1, borderTopWidth: 1, borderColor: t.line }} contentContainerStyle={{ padding: 16 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <Text role="heading" style={{ flex: 1, fontSize: 18, fontWeight: '700', color: t.text }}>
            {fmt(p.cursor, { weekday: 'long', month: 'long', day: 'numeric' })}
          </Text>
          <Btn label="Add" accessibilityLabel="Add chore on this day" onPress={() => p.onAdd(p.cursor)} />
        </View>
        {chores.length === 0 && <Text style={{ color: t.muted, fontSize: 15 }}>Nothing due.</Text>}
        {chores.map(c => (
          <Row key={c.id} chore={c} day={p.cursor} detail={c.time && showTimes ? fmtTime(c.time) : ''} onOpen={p.onOpen} onToggle={p.onToggle} />
        ))}
      </ScrollView>
    </View>
  );
}
