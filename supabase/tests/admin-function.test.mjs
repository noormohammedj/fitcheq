// Tests for the fitcheq-admin-users Edge Function (supabase/functions/fitcheq-admin-users/index.ts), with no network and no
// live project. The function's own source is loaded unchanged; only its Supabase client is replaced by a small fake that runs
// against an in-memory Postgres (PGlite) with the real migrations applied, and records what it asked Supabase Auth to do.
// Run: npm run test:function
import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, rmSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { PGlite } from '@electric-sql/pglite';

// ---------- database with the real schema ----------
const db = new PGlite();
await db.exec(`
  create role anon; create role authenticated; create schema auth;
  create table auth.users(id uuid primary key default gen_random_uuid(), email text unique);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
`);
const MIG = new URL('../migrations/', import.meta.url);
for (const f of readdirSync(MIG).filter((n) => n.endsWith('.sql')).sort()) await db.exec(readFileSync(new URL(f, MIG), 'utf8').replace(/^create extension.*$/gm, ''));
const sql = async (q, p = []) => (await db.query(q, p)).rows;

// ---------- fake Supabase client (service role: no row-level security) ----------
const authLog = [];            // calls made to Supabase Auth admin: { op, ... }
let failNext = null;           // set to 'updateUserById' etc. to make that Auth call fail once
const tokens = new Map();      // bearer token -> user id
const qi = (s) => '"' + String(s).replace(/"/g, '""') + '"';

class Query {
  constructor(table) { this.table = table; this.filters = []; this.cols = '*'; this.op = 'select'; }
  select(c) { if (this.op === 'select') this.cols = c || '*'; return this; }
  insert(row) { this.op = 'insert'; this.row = row; return this; }
  update(row) { this.op = 'update'; this.row = row; return this; }
  eq(c, v) { this.filters.push([c, v === undefined ? null : v]); return this; }
  single() { this.one = 'single'; return this; }
  maybeSingle() { this.one = 'maybe'; return this; }
  then(ok, no) { return this.run().then(ok, no); }
  async run() {
    const where = () => (this.filters.length ? ' where ' + this.filters.map(([c], i) => `${qi(c)} = $${i + 1 + (this.op === 'update' ? Object.keys(this.row).length : 0)}`).join(' and ') : '');
    try {
      if (this.op === 'insert') {
        const k = Object.keys(this.row);
        await db.query(`insert into public.${qi(this.table)} (${k.map(qi).join(',')}) values (${k.map((_, i) => '$' + (i + 1)).join(',')})`, k.map((c) => this.row[c]));
        return { data: null, error: null };
      }
      if (this.op === 'update') {
        const k = Object.keys(this.row);
        await db.query(`update public.${qi(this.table)} set ${k.map((c, i) => qi(c) + ' = $' + (i + 1)).join(', ')}${where()}`, [...k.map((c) => this.row[c]), ...this.filters.map((f) => f[1])]);
        return { data: null, error: null };
      }
      const rows = await sql(`select ${this.cols} from public.${qi(this.table)}${where()}`, this.filters.map((f) => f[1]));
      if (this.one === 'single') return rows.length === 1 ? { data: rows[0], error: null } : { data: null, error: { message: 'no single row' } };
      if (this.one === 'maybe') return { data: rows[0] || null, error: null };
      return { data: rows, error: null };
    } catch (e) { return { data: null, error: { message: e.message } }; }
  }
}
const fail = (op) => { if (failNext === op) { failNext = null; return { message: op + ' failed' }; } return null; };
const fakeClient = {
  from: (t) => new Query(t),
  auth: {
    getUser: async (jwt) => (tokens.has(jwt) ? { data: { user: { id: tokens.get(jwt) } } } : { data: { user: null } }),
    admin: {
      createUser: async (a) => {
        authLog.push({ op: 'createUser', ...a });
        if (await sql('select 1 from auth.users where email = $1', [a.email]).then((r) => r.length)) return { data: { user: null }, error: { message: 'A user with this email address has already been registered' } };
        const [u] = await sql('insert into auth.users(email) values ($1) returning id', [a.email]);
        return { data: { user: { id: u.id } }, error: null };
      },
      deleteUser: async (id) => { authLog.push({ op: 'deleteUser', id }); const e = fail('deleteUser'); if (e) return { error: e }; await sql('delete from auth.users where id = $1', [id]); return { error: null }; },
      updateUserById: async (id, attrs) => {
        authLog.push({ op: 'updateUserById', id, ...attrs }); const e = fail('updateUserById'); if (e) return { error: e };
        if (attrs.email) await sql('update auth.users set email = $1 where id = $2', [attrs.email, id]);
        return { error: null };
      },
    },
  },
};

// ---------- load the function's source with Deno and the Supabase import replaced ----------
const FN = new URL('../functions/fitcheq-admin-users/index.ts', import.meta.url);
const src = readFileSync(FN, 'utf8');
assert.match(src, /import \{ createClient \} from "npm:@supabase\/supabase-js@2";/, 'the function’s import line has changed: update this test’s loader');
globalThis.__createClient = () => fakeClient;
let handler;
globalThis.Deno = { env: { get: (k) => ({ SUPABASE_URL: 'http://fake.test', SUPABASE_SERVICE_ROLE_KEY: 'service-key' })[k] }, serve: (h) => { handler = h; } };
const dir = mkdtempSync(join(tmpdir(), 'fq-fn-'));
writeFileSync(join(dir, 'fn.ts'), src.replace('import { createClient } from "npm:@supabase/supabase-js@2";', 'const createClient = (globalThis as any).__createClient;'));
await import(pathToFileURL(join(dir, 'fn.ts')).href);
after(() => rmSync(dir, { recursive: true, force: true }));
assert.equal(typeof handler, 'function', 'the function did not register a handler');

// ---------- people ----------
const G1 = '10000000-0000-0000-0000-000000000001', G2 = '10000000-0000-0000-0000-000000000002';
const ID = {};
async function person(key, gym, role, name, phone, active = true) {
  const [u] = await sql('insert into auth.users(email) values ($1) returning id', [phone + '@login.fitcheq.inraasolution.com']);
  await sql('insert into fq_profiles(id, gym_id, role, full_name, phone, active) values ($1,$2,$3,$4,$5,$6)', [u.id, gym, role, name, phone, active]);
  if (role === 'trainer') await sql('insert into fq_trainers(profile_id, gym_id) values ($1,$2)', [u.id, gym]);
  if (role === 'member') await sql('insert into fq_members(profile_id, gym_id) values ($1,$2)', [u.id, gym]);
  ID[key] = u.id; tokens.set('tok-' + key, u.id);
}
before(async () => {
  await sql(`insert into fq_gyms(id, name) values ($1,'FitFirm'), ($2,'Other gym')`, [G1, G2]);
  await person('owner', G1, 'admin', 'Owner', '8000000001');
  await person('coach', G1, 'trainer', 'Coach', '8000000002');
  await person('ravi', G1, 'member', 'Ravi', '8000000003');
  await person('sita', G1, 'member', 'Sita', '8000000004');
  await person('old', G1, 'admin', 'Retired Owner', '8000000005', false);
  await person('otherowner', G2, 'admin', 'Other Owner', '8000000009');
  await person('otherguy', G2, 'member', 'Outsider', '8000000010');
  await person('trial', G1, 'trainer', 'Trial Trainer', '9000000011');
  await person('trialmember', G1, 'member', 'Arjun', '9000000101');
});
beforeEach(() => { authLog.length = 0; failNext = null; });

// ---------- helpers ----------
const call = async (token, body, method = 'POST') => {
  const res = await handler(new Request('http://fn.test/', { method, headers: token ? { authorization: 'Bearer ' + token } : {}, body: method === 'POST' ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined }));
  const text = await res.text(); let json = null; try { json = JSON.parse(text); } catch {}
  return { status: res.status, json, text, headers: res.headers };
};
const owner = (body) => call('tok-owner', body);
const profile = async (phone) => (await sql('select * from fq_profiles where phone = $1', [phone]))[0];
const newTrainer = (o = {}) => ({ action: 'create_user', role: 'trainer', full_name: 'New Coach', phone: '9876500001', password: 'longenough1', ...o });

// ---------- request handling and access ----------
test('answers the browser’s preflight request and rejects other methods', async () => {
  const pre = await call(null, null, 'OPTIONS');
  assert.equal(pre.status, 200); assert.equal(pre.headers.get('access-control-allow-origin'), '*'); assert.match(pre.headers.get('access-control-allow-methods'), /POST/);
  assert.equal((await call('tok-owner', null, 'GET')).status, 405);
});

test('every reply carries CORS headers and is JSON', async () => {
  const r = await owner({ action: 'nope' });
  assert.equal(r.headers.get('access-control-allow-origin'), '*'); assert.match(r.headers.get('content-type'), /application\/json/);
});

test('needs a valid sign-in', async () => {
  for (const t of [null, 'tok-unknown']) { const r = await call(t, { action: 'reset_password' }); assert.equal(r.status, 401); assert.equal(r.json.error, 'Please sign in again'); }
});

test('only an active owner may use it', async () => {
  for (const who of ['coach', 'ravi', 'old']) { const r = await call('tok-' + who, newTrainer()); assert.equal(r.status, 403, who); assert.equal(r.json.error, 'Only the gym owner can do this'); }
  assert.equal(await profile('9876500001'), undefined);       // nothing was created
});

test('rejects a body that is not JSON and an unknown action', async () => {
  assert.deepEqual([(await owner('{not json')).status, (await owner('{not json')).json.error], [400, 'Invalid request']);
  assert.deepEqual([(await owner({ action: 'explode' })).status, (await owner({ action: 'explode' })).json.error], [400, 'Unknown action']);
});

// ---------- create_user ----------
test('creates a trainer login with a profile and trainer row in the owner’s gym', async () => {
  const r = await owner(newTrainer({ phone: '+91 98765 00002', trainer: { speciality: 'Yoga', experience_years: 5, bio: 'Hi' } }));
  assert.equal(r.status, 200); assert.ok(r.json.id);
  assert.equal(authLog[0].email, '9876500002@login.fitcheq.inraasolution.com');      // phone is normalised to 10 digits
  assert.equal(authLog[0].email_confirm, true); assert.equal(authLog[0].password, 'longenough1');
  const p = await profile('9876500002');
  assert.equal(p.id, r.json.id); assert.equal(p.gym_id, G1); assert.equal(p.role, 'trainer'); assert.equal(p.full_name, 'New Coach'); assert.equal(p.active, true);
  const [t] = await sql('select * from fq_trainers where profile_id = $1', [p.id]);
  assert.equal(t.speciality, 'Yoga'); assert.equal(t.experience_years, 5); assert.equal(t.gym_id, G1);
});

test('creates a member with plan, fee, weight and a first weigh-in', async () => {
  const r = await owner({ action: 'create_user', role: 'member', full_name: 'New Member', phone: '9876500003', password: 'longenough1',
    member: { trainer_id: ID.coach, diet_type: 'nonveg', goal: 'gain', start_weight: '55.5', target_weight: '62', height_cm: '170', plan_name: 'Quarterly', fee_rupees: '7500', paid_until: '2027-03-31', ideal_weight: '64' } });
  assert.equal(r.status, 200);
  const [m] = await sql('select * from fq_members where profile_id = $1', [r.json.id]);
  assert.equal(m.trainer_id, ID.coach); assert.equal(m.diet_type, 'nonveg'); assert.equal(m.goal, 'gain');
  assert.equal(Number(m.start_weight), 55.5); assert.equal(Number(m.current_weight), 55.5); assert.equal(Number(m.target_weight), 62);
  assert.equal(m.height_cm, 170); assert.equal(m.plan_name, 'Quarterly'); assert.equal(String(m.fee_paise), '750000'); assert.equal(Number(m.ideal_weight), 64);
  assert.equal(m.paid_until.toISOString().slice(0, 10), '2027-03-31'); assert.equal(m.gym_id, G1);
  const w = await sql('select weight, recorded_by from fq_weight_logs where member_id = $1', [r.json.id]);
  assert.equal(w.length, 1); assert.equal(Number(w[0].weight), 55.5); assert.equal(w[0].recorded_by, ID.owner);
});

test('a member with no details gets safe defaults and no weigh-in', async () => {
  const r = await owner({ action: 'create_user', role: 'member', full_name: 'Bare Member', phone: '9876500004', password: 'longenough1', member: { diet_type: 'anything', goal: 'fly' } });
  assert.equal(r.status, 200);
  const [m] = await sql('select * from fq_members where profile_id = $1', [r.json.id]);
  assert.equal(m.diet_type, 'veg'); assert.equal(m.goal, 'lose'); assert.equal(m.trainer_id, null); assert.equal(m.fee_paise, null);
  assert.equal((await sql('select 1 from fq_weight_logs where member_id = $1', [r.json.id])).length, 0);
});

test('refuses bad input and creates nothing', async () => {
  const cases = [
    [{ role: 'janitor' }, 'Choose trainer or member'], [{ phone: '12345' }, 'Enter a 10-digit mobile number'], [{ full_name: '   ' }, 'Enter a name'],
    [{ password: 'short' }, 'Password needs at least 8 characters'], [{ role: undefined }, 'Choose trainer or member'],
  ];
  for (const [o, msg] of cases) { const r = await owner(newTrainer({ phone: '9876500010', ...o })); assert.equal(r.status, 400, msg); assert.equal(r.json.error, msg); }
  assert.equal(authLog.length, 0);                              // it never even reached Supabase Auth
  assert.equal(await profile('9876500010'), undefined);
});

test('refuses a mobile number that already has a login', async () => {
  const r = await owner(newTrainer({ phone: '8000000002' }));
  assert.equal(r.status, 400); assert.equal(r.json.error, 'This mobile number already has a login');
});

test('removes the new login again if the profile cannot be saved', async () => {
  const [u] = await sql(`insert into auth.users(email) values ('stray@x') returning id`);
  await sql(`insert into fq_profiles(id, gym_id, role, full_name, phone) values ($1,$2,'member','Stray','9876500020')`, [u.id, G1]);   // number taken in profiles, but no login under that number
  const before = (await sql('select count(*)::int n from auth.users'))[0].n;
  const r = await owner(newTrainer({ phone: '9876500020' }));
  assert.equal(r.status, 400); assert.equal(r.json.error, 'Could not save the profile');
  assert.equal((await sql('select count(*)::int n from auth.users'))[0].n, before);        // the half-made login was deleted
  assert.ok(authLog.some((a) => a.op === 'deleteUser'));
});

test('removes the new login again if the member details are invalid', async () => {
  const before = (await sql('select count(*)::int n from auth.users'))[0].n;
  const r = await owner({ action: 'create_user', role: 'member', full_name: 'Bad Trainer', phone: '9876500021', password: 'longenough1', member: { trainer_id: 'not-a-uuid' } });
  assert.equal(r.status, 400); assert.equal(r.json.error, 'Could not save member details');
  assert.equal((await sql('select count(*)::int n from auth.users'))[0].n, before);
  assert.equal(await profile('9876500021'), undefined);
});

test('CURRENT BEHAVIOR: the owner can create another admin login (the error text only mentions trainer or member)', async () => {
  const r = await owner(newTrainer({ phone: '9876500022', role: 'admin' }));
  assert.equal(r.status, 200); assert.equal((await profile('9876500022')).role, 'admin');
});

// ---------- reset_password ----------
test('resets a password through Supabase Auth', async () => {
  const r = await owner({ action: 'reset_password', user_id: ID.ravi, password: 'brand-new-pass' });
  assert.deepEqual([r.status, r.json], [200, { ok: true }]);
  assert.deepEqual(authLog, [{ op: 'updateUserById', id: ID.ravi, password: 'brand-new-pass' }]);
});

test('reset_password checks the password, the gym and the trial logins', async () => {
  assert.equal((await owner({ action: 'reset_password', user_id: ID.ravi, password: 'short' })).json.error, 'Password needs at least 8 characters');
  const other = await owner({ action: 'reset_password', user_id: ID.otherguy, password: 'longenough1' });
  assert.deepEqual([other.status, other.json.error], [404, 'Not found']);                                  // another gym’s member
  assert.equal((await owner({ action: 'reset_password', user_id: '20000000-0000-0000-0000-000000000000', password: 'longenough1' })).status, 404);
  const trial = await owner({ action: 'reset_password', user_id: ID.trial, password: 'longenough1' });
  assert.deepEqual([trial.status, trial.json.error], [400, 'Trial logins keep their password so everyone can use them']);
  assert.equal(authLog.length, 0);
});

test('reset_password reports a failure from Supabase Auth', async () => {
  failNext = 'updateUserById';
  const r = await owner({ action: 'reset_password', user_id: ID.ravi, password: 'longenough1' });
  assert.deepEqual([r.status, r.json.error], [400, 'Could not reset the password']);
});

// KNOWN BUG: the trial check is /^90000000\d\d$/, which stops at 9000000099, so the trial members (9000000101 and up) are not protected.
test('trial member logins are protected like the other trial logins', { todo: 'pattern misses 9000000101 and up' }, async () => {
  assert.equal((await owner({ action: 'reset_password', user_id: ID.trialmember, password: 'longenough1' })).status, 400);
});

// ---------- set_active ----------
test('switches a login off and on, in the profile and in Supabase Auth', async () => {
  let r = await owner({ action: 'set_active', user_id: ID.sita, active: false });
  assert.equal(r.status, 200); assert.equal((await profile('8000000004')).active, false);
  assert.deepEqual(authLog.at(-1), { op: 'updateUserById', id: ID.sita, ban_duration: '876000h' });
  r = await owner({ action: 'set_active', user_id: ID.sita, active: true });
  assert.equal(r.status, 200); assert.equal((await profile('8000000004')).active, true);
  assert.equal(authLog.at(-1).ban_duration, 'none');
});

test('set_active refuses the owner’s own login, other gyms and trial logins', async () => {
  assert.equal((await owner({ action: 'set_active', user_id: ID.owner, active: false })).json.error, 'You cannot switch off your own login');
  assert.equal((await owner({ action: 'set_active', user_id: ID.otherguy, active: false })).status, 404);
  assert.equal((await owner({ action: 'set_active', user_id: ID.trial, active: false })).json.error, 'Trial logins stay switched on during the trial');
  assert.equal((await profile('8000000010')).active, true); assert.equal((await profile('9000000011')).active, true); assert.equal(authLog.length, 0);
});

// ---------- update_user ----------
test('renames a person without touching their login', async () => {
  const r = await owner({ action: 'update_user', user_id: ID.ravi, full_name: '  Ravi Kumar  ' });
  assert.equal(r.status, 200); assert.equal((await profile('8000000003')).full_name, 'Ravi Kumar');
  assert.equal(authLog.length, 0);
});

test('changes the mobile number in the profile and in the login email', async () => {
  const r = await owner({ action: 'update_user', user_id: ID.sita, full_name: 'Sita', phone: '+91 80000 00044' });
  assert.equal(r.status, 200); assert.equal((await profile('8000000044')).id, ID.sita);
  assert.equal(authLog[0].email, '8000000044@login.fitcheq.inraasolution.com'); assert.equal(authLog[0].email_confirm, true);
  assert.equal((await sql('select email from auth.users where id = $1', [ID.sita]))[0].email, '8000000044@login.fitcheq.inraasolution.com');
  await owner({ action: 'update_user', user_id: ID.sita, phone: '8000000004' });                         // put it back for later tests
});

test('update_user checks name, number, duplicates, gym and trial logins', async () => {
  assert.equal((await owner({ action: 'update_user', user_id: ID.ravi, full_name: ' ' })).json.error, 'Enter a name');
  assert.equal((await owner({ action: 'update_user', user_id: ID.ravi, phone: '123' })).json.error, 'Enter a 10-digit mobile number');
  assert.equal((await owner({ action: 'update_user', user_id: ID.ravi, phone: '8000000004' })).json.error, 'This mobile number already has a login');
  assert.equal((await owner({ action: 'update_user', user_id: ID.otherguy, full_name: 'Hacked' })).status, 404);
  assert.equal((await owner({ action: 'update_user', user_id: ID.trial, phone: '9111111111' })).json.error, 'Trial logins keep their mobile number');
  assert.equal((await profile('9000000011')).full_name, 'Trial Trainer');
  assert.equal(authLog.length, 0);
});

test('a trial login can be renamed but keeps its number', async () => {
  const r = await owner({ action: 'update_user', user_id: ID.trial, full_name: 'Trial Trainer (demo)' });
  assert.equal(r.status, 200); assert.equal((await profile('9000000011')).full_name, 'Trial Trainer (demo)');
});

test('update_user reports a failure from Supabase Auth and leaves the profile unchanged', async () => {
  failNext = 'updateUserById';
  const r = await owner({ action: 'update_user', user_id: ID.sita, phone: '8000000055' });
  assert.deepEqual([r.status, r.json.error], [400, 'Could not change the mobile number']);
  assert.equal((await profile('8000000004')).id, ID.sita);
});

// ---------- remove_user ----------
test('remove_user refuses yourself, other gyms, trial logins and the owner', async () => {
  assert.equal((await owner({ action: 'remove_user', user_id: ID.owner })).json.error, 'You cannot remove yourself');
  assert.equal((await owner({ action: 'remove_user', user_id: ID.otherguy })).status, 404);
  assert.equal((await owner({ action: 'remove_user', user_id: ID.trial })).json.error, 'Trial logins can’t be removed during the trial');
  assert.equal((await owner({ action: 'remove_user', user_id: ID.old })).json.error, 'The owner login can’t be removed here');
  assert.equal(authLog.filter((a) => a.op === 'deleteUser').length, 0);
});

test('removing a trainer keeps their clients, with no trainer assigned', async () => {
  const t = await owner(newTrainer({ phone: '9876500030', full_name: 'Leaving Coach' }));
  await sql('update fq_members set trainer_id = $1 where profile_id = $2', [t.json.id, ID.ravi]);
  const r = await owner({ action: 'remove_user', user_id: t.json.id });
  assert.deepEqual([r.status, r.json], [200, { ok: true }]);
  assert.equal(await profile('9876500030'), undefined);
  assert.equal((await sql('select email from auth.users where id = $1', [t.json.id])).length, 0);
  assert.equal((await sql('select trainer_id from fq_members where profile_id = $1', [ID.ravi]))[0].trainer_id, null);
});

test('removing a member removes their data; a failed removal is reported', async () => {
  const m = await owner({ action: 'create_user', role: 'member', full_name: 'Leaving Member', phone: '9876500031', password: 'longenough1', member: { start_weight: 70 } });
  failNext = 'deleteUser';
  const failed = await owner({ action: 'remove_user', user_id: m.json.id });
  assert.deepEqual([failed.status, failed.json.error], [400, 'Could not remove the login']);
  assert.equal((await sql('select count(*)::int n from fq_members where profile_id = $1', [m.json.id]))[0].n, 1);      // still there after the failure
  assert.equal((await owner({ action: 'remove_user', user_id: m.json.id })).status, 200);
  assert.equal((await sql('select count(*)::int n from fq_members where profile_id = $1', [m.json.id]))[0].n, 0);
  assert.equal((await sql('select count(*)::int n from fq_weight_logs where member_id = $1', [m.json.id]))[0].n, 0);
});

// ---------- one gym cannot reach into another ----------
test('another gym’s owner cannot act on this gym’s people', async () => {
  for (const body of [{ action: 'reset_password', user_id: ID.ravi, password: 'longenough1' }, { action: 'set_active', user_id: ID.ravi, active: false }, { action: 'update_user', user_id: ID.ravi, full_name: 'X' }, { action: 'remove_user', user_id: ID.ravi }]) {
    const r = await call('tok-otherowner', body); assert.equal(r.status, 404, body.action);
  }
  assert.equal((await profile('8000000003')).full_name, 'Ravi Kumar'); assert.equal((await profile('8000000003')).active, true);
  const made = await call('tok-otherowner', newTrainer({ phone: '9876500040' }));
  assert.equal(made.status, 200); assert.equal((await profile('9876500040')).gym_id, G2);           // new logins always join the caller’s own gym
});
