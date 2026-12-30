import { CHECKS, byPriority, makeRecord, toCSV } from './risk.js';

const KEY = 'asm-safety-register-v1';
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...children) => { const n = Object.assign(document.createElement(tag), props); n.append(...children); return n; };
const labels = Object.fromEntries(CHECKS.map(c => [c.id, c.label]));
// Local date, not UTC: early in the morning in Zambia, UTC is still on yesterday.
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };

let records = [];
try { const saved = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(saved)) records = saved; } catch { /* start empty */ }
function save(next) {
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { throw new Error('This browser could not save the record. Export your data and free some space.'); }
  records = next; render();
}

$('checks').append(...CHECKS.map(c => el('fieldset', {}, el('legend', { textContent: c.label }),
  ...[['pass', 'Yes'], ['fail', 'No'], ['na', 'Not applicable']].map(([value, text]) =>
    el('label', {}, el('input', { type: 'radio', name: c.id, value, required: true }), text)))));
$('form').elements.date.value = today();

function render() {
  const items = [...records].sort(byPriority).map(r => el('li', {},
    el('span', { className: `sign ${r.rating.toLowerCase().replace(' ', '-')}`, ariaHidden: 'true', textContent: `${r.score}%` }),
    el('strong', { textContent: r.site }),
    el('p', {}, el('span', { className: 'rating', textContent: r.rating }), `. ${r.followUp < today() ? 'Follow-up overdue since' : 'Follow up by'} ${r.followUp}`),
    el('p', { textContent: [r.district, r.mineral, `inspected ${r.date}`].filter(Boolean).join(', ') }),
    ...(r.failed.length ? [el('p', { textContent: `Not met: ${r.failed.map(id => labels[id] ?? id).join('; ')}` })] : []),
    el('button', { className: 'remove', type: 'button', textContent: 'Delete', ariaLabel: `Delete ${r.site}`, onclick: () => attempt(() => save(records.filter(x => x.id !== r.id))) })));
  $('list').replaceChildren(...(items.length ? items : [el('li', { className: 'none' }, el('p', { textContent: 'No inspections yet. Save one, or add the examples to see how it works.' }))]));
  $('export').disabled = !records.length;
}
function attempt(action) { $('error').textContent = ''; try { action(); return true; } catch (e) { $('error').textContent = e.message; return false; } }

$('form').addEventListener('submit', e => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  const answers = Object.fromEntries(CHECKS.map(c => [c.id, f[c.id]]));
  if (attempt(() => save([...records, makeRecord({ ...f, answers }, crypto.randomUUID())]))) { e.target.reset(); e.target.elements.date.value = today(); }
});
$('sample').addEventListener('click', () => attempt(() => {
  const ok = Object.fromEntries(CHECKS.map(c => [c.id, 'pass']));
  const make = (site, district, mineral, changes) => makeRecord({ site, district, mineral, date: today(), answers: { ...ok, ...changes } }, `example-${site}`);
  const examples = [make('Example Pit A', 'Mumbwa', 'Gold', { support: 'fail', ppe: 'fail' }), make('Example Pit B', 'Lufwanyama', 'Emerald', { water: 'fail', ppe: 'fail', fencing: 'fail' }), make('Example Pit C', 'Mansa', 'Manganese', { firstaid: 'fail' })];
  save([...records.filter(r => !String(r.id).startsWith('example-')), ...examples]);
}));
$('export').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob(['\uFEFF', toCSV([...records].sort(byPriority))], { type: 'text/csv' }));
  el('a', { href: url, download: `asm-inspections-${today()}.csv` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

const showNet = () => { $('net').textContent = navigator.onLine ? '' : 'You are offline. Inspections still save on this device.'; };
addEventListener('online', showNet); addEventListener('offline', showNet); showNet();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
render();
