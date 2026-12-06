// Goal maths and body metrics ported from js/core.js.
import { addDays, today } from './dates';
import { num } from './format';

export interface WeightFields { start_weight?: unknown; current_weight?: unknown; target_weight?: unknown; height_cm?: unknown; ideal_weight?: unknown }

export interface GoalStats {
  gain: boolean; moved: number; toGo: number; pct: number; adherence: number;
  monthly: number; eta: Date | null; etaFull: Date | null; fullMonthly: number;
}

// progress towards the target weight, and a projection from how many logged meals were followed
export function goalStats(m: WeightFields, adherence?: number | null): GoalStats | null {
  const s = num(m.start_weight), c = num(m.current_weight), t = num(m.target_weight);
  if (s == null || c == null || t == null || s === t) return null;
  const gain = t > s;
  const moved = gain ? c - s : s - c, span = Math.abs(t - s);
  const pct = Math.max(0, Math.min(100, (moved / span) * 100));
  const toGo = Math.max(0, gain ? t - c : c - t);
  const a = adherence == null ? 0.8 : adherence;
  const weekly = gain ? 0.3 * a - 0.08 * (1 - a) : 0.8 * a - 0.15; // kg per week in the goal direction
  const eta = (w: number): Date | null => (toGo === 0 ? today() : w > 0.02 && toGo / w < 104 ? addDays(today(), Math.round((toGo / w) * 7)) : null);
  const full = gain ? 0.3 : 0.65;
  return { gain, moved, toGo, pct, adherence: a, monthly: (weekly * 30) / 7, eta: eta(weekly), etaFull: eta(full), fullMonthly: (full * 30) / 7 };
}

export interface Ideal { w: number | null; set: boolean; range: { lo: number; hi: number } | null }

// ideal weight: the trainer's figure if set, otherwise the middle of the healthy BMI range for Indian adults (18.5 to 22.9)
export function idealOf(m: WeightFields): Ideal | null {
  const h = num(m.height_cm), hm = h ? h / 100 : null;
  const range = hm ? { lo: Math.round(18.5 * hm * hm), hi: Math.round(22.9 * hm * hm) } : null;
  if (m.ideal_weight != null) return { w: num(m.ideal_weight), set: true, range };
  return hm ? { w: Math.round(21.5 * hm * hm * 10) / 10, set: false, range } : null;
}

export const bmiOf = (m: WeightFields): number | null => {
  const h = num(m.height_cm), w = num(m.current_weight);
  return h && w ? w / (h / 100) ** 2 : null;
};
