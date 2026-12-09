import { todayISO } from './format';

// ---------------- helpers ----------------
export function taskStatus(task, sub) {
  if (sub?.status === 'Graded') return 'Graded';
  if (sub) return 'Submitted';
  if (task.due_date && task.due_date < todayISO()) return 'Overdue';
  return 'Pending';
}

export const average = (nums) => (nums.length ? Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10 : null);

export const gradeColor = (t) => (t >= 80 ? 'green' : t >= 70 ? 'teal' : t >= 60 ? 'blue' : t >= 50 ? 'indigo' : t >= 40 ? 'orange' : 'red');

export const termKey = (r) => `${r.term} ${r.year}`;

const TERM_ORDER = { 'First Term': 1, 'Second Term': 2, 'Third Term': 3 };

export const sortTerms = (keys) => [...keys].sort((a, b) => {
  const [ta, ya] = [a.replace(/ \d{4}\/\d{4}$/, ''), a.slice(-9)];
  const [tb, yb] = [b.replace(/ \d{4}\/\d{4}$/, ''), b.slice(-9)];
  return ya === yb ? (TERM_ORDER[ta] || 0) - (TERM_ORDER[tb] || 0) : ya.localeCompare(yb);
});

// ---------------- attendance ----------------
export function attendanceSummary(rows) {
  const n = rows.length;
  const c = (s) => rows.filter((r) => r.status === s).length;
  const present = c('Present');
  const late = c('Late');
  return { n, present, late, absent: c('Absent'), excused: c('Excused'), rate: n ? Math.round(((present + late) / n) * 100) : 0 };
}

/** Weekly attendance rates (oldest first) from attendance rows, for sparklines. */
export function weeklyRates(rows) {
  const weeks = {};
  (rows || []).forEach((r) => {
    const d = new Date(`${r.date}T12:00:00`);
    const monday = new Date(d); monday.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    const k = monday.toISOString().slice(0, 10);
    (weeks[k] ||= []).push(r);
  });
  return Object.keys(weeks).sort().map((k) => attendanceSummary(weeks[k]).rate);
}
