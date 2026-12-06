// What the owner's settings screens write: trainers and fee plans. Ported from trainerSheet() and feeSheet() in js/staff.js.
import { adminCall, q } from '@/auth/auth';
import { getClient } from '@/lib/supabase';

export interface TrainerDetails { speciality: string | null; experience_years: number | null; certifications: string | null; slots: string | null; bio: string | null }
export async function createTrainer(input: { full_name: string; phone: string; password: string; details: TrainerDetails }) {
  await adminCall({ action: 'create_user', role: 'trainer', full_name: input.full_name, phone: input.phone, password: input.password, trainer: input.details });
}
export async function saveTrainer(gymId: string, userId: string, details: TrainerDetails, rename?: { full_name: string; phone: string }) {
  if (rename) await adminCall({ action: 'update_user', user_id: userId, full_name: rename.full_name, phone: rename.phone });
  await q(getClient().from('fq_trainers').upsert({ profile_id: userId, gym_id: gymId, ...details }));
}

export interface FeePlanInput { name: string; months: number; fee_paise: number; details: string | null; active: boolean }
export async function saveFeePlan(gymId: string, row: FeePlanInput, id?: string) {
  const full = { gym_id: gymId, ...row };
  if (id) await q(getClient().from('fq_fee_plans').update(full).eq('id', id));
  else await q(getClient().from('fq_fee_plans').insert(full));
}
export const deleteFeePlan = (id: string) => q(getClient().from('fq_fee_plans').delete().eq('id', id));
