import test from 'node:test';
import assert from 'node:assert/strict';
import { CHECKS, assess, byPriority, followUpDate, makeRecord, toCSV } from '../src/risk.js';

const all = (value, changes = {}) => ({ ...Object.fromEntries(CHECKS.map(c => [c.id, value])), ...changes });

test('a clean site is low risk', () => assert.deepEqual(assess(all('pass')), { score: 0, rating: 'Low', failed: [] }));
test('one critical failure stops work, whatever the score', () => {
  const r = assess(all('pass', { air: 'fail' }));
  assert.equal(r.rating, 'Stop work');
  assert.equal(r.score, 15);
});
test('items that do not apply are left out of the score', () => {
  assert.equal(assess(all('na', { ppe: 'fail', firstaid: 'pass' })).score, 60);
});
test('an unanswered check is an error, not a pass', () => {
  const answers = all('pass'); delete answers.water;
  assert.throws(() => assess(answers), /water/);
});
test('follow-up dates cross month and year ends', () => {
  assert.equal(followUpDate('2026-12-31', 'Stop work'), '2027-01-01');
  assert.equal(followUpDate('2027-02-25', 'High'), '2027-03-04');
});
test('the most urgent site is listed first', () => {
  const make = (site, changes) => makeRecord({ site, date: '2026-12-01', answers: all('pass', changes) }, site);
  const list = [make('low', {}), make('stop', { air: 'fail' }), make('medium', { water: 'fail', ppe: 'fail' })];
  assert.deepEqual(list.sort(byPriority).map(r => r.site), ['stop', 'medium', 'low']);
});
test('CSV export quotes commas and defuses formulas', () => {
  const r = makeRecord({ site: '=1+1', district: 'Mumbwa, Central', mineral: 'Gold', date: '2026-12-01', answers: all('pass') }, 1);
  assert.match(toCSV([r]), /'=1\+1,"Mumbwa, Central",Gold/);
});
test('a record needs a name and a date', () => {
  assert.throws(() => makeRecord({ site: ' ', date: '2026-12-01', answers: all('pass') }, 1), /site name/);
  assert.throws(() => makeRecord({ site: 'A', date: '', answers: all('pass') }, 1), /date/);
});
