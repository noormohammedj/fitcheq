// Small helpers for the diet and workouts tab, ported from exText/exParse and the template picker in js/staff.js.
import type { Exercise } from '@/data/types';
import { key, monday } from '@/lib/dates';

export const exText = (ex: Exercise[] | null | undefined): string => (ex || []).map((e) => e.name + (e.sets ? ' | ' + e.sets : '')).join('\n');
export const exParse = (t: string): Exercise[] => String(t || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => { const [n, ...s] = l.split('|'); return { name: n.trim(), sets: s.join('|').trim() }; });

export interface DietItem { day: number; meal: string; items: string; kcal: number | null; protein_g: number | null }
export interface DietPlan { id: string; week_start: string; diet_type: string; fq_diet_items: DietItem[] }
// the plan for that week and diet, else the latest earlier one, else any (a template with no items is ignored)
export function pickPlan(plans: DietPlan[], type: string, d: Date): DietPlan | undefined {
  const ws = key(monday(d)), ps = plans.filter((p) => p.diet_type === type && p.fq_diet_items.length);
  return ps.find((p) => p.week_start === ws) || ps.find((p) => p.week_start <= ws) || ps[0];
}
