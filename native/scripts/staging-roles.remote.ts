/**
 * @jest-environment node
 */
// FIT-146: what a trainer and a member are refused on STAGING, tried with their real logins, and what the owner is still allowed (the control, so
// a refusal is not just a broken request). Every write that should be refused is a no-op if it were allowed (same values, or a probe row that is
// removed again), and the admin function is called with an id that does not exist, so a gap in a rule can not change real data. Never run against prod.
//   npm run staging:roles          needs ../.secrets/staging.env and ../.secrets/staging.trial-logins.md
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { loadMe, signIn } from '@/auth/auth';
import type { Me } from '@/data/types';
import { setClient } from '@/lib/supabase';
import { send } from './nodeFetch';

const PROD_REF = 'yyrxjsqhmfoncunjurga';
const fs = jest.requireActual('node:fs') as { readFileSync(p: string, e: string): string };
const secrets = (name: string) => fs.readFileSync(expect.getState().testPath!.replace(/native\/scripts\/[^/]+$/, '.secrets/' + name), 'utf8');
const env = Object.fromEntries(secrets('staging.env').split('\n').map((l) => l.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/)).filter((m): m is RegExpMatchArray => !!m).map((m) => [m[1], m[2]]));
const URL_ = env.SUPABASE_URL ?? '', ANON = env.SUPABASE_ANON_KEY ?? '';
if (!URL_ || !ANON || URL_.includes(PROD_REF) || env.SUPABASE_PROJECT_REF === PROD_REF) throw new Error('.secrets/staging.env must name the STAGING project, never prod');
const ORIGIN = new URL(URL_).origin;

const guarded: typeof fetch = async (input, init) => {
  const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
  if (url.origin !== ORIGIN) throw new Error('Refused: only the staging project may be contacted, not ' + url.origin);
  return send(url, init);
};
const testRunnerFetch = globalThis.fetch;
beforeAll(() => { globalThis.fetch = guarded; process.stdout.write('Target project: ' + ORIGIN + '\n'); });
afterAll(async () => { for (const s of sessions.values()) await s.sb.auth.signOut({ scope: 'local' }); globalThis.fetch = testRunnerFetch; setClient(null); });

const client = () => createClient(URL_, ANON, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }, global: { fetch: guarded } });
const PHONES = { owner: '9000000001', trainer: '9000000011', member: '9000000101' } as const;
const passwordOf = (mobile: string) => secrets('staging.trial-logins.md').split('\n').map((l) => l.split('|').map((c) => c.trim())).find((c) => c[3] === mobile)![4];
const sessions = new Map<string, { sb: SupabaseClient; me: Me }>();
// act as this role from now on (signs in the first time)
async function as(role: keyof typeof PHONES) {
  let s = sessions.get(role);
  if (!s) {
    const sb = client(); setClient(sb);
    await signIn(PHONES[role], passwordOf(PHONES[role]));
    s = { sb, me: (await loadMe())! }; sessions.set(role, s);
  }
  setClient(s.sb);
  return { ...s, gym: s.me.profile.gym_id, uid: s.me.user.id };
}

const FAKE_USER = '00000000-0000-4000-8000-000000000146';
type Row = Record<string, unknown>;
const ROLES = ['trainer', 'member'] as const;
const report: string[] = [];
const note = (role: string, what: string, outcome: string) => report.push(`${role.padEnd(8)} ${what.padEnd(44)} ${outcome}`);
afterAll(async () => {
  if (madePlan) await (await as('owner')).sb.from('fq_fee_plans').delete().eq('id', madePlan);
  process.stdout.write('\nFIT-146 STAGING ROLE CHECK\n' + report.join('\n') + '\n'); });

test('refuses to contact any other project', async () => {
  await expect(guarded('https://' + PROD_REF + '.supabase.co/rest/v1/fq_gyms')).rejects.toThrow('only the staging project');
});

// the rows to try no-op updates on (read as the owner, so the check has something to aim at)
let gym: Row, facility: Row, plan: Row, trainer: Row, otherMember: Row, madePlan = '';
beforeAll(async () => {
  const o = await as('owner');
  gym = (await o.sb.from('fq_gyms').select('*').eq('id', o.gym).single()).data!;
  facility = (await o.sb.from('fq_facilities').select('*').limit(1).single()).data!;
  let p = (await o.sb.from('fq_fee_plans').select('*').limit(1).maybeSingle()).data;
  if (!p) { p = (await o.sb.from('fq_fee_plans').insert({ gym_id: o.gym, name: 'FIT-146 control plan', months: 1, fee_paise: 100 }).select().single()).data!; madePlan = p.id as string; } // removed again in afterAll
  plan = p;
  trainer = (await o.sb.from('fq_trainers').select('*').limit(1).single()).data!;
  otherMember = (await o.sb.from('fq_members').select('*').neq('profile_id', (await as('member')).uid).limit(1).single()).data!;
  await as('owner');
});

// a no-op update that is allowed returns the row; one that is refused returns nothing (row security hides it) or an error
const noop = async (role: 'owner' | 'trainer' | 'member', table: string, row: Row, key: string, cols: string[]) => {
  const s = await as(role);
  const { data, error } = await s.sb.from(table).update(Object.fromEntries(cols.map((c) => [c, row[c]]))).eq(key, row[key] as string).select();
  return { changed: (data?.length ?? 0) > 0, error: error?.message ?? null };
};

describe('owner pages: writes (the owner may, a trainer and a member may not)', () => {
  const cases: [string, string, () => Row, string, string[]][] = [
    ['edit gym and hours', 'fq_gyms', () => gym, 'id', ['name', 'hours']],
    ['edit a facility', 'fq_facilities', () => facility, 'id', ['name', 'quantity']],
    ['edit a fee plan', 'fq_fee_plans', () => plan, 'id', ['name', 'fee_paise']],
    ['edit a trainer’s profile', 'fq_trainers', () => trainer, 'profile_id', ['speciality', 'slots']],
  ];
  test.each(cases)('owner can %s (control)', async (what, table, row, key, cols) => {
    const r = await noop('owner', table, row(), key, cols);
    note('owner', what, r.changed ? 'ALLOWED (as expected)' : 'REFUSED (unexpected) ' + r.error);
    expect(r.changed).toBe(true);
  });
  for (const role of ROLES) {
    test.each(cases)(role + ' can not %s', async (what, table, row, key, cols) => {
      const r = await noop(role, table, row(), key, cols);
      note(role, what, r.changed ? 'ALLOWED (WRONG)' : 'REFUSED');
      expect(r.changed).toBe(false);
    });
  }
  for (const role of ROLES) {
    test(role + ' can not add a fee plan, a facility or a payment', async () => {
      const s = await as(role), o = await as('owner');
      const probes: [string, string, Row][] = [
        ['add a fee plan', 'fq_fee_plans', { gym_id: s.gym, name: 'FIT-146 probe', months: 1, fee_paise: 100 }],
        ['add a facility', 'fq_facilities', { gym_id: s.gym, name: 'FIT-146 probe', quantity: 1 }],
        ['record a payment', 'fq_payments', { gym_id: s.gym, member_id: otherMember.profile_id, amount_paise: 100, period_until: '2099-01-01', note: 'FIT-146 probe' }],
      ];
      for (const [what, table, row] of probes) {
        await as(role);
        const { data, error } = await s.sb.from(table).insert(row).select();
        note(role, what, error ? 'REFUSED' : 'ALLOWED (WRONG)');
        if (data?.length) await o.sb.from(table).delete().in('id', data.map((d: Row) => d.id as string)); // never leave a probe row behind
        expect(error).not.toBeNull();
      }
    });
  }
});

describe('owner pages: data a trainer and a member must not read', () => {
  test('owner reads payments (control)', async () => {
    const o = await as('owner');
    const { count } = await o.sb.from('fq_payments').select('id', { count: 'exact', head: true });
    note('owner', 'read all payments', (count ?? 0) + ' rows');
  });
  test('trainer reads no payments', async () => {
    const t = await as('trainer');
    const { data } = await t.sb.from('fq_payments').select('id');
    note('trainer', 'read payments', (data?.length ?? 0) + ' rows');
    expect(data ?? []).toHaveLength(0);
  });
  test('member reads only their own payments, and only their own member row', async () => {
    const m = await as('member');
    const pay = (await m.sb.from('fq_payments').select('member_id')).data ?? [];
    const mem = (await m.sb.from('fq_members').select('profile_id')).data ?? [];
    note('member', 'read payments', pay.length + ' rows, all their own: ' + pay.every((p) => p.member_id === m.uid));
    note('member', 'read member rows', mem.length + ' row(s)');
    expect(pay.every((p) => p.member_id === m.uid)).toBe(true);
    expect(mem.map((r) => r.profile_id)).toEqual([m.uid]);
  });
  test('member can not change another member’s row', async () => {
    const r = await noop('member', 'fq_members', otherMember, 'profile_id', ['goal']);
    note('member', 'edit another member', r.changed ? 'ALLOWED (WRONG)' : 'REFUSED');
    expect(r.changed).toBe(false);
  });
});

describe('the owner-only admin function (add, reset password, switch off, remove)', () => {
  const actions = ['create_user', 'reset_password', 'set_active', 'update_user', 'remove_user'];
  const call = async (role: 'owner' | 'trainer' | 'member', action: string) => {
    const s = await as(role);
    const { error } = await s.sb.functions.invoke('fitcheq-admin-users', { body: { action, user_id: FAKE_USER, role: 'trainer', phone: '', full_name: '', password: 'Probe-1234', active: false } });
    return (error as { context?: Response } | null)?.context?.status ?? 200;
  };
  for (const role of ROLES) {
    test.each(actions)(role + ' is refused %s', async (action) => {
      const status = await call(role, action);
      note(role, 'admin function: ' + action, 'HTTP ' + status);
      expect(status).toBe(403);
    });
  }
  test.each(actions)('owner is not refused %s (control, aimed at an id that does not exist)', async (action) => {
    const status = await call('owner', action);
    note('owner', 'admin function: ' + action, 'HTTP ' + status);
    expect([401, 403]).not.toContain(status);
  });
});
