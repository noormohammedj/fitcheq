import { CONFIG } from './config';

// load the settings as an app built with this EXPO_PUBLIC_APP_ENV would
function load(env: string | undefined, vars: Record<string, string> = {}): typeof CONFIG {
  const wanted: Record<string, string | undefined> = { EXPO_PUBLIC_APP_ENV: env, ...vars };
  const set = (k: string, v: string | undefined) => { if (v === undefined) delete process.env[k]; else process.env[k] = v; };
  const before = Object.keys(wanted).map((k) => [k, process.env[k]] as const);
  let config!: typeof CONFIG;
  try {
    Object.entries(wanted).forEach(([k, v]) => set(k, v));
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    jest.isolateModules(() => { config = require('./config').CONFIG; });
  } finally { before.forEach(([k, v]) => set(k, v)); }
  return config;
}

test('the live settings and trial logins match the current web app (js/config.js)', () => {
  const live = load('live');
  expect(live.supabaseUrl).toBe('https://yyrxjsqhmfoncunjurga.supabase.co');
  expect(live.gymLabel).toBe('Prozone · Dindigul');
  expect(live.trialAccounts.map((a) => a.phone)).toEqual(['9000000001', '9000000011', '9000000101']);
  expect(live.loginDomain).toBe('login.fitcheq.inraasolution.com');
});

test('staging is a different project, says so on screen, and never carries the live passwords', () => {
  const live = load('live'), staging = load('staging', { EXPO_PUBLIC_STAGING_MEMBER_PASSWORD: 'only-member' });
  expect(staging.supabaseUrl).not.toBe(live.supabaseUrl);
  expect(staging.supabaseAnonKey).not.toBe(live.supabaseAnonKey);
  expect(staging.gymLabel).toContain('(staging)');
  expect(staging.trialAccounts.map((a) => [a.as, a.password])).toEqual([['member', 'only-member']]);
});

test('a deployed staging site passes its own address, which live ignores', () => {
  const at = { EXPO_PUBLIC_APP_URL: 'https://someone.github.io/fitcheq' };
  expect(load('staging', at).appUrl).toBe(at.EXPO_PUBLIC_APP_URL);
  expect(load('live', at).appUrl).toBe('https://fitcheq.inraasolution.com');
});

test('a development run defaults to staging, and an unknown name is refused', () => {
  expect(load(undefined).env).toBe('staging');
  expect(() => load('prod')).toThrow('must be "staging" or "live"');
});
