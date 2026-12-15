// Small formatting and parsing helpers ported from js/core.js.
export const MEALS = [['breakfast', 'Breakfast', '8:00'], ['midmorning', 'Mid-morning', '11:00'], ['lunch', 'Lunch', '13:30'], ['snack', 'Evening snack', '17:00'], ['dinner', 'Dinner', '20:30']] as const;
export type MealKey = (typeof MEALS)[number][0];

// Indian digit grouping (12,34,567) written out by hand, so the result is the same on every platform
// (Hermes' Intl support differs between Android, iOS and web).
export function inr(paise: number | null | undefined): string {
  const rupees = String(Math.round((paise || 0) / 100));
  const neg = rupees.startsWith('-'), digits = neg ? rupees.slice(1) : rupees;
  const head = digits.slice(0, -3), tail = digits.slice(-3);
  const grouped = head ? head.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + tail : tail;
  return (neg ? '-' : '') + '₹' + grouped;
}

export const phone10 = (p: unknown): string => String(p ?? '').replace(/\D/g, '').slice(-10);
export const initials = (n: unknown): string => String(n || '?').split(/\s+/).map((x) => x[0]).slice(0, 2).join('').toUpperCase();
export const num = (v: unknown): number | null => (v == null || v === '' ? null : Number(v));
// The web form's number boxes only take digits, a point and a minus sign, and have a minimum, a maximum and a step (1: whole numbers only).
export const digits = (text: string): string => text.replace(/[^0-9.-]/g, '');
export function numberProblem(text: string | number, min = -Infinity, max = Infinity, step: 1 | 0.1 = 1): 'range' | 'step' | null {
  if (text === '') return null;                       // whether a box may be left empty is checked by each form
  const v = Number(text);
  if (!Number.isFinite(v) || v < min || v > max) return 'range';
  return Math.abs(v / step - Math.round(v / step)) > 1e-6 ? 'step' : null;
}
export const kg = (v: unknown): string => (v == null ? '—' : Number(v).toFixed(1) + ' kg');
// FIT-132: one way to show an Indian mobile number, "+91 90000 00001", wherever it is stored with or without the country code or spaces
export const phoneDisplay = (p: unknown): string => { const d = phone10(p); return d.length === 10 ? '+91 ' + d.slice(0, 5) + ' ' + d.slice(5) : String(p ?? ''); };
export const telLink = (p: unknown): string => 'tel:+91' + phone10(p);
export const waLink = (phone: unknown, text: string): string => 'https://wa.me/91' + phone10(phone) + '?text=' + encodeURIComponent(text);
// the shared trial logins keep their password and number. NOTE: this pattern stops at 9000000099, so the trial member logins
// (9000000101 and up) are not covered. That is the current behavior of the web app, kept on purpose; see the todo test.
export const isTrialPhone = (p: unknown): boolean => /^90000000\d\d$/.test(String(p || ''));
