import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as m from './model.ts';

const base: m.Values = { title: 'x', date: '2026-12-11', time: '', tag: null, repeat: 'none', notes: '' };
const make = (v: Partial<m.Values>) => m.save(m.EMPTY, null, { ...base, ...v });

test('monthly on the 31st uses the last day of shorter months', () => {
  const c = make({ date: '2026-10-31', repeat: 'monthly' }).chores[0];
  assert.ok(m.occursOn(c, '2026-11-30'));
  assert.ok(m.occursOn(c, '2026-12-31'));
  assert.ok(!m.occursOn(c, '2026-12-30'));
});

test('weekly and every-2-weeks repeats', () => {
  const w = make({ repeat: 'weekly' }).chores[0];
  const b = make({ repeat: 'biweekly' }).chores[0];
  assert.ok(m.occursOn(w, '2027-03-19')); // across a daylight saving change
  assert.ok(!m.occursOn(w, '2026-12-04'));
  assert.ok(!m.occursOn(b, '2026-12-18'));
  assert.ok(m.occursOn(b, '2026-12-25'));
});

test('checking off one day of a repeat leaves the others open', () => {
  let d = make({ repeat: 'daily' });
  d = m.toggle(d, d.chores[0].id, '2026-12-12');
  assert.ok(m.isDone(d.chores[0], '2026-12-12'));
  assert.ok(!m.isDone(d.chores[0], '2026-12-13'));
});

test('moving one day of a repeat splits it off', () => {
  let d = make({ repeat: 'weekly' });
  d = m.move(d, d.chores[0].id, '2026-12-18', '2026-12-19');
  assert.ok(!m.occursOn(d.chores[0], '2026-12-18'));
  assert.ok(m.occursOn(d.chores[0], '2026-12-25'));
  assert.equal(d.chores[1].date, '2026-12-19');
  assert.equal(d.chores[1].repeat, 'none');
});

test('deleting one day, then that day onward', () => {
  let d = make({ repeat: 'daily' });
  d = m.remove(d, d.chores[0], '2026-12-13');
  d = m.removeFuture(d, d.chores[0], '2026-12-15');
  assert.deepEqual(
    m.daysFrom('2026-12-11', 6).filter(k => m.occursOn(d.chores[0], k)),
    ['2026-12-11', '2026-12-12', '2026-12-14']);
  assert.equal(m.removeFuture(d, d.chores[0], '2026-12-11').chores.length, 0);
});

test('removing the date keeps the done state', () => {
  let d = make({});
  d = m.toggle(d, d.chores[0].id, base.date);
  d = m.save(d, d.chores[0].id, { ...base, date: null });
  assert.ok(m.isDone(d.chores[0], null));
  assert.equal(m.clearDone(d).chores.length, 0);
});

test('overdue shows the latest missed day only', () => {
  const c = make({ date: '2026-11-06', repeat: 'weekly' }).chores[0];
  assert.equal(m.overdueSince(c, '2026-12-09'), '2026-12-04');
  assert.equal(m.overdueSince(c, '2026-12-11'), null); // due again today
});


test('chores saved before 0.2 lose their old list and start untagged', () => {
  const old = { chores: [{ id: 'a', title: 'x', date: null, time: '', list: 'errands', repeat: 'none', notes: '', done: [], skip: [], until: null }], hidden: ['errands'], view: 'week' };
  const d = m.upgrade(old);
  assert.equal(d.chores[0].tag, null);
  assert.ok(!('list' in d.chores[0]));
  assert.deepEqual(d.hidden, []);
  assert.deepEqual(d.tags, []);
  assert.equal(d.view, 'week');
  assert.equal(d.settings.showTimes, true);
  assert.deepEqual(m.upgrade(null), m.EMPTY);
});

test('adding tags: names are trimmed and unique, ignoring case', () => {
  const r = m.addTag(m.EMPTY, '  Kitchen   duties ', 'green');
  assert.ok('tag' in r);
  assert.equal(r.tag.name, 'Kitchen duties');
  assert.ok('error' in m.addTag(r.data, 'kitchen DUTIES', 'blue'));
  assert.ok('error' in m.addTag(r.data, '   ', 'blue'));
  assert.equal(m.tagColor(r.data, r.tag.id), m.TAG_COLORS.green.color);
  assert.equal(m.tagColor(r.data, null), m.UNTAGGED_COLOR);
});

test('hiding a tag hides its chores but never untagged ones', () => {
  const r = m.addTag(m.EMPTY, 'Garden', 'green');
  assert.ok('tag' in r);
  let d = m.save(r.data, null, { ...base, tag: r.tag.id });
  d = m.save(d, null, { ...base, title: 'loose' });
  d = { ...d, hidden: [r.tag.id] };
  assert.deepEqual(m.visible(d).map(c => c.title), ['loose']);
  assert.deepEqual(m.save(d, null, { ...base, tag: r.tag.id }).hidden, []); // saving into it shows it again
});

test('editing and deleting tags', () => {
  const a = m.addTag(m.EMPTY, 'Garden', 'green');
  assert.ok('tag' in a);
  const b = m.addTag(a.data, 'Kitchen', 'red');
  assert.ok('tag' in b);
  let d = m.save(b.data, null, { ...base, tag: a.tag.id });
  d = { ...d, hidden: [a.tag.id] };
  assert.ok('error' in m.editTag(d, a.tag.id, 'KITCHEN', 'green'));
  const e = m.editTag(d, a.tag.id, ' garden  beds ', 'teal'); // renaming to itself in other case is fine too
  assert.ok('data' in e);
  assert.deepEqual(e.data.tags[0], { id: a.tag.id, name: 'garden beds', color: 'teal' });
  assert.ok('data' in m.editTag(d, a.tag.id, 'GARDEN', 'green'));
  assert.equal(m.tagUses(d, a.tag.id), 1);
  const gone = m.deleteTag(d, a.tag.id);
  assert.deepEqual(gone.tags.map(t => t.name), ['Kitchen']);
  assert.equal(gone.chores[0].tag, null); // chore kept, untagged
  assert.deepEqual(gone.hidden, []);
});
