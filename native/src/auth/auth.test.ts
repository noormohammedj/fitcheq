// Ported from tests/logic.test.mjs: sign-in, loadMe and q, with a fake Supabase client.
import { adminCall, emailFor, errorText, friendly, LOGIN_OFF, loadMe, q, signIn } from './auth';
import { setClient } from '@/lib/supabase';

let signInResult: { error: { message: string } | null }, signInArgs: unknown, session: { user: { id: string } } | null, profile: unknown, signedOut: number, signedOutWith: unknown, userResult: { error: { message?: string; name?: string; status?: number } | null };
const reply = (data: unknown) => { const b: Record<string, unknown> = { select: () => b, eq: () => b, single: () => b, maybeSingle: () => b, then: (ok: (v: unknown) => unknown, no: (e: unknown) => unknown) => Promise.resolve(data).then(ok, no) }; return b; };
let invoke: (name: string, opts: { body: unknown }) => Promise<{ data: unknown; error: unknown }>;

beforeEach(() => {
  signInResult = { error: null }; signInArgs = null; session = null; profile = null; signedOut = 0; signedOutWith = undefined; userResult = { error: null };
  invoke = async () => ({ data: { ok: true }, error: null });
  setClient({
    auth: {
      signInWithPassword: async (a: unknown) => { signInArgs = a; return signInResult; },
      getSession: async () => ({ data: { session } }),
      getUser: async () => userResult,
      signOut: async (o?: unknown) => { signedOut++; signedOutWith = o; },
    },
    from: (t: string) => reply(t === 'fq_profiles' ? { data: profile, error: null } : { data: { id: 'g1', name: 'Prozone' }, error: null }),
    functions: { invoke: (n: string, o: { body: unknown }) => invoke(n, o) },
  });
});
afterAll(() => setClient(null));

test('signIn maps the mobile number to the login email', async () => {
  await signIn('98765 43210', 'secret-pass');
  expect(signInArgs).toEqual({ email: '9876543210@login.fitcheq.inraasolution.com', password: 'secret-pass' });
  expect(emailFor('+91 98765 43210')).toBe('9876543210@login.fitcheq.inraasolution.com');
});

test('signIn gives a friendly message for a wrong password and passes other errors through', async () => {
  signInResult = { error: { message: 'Invalid login credentials' } };
  await expect(signIn('9876543210', 'bad')).rejects.toThrow('Mobile number or password is wrong.');
  signInResult = { error: { message: 'Network down' } };
  await expect(signIn('9876543210', 'bad')).rejects.toThrow('Network down');
});

test('signIn tells a switched-off login so, instead of Supabase’s “User is banned”', async () => {
  signInResult = { error: { message: 'User is banned' } };
  await expect(signIn('9876543210', 'pw')).rejects.toThrow(LOGIN_OFF);
});

describe('loadMe, the check when the app starts', () => {
  const ACTIVE = { id: 'u1', gym_id: 'g1', role: 'member', active: true };
  beforeEach(() => { session = { user: { id: 'u1' } }; profile = ACTIVE; });

  test('nobody is signed in: null, and the server is not asked', async () => {
    session = null;
    expect(await loadMe()).toBeNull(); expect(signedOut).toBe(0);
  });

  test('an active account opens with its profile and gym', async () => {
    profile = { ...ACTIVE, role: 'trainer' };
    const me = await loadMe();
    expect(me!.profile.role).toBe('trainer'); expect(me!.gym.name).toBe('Prozone'); expect(signedOut).toBe(0);
  });

  test('a login the owner switched off in the profile is signed out here, with the switched-off message', async () => {
    profile = { ...ACTIVE, active: false };
    await expect(loadMe()).rejects.toThrow(LOGIN_OFF);
    expect(signedOut).toBe(1); expect(signedOutWith).toEqual({ scope: 'local' });
  });

  test('a removed login (no profile row) is signed out with the same message', async () => {
    profile = null;
    await expect(loadMe()).rejects.toThrow(LOGIN_OFF); expect(signedOut).toBe(1);
  });

  test('the server saying the person is banned or no longer exists signs them out with the message', async () => {
    userResult = { error: { message: 'User is banned', status: 403 } };
    await expect(loadMe()).rejects.toThrow(LOGIN_OFF);
    userResult = { error: { message: 'User from sub claim in JWT does not exist', status: 403 } };
    await expect(loadMe()).rejects.toThrow(LOGIN_OFF);
    expect(signedOut).toBe(2);
  });

  test('an ordinary expired or invalid session just goes back to sign-in, with no message', async () => {
    userResult = { error: { message: 'invalid JWT', status: 401 } };
    expect(await loadMe()).toBeNull(); expect(signedOut).toBe(1);
  });

  test('no connection keeps the saved login and reports the error, so a bad network never signs anyone out', async () => {
    userResult = { error: { message: 'Failed to fetch', name: 'AuthRetryableFetchError', status: 0 } };
    await expect(loadMe()).rejects.toMatchObject({ message: 'Failed to fetch' });
    userResult = { error: { message: 'bad gateway', status: 502 } };
    await expect(loadMe()).rejects.toMatchObject({ message: 'bad gateway' });
    expect(signedOut).toBe(0);
  });
});

test('q returns data and throws the error from a failed call', async () => {
  expect(await q(Promise.resolve({ data: [1, 2], error: null }))).toEqual([1, 2]);
  await expect(q(Promise.resolve({ data: null, error: new Error('boom') }))).rejects.toThrow('boom');
});

test('adminCall returns the function’s reply and reads the error text from a failed call', async () => {
  expect(await adminCall({ action: 'x' })).toEqual({ ok: true });
  invoke = async () => ({ data: null, error: { message: 'generic', context: { json: async () => ({ error: 'Only the gym owner can do this' }) } } });
  await expect(adminCall({ action: 'x' })).rejects.toThrow('Only the gym owner can do this');
  invoke = async () => ({ data: null, error: { message: 'generic' } });
  await expect(adminCall({ action: 'x' })).rejects.toThrow('generic');
  invoke = async () => ({ data: { error: 'Not found' }, error: null });
  await expect(adminCall({ action: 'x' })).rejects.toThrow('Not found');
});

test('friendly and errorText turn technical errors into sentences', () => {
  expect(friendly('JWT expired')).toBe('Your session ended. Please sign in again.');
  expect(friendly('new row violates row-level security policy')).toBe('You don’t have access to do that.');
  expect(friendly('duplicate key value violates unique constraint')).toBe('That already exists.');
  expect(friendly('Enter a name')).toBe('Enter a name');
  expect(errorText(new Error('Enter a name'))).toBe('Enter a name');
  expect(errorText(null)).toBe('Something went wrong. Please try again.');
});
