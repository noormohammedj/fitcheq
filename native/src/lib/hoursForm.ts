// The opening-hours form: rows of text times in, a schedule out, with the old form's checks and messages. Ported from readHours()
// and the default schedule in vGymProfile() in js/staff.js.
import { WD, WDL } from './dates';
import type { Schedule } from './hours';

export interface HourRow { closed: boolean; a1: string; b1: string; a2: string; b2: string }   // morning a1–b1, evening a2–b2 ("HH:MM", "" = empty)

export const defaultSchedule = (): Schedule => WD.map((_, i) => (i === 6 ? { closed: false, slots: [['06:00', '12:00']] } : { closed: false, slots: [['05:30', '10:30'], ['16:00', '22:00']] }));

export const rowsOf = (sc: Schedule): HourRow[] => sc.map((s) => {
  const a = s.slots[0] || ['', ''], b = s.slots[1] || ['', ''];
  return { closed: s.closed, a1: a[0], b1: a[1], a2: b[0], b2: b[1] };
});

export function readHours(rows: HourRow[]): Schedule {
  return rows.map((r, i) => {
    const slots: [string, string][] = [];
    for (const [a, b] of [[r.a1, r.b1], [r.a2, r.b2]]) {
      if (!a && !b) continue;
      if (!a || !b) throw new Error(WDL[i] + ': fill both the opening and closing time');
      if (b <= a) throw new Error(WDL[i] + ': closing time must be after opening time');
      slots.push([a, b]);
    }
    if (slots.length === 2 && slots[1][0] < slots[0][1]) throw new Error(WDL[i] + ': the evening session overlaps the morning one');
    if (!r.closed && !slots.length) throw new Error(WDL[i] + ': add opening hours or tick Closed');
    return { closed: r.closed, slots: r.closed ? [] : slots };
  });
}

// "Copy Monday to Tuesday–Saturday": rows 1 to 5 become Monday's
export const copyMonday = (rows: HourRow[]): HourRow[] => rows.map((r, i) => (i >= 1 && i <= 5 ? { ...rows[0] } : r));
