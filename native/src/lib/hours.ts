// Opening-hours helpers ported from js/core.js. A schedule has 7 entries (0 = Monday): { closed, slots: [["05:30","10:30"], ...] }.
import { WD, WDL, dayIdx, pad } from './dates';

export interface DaySchedule { closed: boolean; slots: [string, string][] }
export type Schedule = DaySchedule[];
export interface OpenState { open: boolean; text: string }

export const t12 = (hm: string): string => {
  const [h0, m] = String(hm).split(':').map(Number);
  const ap = h0 >= 12 && h0 < 24 ? 'pm' : 'am', h = h0 % 12 || 12;
  return h + (m ? ':' + pad(m) : '') + ' ' + ap;
};
export const mins = (hm: string): number => { const [h, m] = String(hm).split(':').map(Number); return h * 60 + m; };

export const schedOf = (g: { schedule?: unknown } | null | undefined): Schedule | null =>
  (g && Array.isArray(g.schedule) && g.schedule.length === 7 ? (g.schedule as Schedule) : null);

export const dayHours = (s: DaySchedule | null | undefined): string =>
  (!s || s.closed || !(s.slots || []).length ? 'Closed' : s.slots.map(([a, b]) => t12(a) + '–' + t12(b)).join(', '));

export function hoursSummary(sc: Schedule | null | undefined): string {
  if (!sc) return '';
  const parts: string[] = [];
  let i = 0;
  while (i < 7) {
    let j = i;
    while (j + 1 < 7 && dayHours(sc[j + 1]) === dayHours(sc[i])) j++;
    parts.push((i === j ? WD[i] : WD[i] + '–' + WD[j]) + ' ' + dayHours(sc[i]));
    i = j + 1;
  }
  return parts.join(' · ');
}

export function openState(sc: Schedule | null | undefined, now?: Date): OpenState | null {
  if (!sc) return null;
  const at = now || new Date(), di = dayIdx(at), m = at.getHours() * 60 + at.getMinutes(), s = sc[di];
  if (!s.closed) for (const [a, b] of s.slots || []) if (m >= mins(a) && m < mins(b)) return { open: true, text: 'Open now · closes ' + t12(b) };
  for (let k = 0; k < 8; k++) {
    const d = (di + k) % 7, x = sc[d];
    if (x.closed) continue;
    for (const [a] of x.slots || []) if (k > 0 || mins(a) > m) return { open: false, text: 'Closed now · opens ' + (k === 0 ? 'at ' : k === 1 ? 'tomorrow ' : WDL[d] + ' ') + t12(a) };
  }
  return { open: false, text: 'Closed' };
}
