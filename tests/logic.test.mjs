// Unit tests for the app's shared logic in js/core.js (goal maths, body metrics, opening hours, consistency,
// fee status, formatting, sign-in). core.js is a browser script, so it is loaded here with stand-ins for `window`
// and a fake Supabase client. The clock is fixed to Sunday 6 December 2026, 10:00 so dates never drift.
// Run: npm run test:logic
import { test, mock, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// ---------- load core.js ----------
let signInResult = { error: null }, signInArgs = null, session = null, profile = null, signedOut = 0, signedOutWith, userResult = { error: null };
const store = new Map();
const reply = (data) => { const b = { select: () => b, eq: () => b, single: () => b, maybeSingle: () => b, then: (ok, no) => Promise.resolve(data).then(ok, no) }; return b; };
const fakeClient = {
  auth: {
    signInWithPassword: async (a) => { signInArgs = a; return signInResult; },
    getSession: async () => ({ data: { session } }),
    getUser: async () => userResult,
    signOut: async (o) => { signedOut++; signedOutWith = o; },
  },
  from: (t) => reply(t === 'fq_profiles' ? { data: profile, error: null } : { data: { id: 'g1', name: 'Prozone' }, error: null }),
};
globalThis.window = { FQ_CONFIG: { supabaseUrl: 'http://x', supabaseAnonKey: 'k', loginDomain: 'login.example.test' }, FQ_MOCK_CLIENT: fakeClient };
globalThis.document = {};
globalThis.sessionStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
vm.runInThisContext(readFileSync(new URL('../js/core.js', import.meta.url), 'utf8'), { filename: 'js/core.js' });
const X = globalThis.window.FQX;

before(() => mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 6, 10, 0, 0) }));  // Sun 6 Dec 2026, 10:00
after(() => mock.timers.reset());
beforeEach(() => { signInResult = { error: null }; signInArgs = null; session = null; profile = null; signedOut = 0; signedOutWith = undefined; userResult = { error: null }; store.clear(); });

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

// ---------- small helpers ----------
test('esc escapes HTML and tolerates null', () => {
  assert.equal(X.esc('<b a="1">Tom & \'Jerry\'</b>'), '&lt;b a=&quot;1&quot;&gt;Tom &amp; &#39;Jerry&#39;&lt;/b&gt;');
  assert.equal(X.esc(null), ''); assert.equal(X.esc(undefined), ''); assert.equal(X.esc(0), '0');
});

test('phone10 keeps the last 10 digits', () => {
  assert.equal(X.phone10('+91 98765-43210'), '9876543210');
  assert.equal(X.phone10('98765 43210'), '9876543210');
  assert.equal(X.phone10('12345'), '12345');
  assert.equal(X.phone10(null), '');
});

test('inr formats paise as rupees with Indian digit grouping', () => {
  assert.equal(X.inr(280000), '₹2,800');
  assert.equal(X.inr(2400000), '₹24,000');
  assert.equal(X.inr(12345600), '₹1,23,456');
  assert.equal(X.inr(0), '₹0'); assert.equal(X.inr(null), '₹0');
});

test('initials, num and kg', () => {
  assert.equal(X.initials('Arjun Mehta'), 'AM'); assert.equal(X.initials('madonna'), 'M');
  assert.equal(X.initials('A B C'), 'AB'); assert.equal(X.initials(null), '?');
  assert.equal(X.num(null), null); assert.equal(X.num(''), null); assert.equal(X.num('5.5'), 5.5); assert.equal(X.num(0), 0);
  assert.equal(X.kg(null), '—'); assert.equal(X.kg(87.14), '87.1 kg'); assert.equal(X.kg('80'), '80.0 kg');
});

test('isTrialPhone matches the shared owner and trainer logins', () => {
  assert.equal(X.isTrialPhone('9000000001'), true); assert.equal(X.isTrialPhone('9000000011'), true); assert.equal(X.isTrialPhone(9000000012), true);
  assert.equal(X.isTrialPhone('9876543210'), false); assert.equal(X.isTrialPhone('90000000'), false); assert.equal(X.isTrialPhone(null), false);
});

// KNOWN BUG: the pattern /^90000000\d\d$/ stops at 9000000099, so the trial member login (9000000101, Arjun) and the other
// sample members (…102 to …104) are not protected: their password can be changed and their login switched off.
// The same pattern is in supabase/functions/fitcheq-admin-users/index.ts. Remove `todo` when the pattern is fixed.
test('isTrialPhone also matches the trial member logins', { todo: 'pattern misses 9000000101 and up' }, () => {
  assert.equal(X.isTrialPhone('9000000101'), true); assert.equal(X.isTrialPhone(9000000104), true);
});

test('waLink builds a wa.me link with an encoded message', () => {
  assert.equal(X.waLink('98765 43210', 'Hi there & welcome'), 'https://wa.me/919876543210?text=Hi%20there%20%26%20welcome');
});

// ---------- dates ----------
test('key and parse round-trip, fmt shortens', () => {
  assert.equal(X.key(X.parse('2026-01-05')), '2026-01-05');
  assert.equal(X.key(X.today()), '2026-12-06');
  assert.equal(X.fmt('2026-12-06'), '6 Dec'); assert.equal(X.fmt('2026-12-06', true), '6 Dec 2026');
  assert.equal(X.fmt(new Date(2027, 0, 1)), '1 Jan');
});

test('addDays, monday and dayIdx treat Monday as day 0', () => {
  assert.equal(X.key(X.addDays(X.today(), 30)), '2027-01-05');
  assert.equal(X.key(X.addDays(X.today(), -6)), '2026-11-30');
  assert.equal(X.key(X.monday(X.today())), '2026-11-30');        // Sunday belongs to the week that started Monday 30 Nov
  assert.equal(X.key(X.monday(X.parse('2026-12-07'))), '2026-12-07');
  assert.equal(X.dayIdx(X.parse('2026-12-06')), 6); assert.equal(X.dayIdx(X.parse('2026-12-07')), 0);
});

// ---------- goal maths ----------
test('goalStats for weight loss', () => {
  const g = X.goalStats({ start_weight: 92.4, current_weight: 87.1, target_weight: 80 }, 0.8);
  assert.equal(g.gain, false);
  near(g.moved, 5.3); near(g.toGo, 7.1); near(g.pct, 42.74); assert.equal(g.adherence, 0.8);
  near(g.monthly, 2.1); near(g.fullMonthly, 2.79);
  assert.equal(X.key(g.eta), '2027-03-17');         // 7.1 kg at 0.49 kg/week is 101 days away
  assert.equal(X.key(g.etaFull), '2027-02-20');     // at the full 0.65 kg/week it is 76 days
});

test('goalStats for weight gain', () => {
  const g = X.goalStats({ start_weight: 52, current_weight: 54.1, target_weight: 57 }, 1);
  assert.equal(g.gain, true);
  near(g.moved, 2.1); near(g.toGo, 2.9); near(g.pct, 42); near(g.monthly, 1.29);
  assert.equal(X.key(g.eta), '2027-02-12');         // 2.9 kg at 0.3 kg/week is 68 days
});

test('goalStats assumes 80% adherence when none is given', () => {
  assert.equal(X.goalStats({ start_weight: 90, current_weight: 88, target_weight: 80 }).adherence, 0.8);
});

test('goalStats edge cases', () => {
  assert.equal(X.goalStats({ start_weight: 80, current_weight: 80, target_weight: 80 }), null);   // start equals target
  assert.equal(X.goalStats({ start_weight: null, current_weight: 80, target_weight: 70 }), null);
  assert.equal(X.goalStats({ start_weight: 90, current_weight: null, target_weight: 80 }), null);
  const back = X.goalStats({ start_weight: 90, current_weight: 95, target_weight: 80 }, 0.8);       // moved the wrong way
  assert.equal(back.pct, 0); near(back.toGo, 15);
  const done = X.goalStats({ start_weight: 90, current_weight: 79, target_weight: 80 }, 0.8);       // past the target
  assert.equal(done.pct, 100); assert.equal(done.toGo, 0); assert.equal(X.key(done.eta), '2026-12-06');
  assert.equal(X.goalStats({ start_weight: 90, current_weight: 88, target_weight: 80 }, 0.1).eta, null);  // too slow to project
});

// ---------- body metrics ----------
test('idealOf uses the trainer’s figure or the middle of the Indian healthy BMI range', () => {
  const calc = X.idealOf({ height_cm: 176 });
  assert.equal(calc.set, false); near(calc.w, 66.6); assert.deepEqual(calc.range, { lo: 57, hi: 71 });
  const set = X.idealOf({ height_cm: 176, ideal_weight: 68 });
  assert.equal(set.set, true); assert.equal(set.w, 68); assert.deepEqual(set.range, { lo: 57, hi: 71 });
  assert.deepEqual(X.idealOf({ ideal_weight: 60 }), { w: 60, set: true, range: null });
  assert.equal(X.idealOf({}), null);
});

test('bmiOf needs both height and weight', () => {
  near(X.bmiOf({ height_cm: 176, current_weight: 87.1 }), 28.12);
  assert.equal(X.bmiOf({ current_weight: 87 }), null); assert.equal(X.bmiOf({ height_cm: 170 }), null);
});

// ---------- opening hours ----------
const day = (...slots) => ({ closed: false, slots });
const shut = { closed: true, slots: [] };
const week = (f) => [0, 1, 2, 3, 4, 5, 6].map(f);

test('t12 writes 12-hour times', () => {
  assert.equal(X.t12('05:30'), '5:30 am'); assert.equal(X.t12('13:00'), '1 pm'); assert.equal(X.t12('00:00'), '12 am');
  assert.equal(X.t12('12:00'), '12 pm'); assert.equal(X.t12('22:15'), '10:15 pm');
});

test('schedOf accepts only a 7-day schedule', () => {
  assert.equal(X.schedOf({ schedule: [] }), null); assert.equal(X.schedOf(null), null); assert.equal(X.schedOf({ schedule: [1, 2] }), null);
  const sc = week(() => shut); assert.equal(X.schedOf({ schedule: sc }), sc);
});

test('dayHours and hoursSummary', () => {
  assert.equal(X.dayHours(shut), 'Closed'); assert.equal(X.dayHours(null), 'Closed'); assert.equal(X.dayHours(day()), 'Closed');
  assert.equal(X.dayHours(day(['05:30', '10:30'], ['16:00', '22:00'])), '5:30 am–10:30 am, 4 pm–10 pm');
  assert.equal(X.hoursSummary(week((i) => (i === 6 ? shut : day(['06:00', '22:00'])))), 'Mon–Sat 6 am–10 pm · Sun Closed');
  assert.equal(X.hoursSummary(week(() => day(['06:00', '22:00']))), 'Mon–Sun 6 am–10 pm');
  assert.equal(X.hoursSummary(null), '');
});

test('openState says whether the gym is open and when it next opens', () => {
  const sun = (d) => new Date(2026, 11, 6, ...d);        // the mocked day is a Sunday
  const open = week(() => day(['06:00', '22:00']));
  assert.deepEqual(X.openState(open, sun([10, 0])), { open: true, text: 'Open now · closes 10 pm' });
  assert.deepEqual(X.openState(open, sun([5, 0])), { open: false, text: 'Closed now · opens at 6 am' });
  assert.deepEqual(X.openState(open, sun([22, 0])), { open: false, text: 'Closed now · opens tomorrow 6 am' });   // closing time is exclusive
  const split = week(() => day(['05:30', '10:30'], ['16:00', '22:00']));
  assert.deepEqual(X.openState(split, sun([11, 0])), { open: false, text: 'Closed now · opens at 4 pm' });
  assert.equal(X.openState(split, sun([17, 0])).open, true);
  const sunShut = week((i) => (i === 6 ? shut : day(['06:00', '22:00'])));
  assert.equal(X.openState(sunShut, sun([10, 0])).text, 'Closed now · opens tomorrow 6 am');
  const monTueShut = week((i) => (i === 6 || i === 0 || i === 1 ? shut : day(['07:00', '21:00'])));
  assert.equal(X.openState(monTueShut, sun([10, 0])).text, 'Closed now · opens Wednesday 7 am');
  assert.deepEqual(X.openState(week(() => shut), sun([10, 0])), { open: false, text: 'Closed' });
  assert.equal(X.openState(null), null);
  assert.equal(X.openState(open).open, true);                                                                       // defaults to the (mocked) current time
});

// ---------- fee status ----------
test('paidState', () => {
  const p = (d) => X.paidState({ paid_until: d });
  assert.deepEqual(p(null), { cls: 'no', label: 'Not paid', days: null });
  assert.deepEqual(p('2026-12-02'), { cls: 'no', label: 'Overdue 4d', days: -4 });
  assert.deepEqual(p('2026-12-05'), { cls: 'no', label: 'Overdue 1d', days: -1 });
  assert.deepEqual(p('2026-12-06'), { cls: 'wa', label: 'Due in 0d', days: 0 });      // due today
  assert.deepEqual(p('2026-12-13'), { cls: 'wa', label: 'Due in 7d', days: 7 });      // the warning window is 7 days
  assert.deepEqual(p('2026-12-14'), { cls: 'ok', label: 'Paid till 14 Dec', days: 8 });
});

// ---------- consistency ----------
const wo = (on_date, status) => ({ on_date, status });
const lg = (on_date, status) => ({ on_date, status });

test('consistency summarises workouts and meals', () => {
  const c = X.consistency(
    [wo('2026-12-02', 'skipped'), wo('2026-12-03', 'assigned'), wo('2026-12-04', 'done'), wo('2026-12-05', 'done'), wo('2026-12-06', 'assigned')],
    [lg('2026-12-05', 'done'), lg('2026-12-05', 'done'), lg('2026-12-05', 'done'), lg('2026-12-05', 'skipped'), lg('2026-12-06', 'done'), lg('2026-12-06', 'done')],
  );
  assert.equal(c.days.length, 14); assert.equal(c.days[13].dk, '2026-12-06'); assert.equal(c.days[0].dk, '2026-11-23');
  assert.equal(c.woPlanned, 4);                 // today's unmarked workout is not counted against them yet
  assert.equal(c.woDone, 2);
  near(c.mealPct, 5 / 6, 1e-9);
  assert.equal(c.lastDone, '2026-12-05'); assert.equal(c.daysSince, 1);
  assert.equal(c.streak, 2);                    // 4 and 5 Dec done; 3 Dec was never marked
  assert.deepEqual(c.days[13], { dk: '2026-12-06', had: 2, skipped: 0, wo: 'assigned' });
  assert.deepEqual(c.days[12], { dk: '2026-12-05', had: 3, skipped: 1, wo: 'done' });
});

test('consistency with no activity', () => {
  const c = X.consistency([], []);
  assert.equal(c.woPlanned, 0); assert.equal(c.woDone, 0); assert.equal(c.mealPct, null);
  assert.equal(c.lastDone, null); assert.equal(c.daysSince, null); assert.equal(c.streak, 0);
});

test('consistency counts today’s workout once it is marked, and honours the day window', () => {
  const c = X.consistency([wo('2026-12-06', 'done'), wo('2026-11-01', 'done')], [], 7);
  assert.equal(c.days.length, 7); assert.equal(c.woPlanned, 1); assert.equal(c.woDone, 1); assert.equal(c.streak, 1); assert.equal(c.daysSince, 0);
  assert.equal(X.consistency([wo('2026-12-07', 'done')], []).lastDone, null);            // a future "done" does not count
});

// ---------- charts (returned as markup strings) ----------
test('weightChart asks for more data, then draws a chart with the target line', () => {
  assert.match(X.weightChart([{ on_date: '2026-12-01', weight: 90 }], 80), /Log your weight/);
  const svg = X.weightChart([{ on_date: '2026-11-01', weight: 92 }, { on_date: '2026-11-15', weight: 90 }, { on_date: '2026-12-01', weight: 88 }], 80);
  assert.match(svg, /<svg class="wchart"/); assert.match(svg, /Target 80/);
  assert.doesNotMatch(X.weightChart([{ on_date: '2026-11-01', weight: 92 }, { on_date: '2026-12-01', weight: 88 }], null), /Target/);
});

test('consistencyChart draws one bar slot per day with a legend', () => {
  const html = X.consistencyChart(X.consistency([wo('2026-12-05', 'done')], [lg('2026-12-05', 'done')]));
  assert.match(html, /class="cchart"/); assert.match(html, /last 14 days/); assert.match(html, /Workout done/);
});

// ---------- sign-in ----------
test('signIn maps the mobile number to the login email', async () => {
  await X.signIn('98765 43210', 'secret-pass');
  assert.deepEqual(signInArgs, { email: '9876543210@login.example.test', password: 'secret-pass' });
});

test('signIn gives a friendly message for a wrong password and passes other errors through', async () => {
  signInResult = { error: { message: 'Invalid login credentials' } };
  await assert.rejects(X.signIn('9876543210', 'bad'), { message: 'Mobile number or password is wrong.' });
  signInResult = { error: { message: 'Network down' } };
  await assert.rejects(X.signIn('9876543210', 'bad'), { message: 'Network down' });
});

test('signIn tells a switched-off login so, instead of Supabase’s “User is banned”', async () => {
  signInResult = { error: { message: 'User is banned' } };
  await assert.rejects(X.signIn('9876543210', 'pw'), { message: X.LOGIN_OFF });
});

test('loadMe: nobody is signed in, so it returns null and does not ask the server', async () => {
  assert.equal(await X.loadMe(), null); assert.equal(signedOut, 0);
});

test('loadMe: a login the owner switched off, or removed, is signed out here with the switched-off message, kept for the reload', async () => {
  session = { user: { id: 'u1' } }; profile = { id: 'u1', gym_id: 'g1', role: 'member', active: false };
  await assert.rejects(X.loadMe(), { message: X.LOGIN_OFF });
  assert.equal(signedOut, 1); assert.deepEqual(signedOutWith, { scope: 'local' }); assert.equal(store.get('fq_login_off'), '1');
  store.clear(); profile = null;
  await assert.rejects(X.loadMe(), { message: X.LOGIN_OFF }); assert.equal(signedOut, 2);
});

test('loadMe: the server saying the person is banned or no longer exists signs them out with the message', async () => {
  session = { user: { id: 'u1' } };
  userResult = { error: { message: 'User is banned', status: 403 } };
  await assert.rejects(X.loadMe(), { message: X.LOGIN_OFF });
  userResult = { error: { message: 'User from sub claim in JWT does not exist', status: 403 } };
  await assert.rejects(X.loadMe(), { message: X.LOGIN_OFF });
  assert.equal(signedOut, 2);
});

test('loadMe: an ordinary expired or invalid session just goes back to sign-in, with no message', async () => {
  session = { user: { id: 'u1' } }; userResult = { error: { message: 'invalid JWT', status: 401 } };
  assert.equal(await X.loadMe(), null); assert.equal(signedOut, 1); assert.equal(store.get('fq_login_off'), undefined);
});

test('loadMe: with no connection the saved login stays, so a bad network never signs anyone out', async () => {
  session = { user: { id: 'u1' } };
  userResult = { error: { message: 'Failed to fetch', name: 'AuthRetryableFetchError', status: 0 } };
  await assert.rejects(X.loadMe(), { message: 'Failed to fetch' });
  userResult = { error: { message: 'bad gateway', status: 502 } };
  await assert.rejects(X.loadMe(), { message: 'bad gateway' });
  assert.equal(signedOut, 0);
});

test('loadMe returns the profile and gym for an active account', async () => {
  session = { user: { id: 'u1' } }; profile = { id: 'u1', gym_id: 'g1', role: 'trainer', active: true };
  const me = await X.loadMe();
  assert.equal(me.profile.role, 'trainer'); assert.equal(me.gym.name, 'Prozone'); assert.equal(globalThis.window.FQ_ME, me);
});

test('q returns data and throws the error from a failed call', async () => {
  assert.deepEqual(await X.q(Promise.resolve({ data: [1, 2], error: null })), [1, 2]);
  await assert.rejects(X.q(Promise.resolve({ data: null, error: new Error('boom') })), { message: 'boom' });
});
