// The checklist and weights are illustrative. A real programme would set them with
// mine-safety inspectors. Critical items force a "stop work" rating when they fail.
export const CHECKS = [
  { id: 'support', label: 'Pit walls and shafts are supported or safely sloped', weight: 5, critical: true },
  { id: 'air', label: 'Underground workings have fresh air', weight: 5, critical: true },
  { id: 'children', label: 'No children are working on site', weight: 5, critical: true },
  { id: 'water', label: 'Workings are drained and free of flooding', weight: 4 },
  { id: 'mercury', label: 'No mercury or cyanide is handled without controls', weight: 4 },
  { id: 'explosives', label: 'Explosives are absent, or stored and used by licensed people', weight: 4 },
  { id: 'ppe', label: 'Workers wear helmets, boots and gloves', weight: 3 },
  { id: 'firstaid', label: 'A first-aid kit and a way to call for help are on site', weight: 2 },
  { id: 'fencing', label: 'Open and abandoned pits are fenced or filled', weight: 2 },
];
export const ANSWERS = ['pass', 'fail', 'na'];

// Score = failed weight ÷ applicable weight, as a percentage.
export function assess(answers) {
  const missing = CHECKS.filter(c => !ANSWERS.includes(answers[c.id])).map(c => c.id);
  if (missing.length) throw new Error(`Unanswered: ${missing.join(', ')}`);
  const applicable = CHECKS.filter(c => answers[c.id] !== 'na');
  const failed = applicable.filter(c => answers[c.id] === 'fail');
  const sum = list => list.reduce((total, c) => total + c.weight, 0);
  const score = applicable.length ? Math.round((100 * sum(failed)) / sum(applicable)) : 0;
  const rating = failed.some(c => c.critical) ? 'Stop work' : score >= 40 ? 'High' : score >= 15 ? 'Medium' : 'Low';
  return { score, rating, failed: failed.map(c => c.id) };
}

const DAYS = { 'Stop work': 1, High: 7, Medium: 30, Low: 90 };
export function followUpDate(inspectedOn, rating) {
  const d = new Date(`${inspectedOn}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + DAYS[rating]);
  return d.toISOString().slice(0, 10);
}

const ORDER = ['Stop work', 'High', 'Medium', 'Low'];
export const byPriority = (a, b) =>
  ORDER.indexOf(a.rating) - ORDER.indexOf(b.rating) || b.score - a.score || a.followUp.localeCompare(b.followUp);

export function makeRecord({ site, district, mineral, date, answers }, id) {
  if (!site?.trim()) throw new Error('Enter a site name.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? '') || Number.isNaN(Date.parse(date))) throw new Error('Enter the inspection date.');
  const result = assess(answers);
  return { id, site: site.trim(), district: (district ?? '').trim(), mineral, date, answers, ...result, followUp: followUpDate(date, result.rating) };
}

// Spreadsheet apps run cells that start with = + - @ as formulas, so those get a leading quote.
const cell = value => {
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};
export function toCSV(records) {
  const head = ['site', 'district', 'mineral', 'date', 'rating', 'score', 'follow_up', 'failed_checks'];
  return [head, ...records.map(r => [r.site, r.district, r.mineral, r.date, r.rating, r.score, r.followUp, r.failed.join('; ')])]
    .map(row => row.map(cell).join(',')).join('\r\n');
}
