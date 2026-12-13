// Sign-in, session and admin-function calls, ported from js/core.js (signIn, loadMe, adminCall, q, friendly).
import { CONFIG } from '@/config';
import { phone10 } from '@/lib/format';
import { getClient } from '@/lib/supabase';
import type { Gym, Me, Profile } from '@/data/types';

export const emailFor = (phone: unknown): string => phone10(phone) + '@' + CONFIG.loginDomain;

// shown on the sign-in screen when the owner has switched a login off or removed it
export const LOGIN_OFF = 'Your login has been switched off. Please contact your gym.';

export async function signIn(phone: string, password: string): Promise<void> {
  const { error } = await getClient().auth.signInWithPassword({ email: emailFor(phone), password });
  if (error) throw new Error(/banned/i.test(error.message) ? LOGIN_OFF : /invalid/i.test(error.message) ? 'Mobile number or password is wrong.' : error.message);
}

// unwraps a Supabase call: returns data, or throws the error
// (the rows are typed by the caller: without generated database types, Supabase can't know the shape of a query)
export async function q<T>(p: PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T> {
  const r = await p;
  if (r.error) throw r.error;
  return r.data as T;
}

// "Can't reach the server" is not the same as "this login was switched off": only the first is worth a try again, and the saved session stays.
const cannotReach = (e: { name?: string; status?: number }): boolean => e.name === 'AuthRetryableFetchError' || e.status === 0 || (e.status ?? 0) >= 500;
// the server's answer for a person the owner has switched off (banned) or removed (the user no longer exists)
const switchedOff = (e: { message?: string; status?: number }): boolean => e.status === 403 || /banned|not exist|not found/i.test(e.message ?? '');

// The signed-in person's profile and gym, checked when the app starts. It asks the server (getUser) instead of trusting the saved copy, then reads
// the person's own profile row. null: nobody is signed in. Throws LOGIN_OFF (after signing out on this device) when the owner has switched the login
// off or removed it, and throws the original error when the server can't be reached, so a bad connection never signs anyone out.
export async function loadMe(): Promise<Me | null> {
  const sb = getClient();
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return null;
  const { error } = await sb.auth.getUser();
  if (error) {
    if (cannotReach(error)) throw error;
    await sb.auth.signOut({ scope: 'local' });
    if (switchedOff(error)) throw new Error(LOGIN_OFF);
    return null; // an ordinary expired or invalid session: just ask them to sign in again
  }
  const prof = await q<Profile | null>(sb.from('fq_profiles').select('*').eq('id', session.user.id).maybeSingle());
  if (!prof || !prof.active) { await sb.auth.signOut({ scope: 'local' }); throw new Error(LOGIN_OFF); }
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
