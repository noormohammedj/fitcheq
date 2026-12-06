// Everything the staff member page reads and writes, ported from vMember() and the sheets in js/staff.js.
import { addDays, key, today } from '@/lib/dates';
import { getClient } from '@/lib/supabase';
import { q, adminCall } from '@/auth/auth';
import type { DetailWorkout, DietLog, MemberDetail, MemberMeal, Payment, People, WeightLog } from './types';

export async function loadMemberDetail(P: People, id: string, isAdmin: boolean): Promise<MemberDetail | null> {
  const m = P.members.find((x) => x.profile_id === id);
  if (!m) return null;
  const sb = getClient(), t = today();
  const [meals, wa, logs, weights, pays] = await Promise.all([
    q<MemberMeal[]>(sb.from('fq_member_meals').select('*').eq('member_id', id).gte('on_date', key(addDays(t, -3))).lte('on_date', key(addDays(t, 10)))),
    q<DetailWorkout[]>(sb.from('fq_workout_assignments').select('*').eq('member_id', id).gte('on_date', key(addDays(t, -13))).lte('on_date', key(addDays(t, 10))).order('on_date').order('created_at')),
    q<DietLog[]>(sb.from('fq_diet_logs').select('*').eq('member_id', id).gte('on_date', key(addDays(t, -13)))),
    q<WeightLog[]>(sb.from('fq_weight_logs').select('*').eq('member_id', id).order('on_date')),
    isAdmin ? q<Payment[]>(sb.from('fq_payments').select('*').eq('member_id', id).order('paid_on', { ascending: false }).limit(10)) : Promise.resolve([] as Payment[]),
  ]);
  return { m, meals, wa, logs, weights, pays };
}

export async function logWeight(gymId: string, memberId: string, by: string, on: string, weight: number) {
  await q(getClient().from('fq_weight_logs').upsert({ gym_id: gymId, member_id: memberId, on_date: on, weight, recorded_by: by }, { onConflict: 'member_id,on_date' }));
}
export interface PaymentInput { amount: number; on: string; until: string; method: string; note: string }
export async function recordPayment(gymId: string, memberId: string, by: string, p: PaymentInput) {
  await q(getClient().from('fq_payments').insert({ gym_id: gymId, member_id: memberId, amount_paise: Math.round(p.amount * 100), paid_on: p.on, period_until: p.until, method: p.method, note: p.note || null, recorded_by: by }));
}
export async function sendPaymentNotice(gymId: string, memberId: string, by: string, overdue: boolean, body: string) {
  await q(getClient().from('fq_notices').insert({ gym_id: gymId, member_id: memberId, kind: 'payment', title: 'Membership payment ' + (overdue ? 'overdue' : 'due'), body, created_by: by }));
}
export const setLoginActive = (userId: string, active: boolean) => adminCall({ action: 'set_active', user_id: userId, active });
export const resetPassword = (userId: string, password: string) => adminCall({ action: 'reset_password', user_id: userId, password });
export const removeUser = (userId: string) => adminCall({ action: 'remove_user', user_id: userId });
