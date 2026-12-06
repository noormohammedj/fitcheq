// Date helpers ported from js/core.js. Dates are local-time (the gym's clock); keys look like "2026-12-06".
export const pad = (n: number): string => String(n).padStart(2, '0');
export const key = (d: Date): string => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
export const parse = (k: string): Date => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const today = (): Date => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
export const addDays = (d: Date, n: number): Date => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const dayIdx = (d: Date): number => (d.getDay() + 6) % 7; // 0 = Monday
export const monday = (d: Date): Date => addDays(d, -dayIdx(d));

export const WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
export const WDL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;
export const MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

export const fmt = (d: Date | string, withYear?: boolean): string => {
  const x = typeof d === 'string' ? parse(d) : d;
  return x.getDate() + ' ' + MO[x.getMonth()] + (withYear ? ' ' + x.getFullYear() : '');
};
