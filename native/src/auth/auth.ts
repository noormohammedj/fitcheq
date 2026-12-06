// Sign-in, session and admin-function calls, ported from js/core.js (signIn, loadMe, adminCall, q, friendly).
import { CONFIG } from '@/config';
import { phone10 } from '@/lib/format';
import { getClient } from '@/lib/supabase';
import type { Gym, Me, Profile } from '@/data/types';

export const emailFor = (phone: unknown): string => phone10(phone) + '@' + CONFIG.loginDomain;

export async function signIn(phone: string, password: string): Promise<void> {
  const { error } = await getClient().auth.signInWithPassword({ email: emailFor(phone), password });
  if (error) throw new Error(/invalid/i.test(error.message) ? 'Mobile number or password is wrong.' : error.message);
}

// unwraps a Supabase call: returns data, or throws the error
// (the rows are typed by the caller: without generated database types, Supabase can't know the shape of a query)
export async function q<T>(p: PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T> {
  const r = await p;
  if (r.error) throw r.error;
  return r.data as T;
}

// the signed-in person's profile and gym; null when signed out or when the account is switched off
export async function loadMe(): Promise<Me | null> {
  const sb = getClient();
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return null;
  const prof = await q<Profile | null>(sb.from('fq_profiles').select('*').eq('id', session.user.id).maybeSingle());
  if (!prof || !prof.active) { await sb.auth.signOut(); return null; }
  const gym = await q<Gym>(sb.from('fq_gyms').select('*').eq('id', prof.gym_id).single());
  return { user: session.user, profile: prof, gym };
}

// calls the owner-only fitcheq-admin-users function (create, edit, remove, switch on or off, reset password)
export async function adminCall<T = Record<string, unknown>>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await getClient().functions.invoke('fitcheq-admin-users', { body });
  if (error) {
    let msg = error.message;
    try { const j = await (error as { context?: { json(): Promise<{ error?: string }> } }).context?.json(); msg = j?.error || msg; } catch { /* keep the generic message */ }
    throw new Error(msg);
  }
  if (data && (data as { error?: string }).error) throw new Error((data as { error: string }).error);
  return data as T;
}

// turns a technical error into a sentence for the screen
export const friendly = (m: string): string =>
  /JWT|session|token/i.test(m) ? 'Your session ended. Please sign in again.'
    : /violates row-level|permission/i.test(m) ? 'You don’t have access to do that.'
      : /duplicate key/i.test(m) ? 'That already exists.'
        : m;

export const errorText = (e: unknown): string => (e && typeof e === 'object' && 'message' in e && (e as { message?: string }).message ? friendly(String((e as { message: string }).message)) : 'Something went wrong. Please try again.');
