import * as Sentry from '@sentry/react-native';
import { CONFIG } from '@/config';
import { IGNORED_ERRORS, log, resetThrottle, scrubBreadcrumb, scrubEvent, shouldSend } from './log';

const S = Sentry as unknown as { init: jest.Mock; addBreadcrumb: jest.Mock; setUser: jest.Mock; setTag: jest.Mock; captureException: jest.Mock; captureMessage: jest.Mock; logger: Record<string, jest.Mock> };
const crumbs = () => S.addBreadcrumb.mock.calls.map((c) => c[0] as { message: string; category: string; level: string; data?: Record<string, unknown> });
beforeEach(() => { jest.clearAllMocks(); resetThrottle(); });
afterEach(() => jest.restoreAllMocks());

describe('only critical events leave the device', () => {
  test('info, warn, usage, screens and traces are breadcrumbs only, with personal data removed', () => {
    log.event('member.added', { phone: '9876543210', note: 'call 9876543210', trainer: 'ok' });
    log.warn('net.slow', { ms: 5000 }); log.screen('/(staff)/members/[id]'); log.trace('net.ok', { status: 200 }); log.info('x.y');
    expect(crumbs().map((c) => c.message)).toEqual(['member.added', 'net.slow', 'screen.view', 'net.ok', 'x.y']);
    expect(crumbs()[0]).toMatchObject({ category: 'member', data: { phone: '[redacted]', note: 'call [phone]', trainer: 'ok' } });
    expect(crumbs()[1].level).toBe('warning');
    expect(S.captureMessage).not.toHaveBeenCalled(); expect(S.captureException).not.toHaveBeenCalled();
    Object.values(S.logger).forEach((f) => expect(f).not.toHaveBeenCalled());     // structured logs are not used
  });
  test('time reports how long something took, as a breadcrumb', () => {
    const done = log.time('slow.thing', { what: 'x' });
    expect(done({ ok: true })).toBeGreaterThanOrEqual(0);
    expect(crumbs()[0]).toMatchObject({ message: 'slow.thing', data: expect.objectContaining({ what: 'x', ok: true, ms: expect.any(Number) }) });
  });
  test('error() with no DSN logs on the device and reports nothing', () => {
    log.error('ui.screen_crashed', new Error('boom 9876543210'));
    expect(crumbs()[0]).toMatchObject({ message: 'ui.screen_crashed', level: 'error', data: { error: { type: 'Error', message: 'boom [phone]' } } });
    expect(S.captureException).not.toHaveBeenCalled();
  });
  test('error() with a DSN reports the error, scrubbed', () => {
    jest.replaceProperty(CONFIG, 'sentryDsn', 'https://key@example.ingest/1');
    const err = new Error('boom 9876543210');
    log.error('ui.screen_crashed', err, { area: 'staff' });
    expect(S.captureException).toHaveBeenCalledWith(err);                  // the SDK scrubs the message again in beforeSend
    log.error('net.server_error', 'db/fq_members 503');
    expect(S.captureMessage).toHaveBeenCalledWith('net.server_error: db/fq_members 503', 'error');
  });
  test('the user is only an anonymous id plus role and gym tags', () => {
    log.setUser('11111111-2222-3333-4444-555555555555', 'member', 'gym-1');
    expect(S.setUser).toHaveBeenCalledWith({ id: '11111111-2222-3333-4444-555555555555' });
    expect(S.setTag).toHaveBeenCalledWith('role', 'member');
    log.clearUser(); expect(S.setUser).toHaveBeenLastCalledWith(null);
  });
});

describe('start-up settings keep it to errors', () => {
  test('no logs, no tracing, no session pings, and noise is ignored', () => {
    let opts: Record<string, unknown> | undefined;
    process.env.EXPO_PUBLIC_SENTRY_DSN = 'https://key@example.ingest/1';      // read when the settings load, so set it before a fresh copy of the module loads
    try {
      jest.isolateModules(() => {
        /* eslint-disable @typescript-eslint/no-require-imports */
        const sentry = require('@sentry/react-native'); require('./log').initLogging();
        opts = sentry.init.mock.calls[0]?.[0];
      });
    } finally { delete process.env.EXPO_PUBLIC_SENTRY_DSN; }
    expect(opts).toMatchObject({ dsn: 'https://key@example.ingest/1', environment: CONFIG.env, sendDefaultPii: false, enableLogs: false, tracesSampleRate: 0, enableAutoSessionTracking: false });
    expect(opts?.ignoreErrors).toEqual(expect.any(Array));
  });
  test('without a DSN the SDK is not started at all', () => {
    let called = -1;
    jest.isolateModules(() => {
      /* eslint-disable @typescript-eslint/no-require-imports */
      const sentry = require('@sentry/react-native'); require('./log').initLogging();
      called = sentry.init.mock.calls.length;
    });
    expect(called).toBe(0);
  });
  test('connection trouble is ignored: it is the person’s network, not a bug', () => {
    for (const m of ['Network request failed', 'TypeError: Failed to fetch', 'Load failed', 'AbortError: The operation was aborted', 'ResizeObserver loop limit exceeded'])
      expect(IGNORED_ERRORS.some((re) => re.test(m))).toBe(true);
    expect(IGNORED_ERRORS.some((re) => re.test('Cannot read properties of undefined'))).toBe(false);
  });
});

describe('the free plan allows 1,000 events a month, so reporting is throttled', () => {
  const ev = (v: string) => ({ exception: { values: [{ type: 'Error', value: v }] } });
  test('the same problem is reported once every ten minutes', () => {
    const t0 = 1_000_000;
    expect(shouldSend(ev('boom'), t0)).toBe(true);
    expect(shouldSend(ev('boom'), t0 + 60_000)).toBe(false);
    expect(shouldSend(ev('other'), t0 + 60_000)).toBe(true);
    expect(shouldSend(ev('boom'), t0 + 11 * 60_000)).toBe(true);
  });
  test('one app session sends at most 15 events', () => {
    for (let i = 0; i < 15; i++) expect(shouldSend(ev('e' + i))).toBe(true);
    expect(shouldSend(ev('one more'))).toBe(false);
  });
});

describe('the last scrub before anything is sent', () => {
  test('an error event loses numbers, emails, cookies, headers and request bodies', () => {
    const e = scrubEvent({
      message: 'failed for 9876543210', exception: { values: [{ value: 'login 9000000103@login.fitcheq.inraasolution.com failed' }] },
      request: { url: 'https://x.supabase.co/rest/v1/fq_members?phone=eq.9876543210', cookies: { a: 'b' }, headers: { Authorization: 'Bearer abc' }, data: { password: 'x' } },
      user: { id: 'abc', email: 'a@b.co', ip_address: '1.2.3.4', username: 'Arjun' },
      extra: { password: 'p', ok: 1 }, tags: { role: 'member' },
      breadcrumbs: [{ message: 'tap', data: { url: 'https://x.supabase.co/a?phone=1', label: 'Arjun Mehta' } }],
    });
    expect(JSON.stringify(e)).not.toMatch(/9876543210|9000000103|Arjun|a@b\.co|1\.2\.3\.4|Bearer abc|"x"/);
    expect(e.user).toEqual({ id: 'abc' });
    expect(e.request.url).toBe('https://x.supabase.co/rest/v1/fq_members?phone');
    expect(e.extra).toEqual({ password: '[redacted]', ok: 1 });
  });
  test('a tap breadcrumb keeps the component but not its label', () => {
    const b = scrubBreadcrumb({ category: 'ui.tap', message: 'Touch event within element: Pressable', data: { label: 'Arjun Mehta', path: [{ name: 'Pressable' }] } });
    expect(b.data.label).toBeUndefined();
    expect(JSON.stringify(b)).toContain('Pressable');
  });
});
