// Chore data and date rules. No UI or platform code, so every app shares it.

/** Colors a tag can have. Muted mid-tones, so they show on light and dark themes and under a white tick. */
export const TAG_COLORS = {
  red: { name: 'Red', color: '#b8615b' },
  orange: { name: 'Orange', color: '#b87548' },
  yellow: { name: 'Yellow', color: '#9a803a' },
  green: { name: 'Green', color: '#5f8f66' },
  teal: { name: 'Teal', color: '#4c8a84' },
  blue: { name: 'Blue', color: '#5a7fa6' },
  indigo: { name: 'Indigo', color: '#6a6ca3' },
  purple: { name: 'Purple', color: '#86689f' },
  pink: { name: 'Pink', color: '#a8657f' },
  brown: { name: 'Brown', color: '#8a6c55' },
};
export type TagColor = keyof typeof TAG_COLORS;
export const TAG_COLOR_IDS = Object.keys(TAG_COLORS) as TagColor[];
/** Used for chores without a tag. */
export const UNTAGGED_COLOR = '#8e8e93';

export interface Tag {
  id: string;
  name: string;
  color: TagColor;
}

export const REPEATS = {
  none: 'Never',
  daily: 'Every day',
  weekdays: 'Weekdays',
  weekly: 'Every week',
  biweekly: 'Every 2 weeks',
  monthly: 'Every month',
};
export type Repeat = keyof typeof REPEATS;

/** A day as 'YYYY-MM-DD'. These sort correctly as plain strings. */
export type Day = string;

export interface Values {
  title: string;
  date: Day | null;
  time: string; // 'HH:MM', or '' for none
  tag: string | null; // a Tag id
  repeat: Repeat;
  notes: string;
}
export interface Chore extends Values {
  id: string;
  done: string[]; // days completed, or ANY for a chore with no date
  skip: Day[]; // days removed from a repeating chore
  until: Day | null; // last day of a repeating chore
}
export interface Settings {
  appearance: 'system' | 'light' | 'dark';
  lightTheme: string;
  darkTheme: string;
  accent: string;
  showTimes: boolean; // off: chores are logged by date only
}
export const DEFAULT_SETTINGS: Settings = { appearance: 'system', lightTheme: 'classic', darkTheme: 'classic', accent: 'red', showTimes: true };

export interface Data {
  chores: Chore[];
  tags: Tag[];
  hidden: string[]; // tag ids whose chores are hidden
  view: 'month' | 'week';
  settings: Settings;
}

export const EMPTY: Data = { chores: [], tags: [], hidden: [], view: 'month', settings: DEFAULT_SETTINGS };

/**
 * Turns whatever was saved, by any version of the app, into current data.
 * Before 0.2, chores had a fixed list (chores, errands, personal) instead of a tag.
 * Those lists are gone, so those chores start untagged.
 */
export function upgrade(saved: unknown): Data {
  type Saved = Omit<Partial<Data>, 'chores'> & { chores?: (Partial<Chore> & { list?: string })[] };
  const s = (saved ?? {}) as Saved;
  const tags = Array.isArray(s.tags) ? s.tags : [];
  const tagIds = new Set(tags.map(t => t.id));
  const chores = (Array.isArray(s.chores) ? s.chores : []).map(({ list: _old, ...c }) => ({
    ...c,
    tag: c.tag && tagIds.has(c.tag) ? c.tag : null,
  }) as Chore);
  return {
    ...EMPTY,
    ...s,
    chores,
    tags,
    hidden: (Array.isArray(s.hidden) ? s.hidden : []).filter(id => tagIds.has(id)),
    settings: { ...DEFAULT_SETTINGS, ...s.settings },
  };
}
const ANY = 'any';
const LOCALE = 'en-US';

/* ---------- Dates ---------- */
const pad = (n: number) => String(n).padStart(2, '0');
export const toKey = (d: Date): Day => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const toTime = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
export const toDate = (key: Day) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (key: Day, n: number): Day => {
  const d = toDate(key);
  d.setDate(d.getDate() + n);
  return toKey(d);
};
/** The first of the month, n months away. */
export const addMonths = (key: Day, n: number): Day => {
  const d = toDate(key);
  return toKey(new Date(d.getFullYear(), d.getMonth() + n, 1));
};
export const startOfWeek = (key: Day) => addDays(key, -toDate(key).getDay());
export const daysFrom = (start: Day, count: number) => Array.from({ length: count }, (_, i) => addDays(start, i));
/** Every day in the month's grid, in whole weeks. */
export const monthDays = (key: Day) => {
  const d = toDate(key);
  const first = new Date(d.getFullYear(), d.getMonth(), 1);
  const length = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return daysFrom(startOfWeek(toKey(first)), Math.ceil((first.getDay() + length) / 7) * 7);
};
const daysBetween = (a: Day, b: Day) => Math.round((toDate(b).getTime() - toDate(a).getTime()) / 864e5);
export const fmt = (key: Day, opts: Intl.DateTimeFormatOptions) => toDate(key).toLocaleDateString(LOCALE, opts);
export const fmtTime = (t: string) =>
  new Date(`2000-01-01T${t}:00`).toLocaleTimeString(LOCALE, { hour: 'numeric', minute: '2-digit' }).replace(':00', '');

/* ---------- Reading ---------- */
export const isDone = (c: Chore, day: Day | null) => c.done.includes(day ?? ANY);
export const isHidden = (d: Data, c: Chore) => !!c.tag && d.hidden.includes(c.tag); // untagged chores always show
export const visible = (d: Data) => d.chores.filter(c => !isHidden(d, c));
export const findTag = (d: Data, id: string | null) => (id ? d.tags.find(t => t.id === id) : undefined);
export const tagColor = (d: Data, id: string | null) => { const tag = findTag(d, id); return tag ? TAG_COLORS[tag.color].color : UNTAGGED_COLOR; };
export const byTime = (a: Chore, b: Chore) => a.time.localeCompare(b.time);
export const choresOn = (d: Data, day: Day) => visible(d).filter(c => occursOn(c, day)).sort(byTime);

export function occursOn(c: Chore, day: Day): boolean {
  if (!c.date || day < c.date) return false;
  if (c.repeat === 'none') return day === c.date;
  if ((c.until && day > c.until) || c.skip.includes(day)) return false;
  const d = toDate(day);
  switch (c.repeat) {
    case 'daily': return true;
    case 'weekdays': return d.getDay() > 0 && d.getDay() < 6;
    case 'weekly': return daysBetween(c.date, day) % 7 === 0;
    case 'biweekly': return daysBetween(c.date, day) % 14 === 0;
    case 'monthly': { // the 31st falls back to the last day of shorter months
      const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      return d.getDate() === Math.min(toDate(c.date).getDate(), last);
    }
  }
}

/**
 * The day a chore is overdue from, or null. A repeating chore only reports its
 * latest missed day, so a neglected daily chore doesn't flood the list.
 */
export function overdueSince(c: Chore, today: Day): Day | null {
  if (!c.date || c.date >= today) return null;
  if (c.repeat === 'none') return isDone(c, c.date) ? null : c.date;
  if (occursOn(c, today)) return null;
  for (let i = 1; i <= 62; i++) {
    const day = addDays(today, -i);
    if (occursOn(c, day)) return isDone(c, day) ? null : day;
  }
  return null;
}

export interface Entry { chore: Chore; day: Day | null }

export function todoSections(d: Data, today: Day) {
  const all = visible(d);
  const overdue: Entry[] = [];
  for (const chore of all) {
    const day = overdueSince(chore, today);
    if (day) overdue.push({ chore, day });
  }
  overdue.sort((a, b) => a.day!.localeCompare(b.day!));

  const openFirst = (a: Entry, b: Entry) => Number(isDone(a.chore, a.day)) - Number(isDone(b.chore, b.day));
  const todays = choresOn(d, today).map(chore => ({ chore, day: today })).sort(openFirst);

  const soon: Entry[] = [];
  for (const day of daysFrom(addDays(today, 1), 7))
    for (const chore of choresOn(d, day))
      if (!soon.some(e => e.chore === chore)) soon.push({ chore, day }); // a repeat is listed once

  const anytime: Entry[] = all.filter(c => !c.date).map(chore => ({ chore, day: null })).sort(openFirst);
  return { overdue, today: todays, soon, anytime };
}

/* ---------- Changing (each returns new data) ---------- */
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const edit = (d: Data, id: string, change: (c: Chore) => Partial<Chore>): Data =>
  ({ ...d, chores: d.chores.map(c => (c.id === id ? { ...c, ...change(c) } : c)) });

const cleanName = (name: string) => name.trim().replace(/\s+/g, ' ');
/** Why a tag name can't be used, or '' if it can. `except` is the tag being renamed. */
function nameProblem(d: Data, name: string, except?: string) {
  if (!name) return 'Give the tag a name.';
  if (d.tags.some(t => t.id !== except && t.name.toLowerCase() === name.toLowerCase())) return `There's already a tag called "${name}".`;
  return '';
}

/** Adds a tag and returns it with the new data. Names are unique, ignoring case. */
export function addTag(d: Data, name: string, color: TagColor): { data: Data; tag: Tag } | { error: string } {
  const clean = cleanName(name);
  const error = nameProblem(d, clean);
  if (error) return { error };
  const tag: Tag = { id: newId(), name: clean, color };
  return { data: { ...d, tags: [...d.tags, tag] }, tag };
}

/** Renames or recolors a tag. Its chores keep it. */
export function editTag(d: Data, id: string, name: string, color: TagColor): { data: Data } | { error: string } {
  const clean = cleanName(name);
  const error = nameProblem(d, clean, id);
  if (error) return { error };
  return { data: { ...d, tags: d.tags.map(t => (t.id === id ? { ...t, name: clean, color } : t)) } };
}

/** Deletes a tag. Its chores are kept and become untagged. */
export const deleteTag = (d: Data, id: string): Data => ({
  ...d,
  tags: d.tags.filter(t => t.id !== id),
  hidden: d.hidden.filter(x => x !== id),
  chores: d.chores.map(c => (c.tag === id ? { ...c, tag: null } : c)),
});

export const tagUses = (d: Data, id: string) => d.chores.filter(c => c.tag === id).length;

export function toggle(d: Data, id: string, day: Day | null): Data {
  const k = day ?? ANY;
  return edit(d, id, c => ({ done: c.done.includes(k) ? c.done.filter(x => x !== k) : [...c.done, k] }));
}

export function save(d: Data, id: string | null, input: Values): Data {
  const v: Values = input.date ? input : { ...input, time: '', repeat: 'none' };
  const hidden = d.hidden.filter(x => x !== v.tag); // never save into a tag you can't see
  const old = id ? d.chores.find(c => c.id === id) : undefined;
  if (!old) return { ...d, hidden, chores: [...d.chores, { ...v, id: newId(), done: [], skip: [], until: null }] };
  let history: Partial<Chore> = {};
  if (v.repeat === 'none') history = { done: isDone(old, old.date) ? [v.date ?? ANY] : [], skip: [], until: null };
  else if (old.repeat === 'none') history = { done: isDone(old, old.date) ? [v.date!] : [] };
  return edit({ ...d, hidden }, old.id, () => ({ ...v, ...history }));
}

/** Moving one day of a repeating chore splits that day off as its own chore. */
export function move(d: Data, id: string, from: Day | null, to: Day | null): Data {
  const c = d.chores.find(x => x.id === id);
  if (!c || from === to) return d;
  const done = isDone(c, from) ? [to ?? ANY] : [];
  if (c.repeat === 'none') return edit(d, id, () => ({ date: to, done, time: to ? c.time : '' }));
  if (!from || !to) return d;
  const next = edit(d, id, x => ({ skip: [...x.skip, from] }));
  return { ...next, chores: [...next.chores, { ...c, id: newId(), date: to, repeat: 'none', done, skip: [], until: null }] };
}

const drop = (d: Data, id: string): Data => ({ ...d, chores: d.chores.filter(c => c.id !== id) });

/** Deletes a one-off chore, or just the given day of a repeating one. */
export function remove(d: Data, c: Chore, day: Day | null): Data {
  return c.repeat === 'none' || !day ? drop(d, c.id) : edit(d, c.id, x => ({ skip: [...x.skip, day] }));
}
export function removeFuture(d: Data, c: Chore, day: Day): Data {
  return day <= c.date! ? drop(d, c.id) : edit(d, c.id, () => ({ until: addDays(day, -1) }));
}
export const clearDone = (d: Data): Data =>
  ({ ...d, chores: d.chores.filter(c => c.date || !isDone(c, null) || isHidden(d, c)) });
