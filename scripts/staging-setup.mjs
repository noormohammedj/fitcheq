// Sets up an EMPTY TEST Supabase project for Fitcheq: tables, the admin function and the sample gym with its logins.
// It reads .secrets/test.env only and refuses to run against the live project.
//   node scripts/staging-setup.mjs --check    only checks the settings file; connects to nothing
//   node scripts/staging-setup.mjs            sets the test project up (downloads the Supabase CLI through npx)
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync, renameSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const LIVE_REF = 'yyrxjsqhmfoncunjurga'; // shared with another product: never a target
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SECRETS = ROOT + '.secrets/';
const stop = (msg) => { console.error('Stopped: ' + msg); process.exit(1); };

if (!existsSync(SECRETS + 'test.env')) stop('.secrets/test.env is missing');
const env = Object.fromEntries(readFileSync(SECRETS + 'test.env', 'utf8').split('\n')
  .map((l) => l.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/)).filter(Boolean).map((m) => [m[1], m[2].replace(/^["']|["']$/g, '')]));

const need = ['SUPABASE_PROJECT_REF', 'SUPABASE_URL', 'SUPABASE_ACCESS_TOKEN']; // SUPABASE_SERVICE_ROLE_KEY is optional: fetched with the token if empty
const missing = need.filter((k) => !env[k]);
const ref = env.SUPABASE_PROJECT_REF, url = (env.SUPABASE_URL || '').replace(/\/$/, '');
if (Object.values(env).some((v) => v.includes(LIVE_REF))) stop('test.env mentions the LIVE project');
if (missing.length) stop('fill in these lines of .secrets/test.env: ' + missing.join(', '));
if (!/^[a-z]{20}$/.test(ref)) stop('SUPABASE_PROJECT_REF does not look like a project id');
if (url !== 'https://' + ref + '.supabase.co') stop('SUPABASE_URL and SUPABASE_PROJECT_REF are not the same project');
if (process.argv.includes('--check')) { console.log('Settings look right. Test project: ' + ref); process.exit(0); }

// secrets are passed in the environment, never on a command line, and are never printed
const run = (cmd, args, extra) => {
  const r = spawnSync(cmd, args, { cwd: ROOT, stdio: 'inherit', env: { ...process.env, ...extra } });
  if (r.status !== 0) stop(cmd + ' ' + args.join(' ') + ' failed');
};
const cli = (...args) => run('npx', ['--yes', 'supabase@2', ...args], { SUPABASE_ACCESS_TOKEN: env.SUPABASE_ACCESS_TOKEN });

if (!env.SUPABASE_SERVICE_ROLE_KEY) {
  console.log('== fetching the test project’s secret key (kept in memory only)');
  const r = spawnSync('npx', ['--yes', 'supabase@2', 'projects', 'api-keys', '--project-ref', ref, '--reveal', '-o', 'json'],
    { cwd: ROOT, encoding: 'utf8', stdio: ['inherit', 'pipe', 'inherit'], env: { ...process.env, SUPABASE_ACCESS_TOKEN: env.SUPABASE_ACCESS_TOKEN } }); // captured, never printed
  let keys = [];
  try { const j = JSON.parse(r.stdout); keys = Array.isArray(j) ? j : j.keys || []; } catch { /* reported below */ }
  env.SUPABASE_SERVICE_ROLE_KEY = (keys.find((k) => k.name === 'service_role') || keys.find((k) => k.type === 'secret'))?.api_key;
  if (!env.SUPABASE_SERVICE_ROLE_KEY) stop('could not fetch the secret key; put it in SUPABASE_SERVICE_ROLE_KEY in .secrets/test.env instead');
}

const probe = await fetch(url + '/rest/v1/fq_gyms?select=id&limit=1', { headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY } });
if (probe.status === 404) {
  for (const f of ['20261119000000_fitcheq_core.sql', '20261124000000_fitcheq_v2.sql']) {
    console.log('\n== creating tables: ' + f);
    cli('db', 'query', '--linked', '--project-ref', ref, '-f', 'supabase/migrations/' + f);
  }
} else if (probe.ok) console.log('== tables already there, not applying the migrations again');
else stop('the test project refused the secret key (http ' + probe.status + ')');

console.log('\n== deploying the admin function');
cli('functions', 'deploy', 'fitcheq-admin-users', '--project-ref', ref, '--use-api');

console.log('\n== loading the sample gym (replaces any Prozone gym in the TEST project)');
// the seed script writes .secrets/trial-logins.md; keep the copy of the live logins that is already there
const logins = SECRETS + 'trial-logins.md', kept = SECRETS + 'trial-logins.keep';
if (existsSync(logins)) copyFileSync(logins, kept);
const seeded = spawnSync('node', ['scripts/seed-trial.mjs'], { cwd: ROOT, stdio: 'inherit', env: { ...process.env, SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: env.SUPABASE_SERVICE_ROLE_KEY, APP_URL: 'http://localhost:8081/' } });
if (seeded.status === 0 && existsSync(logins)) renameSync(logins, SECRETS + 'trial-logins.test.md');
if (existsSync(kept)) renameSync(kept, logins);
if (seeded.status !== 0) stop('loading the sample data failed');
console.log('\nDone. Test logins are in .secrets/trial-logins.test.md (the "written to" line above names the old file).');
