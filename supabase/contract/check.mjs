// Compares a REAL Supabase project with the contract (supabase/contract/schema.json). Read-only: it reads the shape of the database, never rows.
//   npm run contract:check -- staging        (or prod)
// Full check:    needs SUPABASE_ACCESS_TOKEN + SUPABASE_PROJECT_REF in .secrets/<env>.env. Runs supabase/contract/snapshot.sql (one select) through the
//                Management API, so tables, columns, types, row-level security, policies, grants, functions and triggers are all compared.
// Limited check: without a token, reads the API's schema description with the project's secret key (GET only): tables, columns, required fields and functions.
// Exit code 1 if anything the apps rely on is missing or different. Extras that cannot break the apps are listed as warnings.
import { ENVS, loadEnv } from '../../scripts/lib/secrets.mjs';
import { SNAPSHOT_SQL, compare, expectedSchema } from './lib.mjs';

const name = process.argv[2];
if (!ENVS.includes(name)) { console.error('Usage: npm run contract:check -- staging|prod'); process.exit(2); }
const env = loadEnv(name), expected = expectedSchema(), report = (title, { fails, warns }) => {
  console.log('\n' + title);
  for (const f of fails) console.log('  FAIL  ' + f);
  for (const w of warns) console.log('  warn  ' + w);
  if (!fails.length) console.log('  PASS  ' + (warns.length ? 'nothing the apps rely on has changed (' + warns.length + ' extra)' : 'matches the contract exactly'));
  return fails.length;
};

let failed = 0;
if (env.SUPABASE_ACCESS_TOKEN && env.SUPABASE_PROJECT_REF) {
  console.log(`Full check of ${name} (${env.SUPABASE_PROJECT_REF}) through the Management API`);
  const r = await fetch(`https://api.supabase.com/v1/projects/${env.SUPABASE_PROJECT_REF}/database/query`, {
    method: 'POST', headers: { Authorization: 'Bearer ' + env.SUPABASE_ACCESS_TOKEN, 'Content-Type': 'application/json' }, body: JSON.stringify({ query: SNAPSHOT_SQL }) });
  if (!r.ok) { console.error('The Management API refused (http ' + r.status + '). Is the access token still valid?'); process.exit(2); }
  const body = await r.json(), row = Array.isArray(body) ? body[0] : body.rows?.[0] ?? body, snap = row.snapshot ?? row;
  failed += report('Database shape against the contract', compare(expected, typeof snap === 'string' ? JSON.parse(snap) : snap));
} else {
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key || !env.SUPABASE_URL) { console.error(`.secrets/${name}.env needs SUPABASE_ACCESS_TOKEN (full check) or SUPABASE_SERVICE_ROLE_KEY (limited check)`); process.exit(2); }
  console.log(`Limited check of ${name} through the API's schema description (add SUPABASE_ACCESS_TOKEN to .secrets/${name}.env for the full check)`);
  const r = await fetch(env.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/', { headers: { apikey: key, Authorization: 'Bearer ' + key, Accept: 'application/openapi+json' } });
  if (!r.ok) { console.error('The API refused (http ' + r.status + ')'); process.exit(2); }
  const api = await r.json(), defs = api.definitions ?? api.components?.schemas ?? {}, paths = Object.keys(api.paths ?? {});
  const fails = [], warns = [];
  for (const [t, want] of Object.entries(expected.tables)) {
    const got = defs[t];
    if (!got) { fails.push(`table ${t} is missing`); continue; }
    for (const c of want.columns) {
      if (!got.properties?.[c.name]) fails.push(`${t}.${c.name} is missing`);
      else if (c.notNull && !c.hasDefault && !(got.required ?? []).includes(c.name)) fails.push(`${t}.${c.name} is no longer required`);
    }
    for (const c of Object.keys(got.properties ?? {})) if (!want.columns.some((w) => w.name === c)) warns.push(`${t}.${c} is new`);
  }
  for (const [f, want] of Object.entries(expected.functions)) if (want.execute.authenticated && !paths.includes('/rpc/' + f.split('(')[0])) fails.push(`function ${f.split('(')[0]} is not available`);
  failed += report('Tables, columns and functions against the contract (policies and grants not visible without a token)', { fails, warns });
}
console.log(failed ? `\n${failed} difference(s): the apps may not work against this project` : '\nContract holds');
process.exit(failed ? 1 : 0);
