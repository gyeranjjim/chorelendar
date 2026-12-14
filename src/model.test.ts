import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as m from './model.ts';

const base: m.Values = { title: 'x', date: '2026-12-11', time: '', list: 'chores', repeat: 'none', notes: '' };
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

test('saving into a hidden list shows it again', () => {
  assert.deepEqual(m.save({ ...m.EMPTY, hidden: ['chores'] }, null, base).hidden, []);
});
