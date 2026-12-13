import * as Sentry from '@sentry/react-native';
import { CONFIG } from '@/config';
import { classify, loggedFetch } from './netLog';

const S = Sentry as unknown as { addBreadcrumb: jest.Mock; captureMessage: jest.Mock; logger: Record<string, jest.Mock> };
const crumbs = () => S.addBreadcrumb.mock.calls.map((c) => c[0] as { message: string; level: string; data: Record<string, unknown> });
const BASE = 'https://x.supabase.co';
const respond = (status: number) => { globalThis.fetch = jest.fn().mockResolvedValue({ status }) as unknown as typeof fetch; };
beforeEach(() => jest.clearAllMocks());

test('classify names the kind and the table, function or endpoint, and nothing else', () => {
  expect(classify(BASE + '/rest/v1/fq_members?select=*&phone=eq.9876543210')).toEqual({ kind: 'db', target: 'fq_members' });
  expect(classify(BASE + '/rest/v1/rpc/fq_something')).toEqual({ kind: 'rpc', target: 'fq_something' });
  expect(classify(BASE + '/auth/v1/token?grant_type=password')).toEqual({ kind: 'auth', target: 'token' });
  expect(classify(BASE + '/functions/v1/fitcheq-admin-users')).toEqual({ kind: 'function', target: 'fitcheq-admin-users' });
  expect(classify('https://fonts.googleapis.com/css2?family=Inter').kind).toBe('other');
});

describe('loggedFetch', () => {
  // a server error (5xx) is the one critical case; it is reported only when a DSN is set (see log.test.ts)
  test('a read is only a breadcrumb', async () => {
    respond(200);
    await loggedFetch(BASE + '/rest/v1/fq_members?phone=eq.9876543210');
    expect(JSON.stringify(S.addBreadcrumb.mock.calls)).not.toContain('9876543210');
    expect(S.addBreadcrumb).toHaveBeenCalledWith(expect.objectContaining({ message: 'net.ok', data: expect.objectContaining({ kind: 'db', target: 'fq_members', status: 200 }) }));
    expect(S.captureMessage).not.toHaveBeenCalled();
  });
  test('a save is a usage breadcrumb, and its body is never logged', async () => {
    respond(201);
    await loggedFetch(BASE + '/rest/v1/fq_weights', { method: 'POST', body: JSON.stringify({ kg: 70 }) });
    expect(crumbs()).toEqual([expect.objectContaining({ message: 'db.write', data: expect.objectContaining({ kind: 'db', target: 'fq_weights', method: 'POST', status: 201 }) })]);
    expect(JSON.stringify(S.addBreadcrumb.mock.calls)).not.toContain('70');
  });
  test('a server error is critical: reported (when a DSN is set), named by what failed', async () => {
    jest.replaceProperty(CONFIG, 'sentryDsn', 'https://key@example.ingest/1');
    respond(503); await loggedFetch(BASE + '/rest/v1/fq_members?phone=eq.9876543210');
    expect(S.captureMessage).toHaveBeenCalledWith('net.server_error: db/fq_members 503', 'error');
    expect(JSON.stringify(S.captureMessage.mock.calls)).not.toContain('9876543210');
    jest.restoreAllMocks();
  });
  test('a refused request is only a warning on the device', async () => {
    respond(403); await loggedFetch(BASE + '/rest/v1/fq_members');
    expect(crumbs()[0]).toMatchObject({ message: 'net.client_error', level: 'warning', data: expect.objectContaining({ status: 403 }) });
    expect(S.captureMessage).not.toHaveBeenCalled();
  });
  test('a wrong password is expected, so it is not logged as a network problem', async () => {
    respond(400); await loggedFetch(BASE + '/auth/v1/token?grant_type=password', { method: 'POST', body: '{"password":"x"}' });
    expect(crumbs().map((c) => c.message)).toEqual(['net.ok']);
  });
  test('no connection is a warning (the person’s network), still thrown to the caller, never reported', async () => {
    globalThis.fetch = jest.fn().mockRejectedValue(new Error('Network request failed')) as unknown as typeof fetch;
    await expect(loggedFetch(BASE + '/rest/v1/fq_members')).rejects.toThrow('Network request failed');
    expect(crumbs()[0]).toMatchObject({ message: 'net.failed', level: 'warning' });
    expect(S.captureMessage).not.toHaveBeenCalled();
  });
});
