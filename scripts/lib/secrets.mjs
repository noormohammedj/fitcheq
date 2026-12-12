// One way for every script to find an environment's secrets, so staging and prod are handled identically and only the files differ.
//   .secrets/<env>.env               the same variable names in both: SUPABASE_PROJECT_REF, SUPABASE_URL, SUPABASE_ANON_KEY,
//                                    SUPABASE_SERVICE_ROLE_KEY, SUPABASE_ACCESS_TOKEN, SUPABASE_DB_PASSWORD (some may be empty)
//   .secrets/<env>.trial-logins.md   the sample gym's logins
// <env> is `staging` or `prod`. The folder is git-ignored. Public addresses and publishable keys live in native/src/config.ts instead.
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const PROD_REF = 'yyrxjsqhmfoncunjurga'; // shared with another product
export const ENVS = ['staging', 'prod'];
const DIR = fileURLToPath(new URL('../../.secrets/', import.meta.url));

export const secretsFile = (env, kind = 'env') => {
  if (!ENVS.includes(env)) throw new Error('environment must be "staging" or "prod", not "' + env + '"');
  return DIR + env + '.' + ({ env: 'env', logins: 'trial-logins.md' }[kind] || kind);
};

// Reads .secrets/<env>.env and refuses to hand back the wrong project: staging may never mention the prod project, and prod must be it.
export function loadEnv(env) {
  const file = secretsFile(env);
  if (!existsSync(file)) throw new Error('.secrets/' + env + '.env is missing');
  const vars = Object.fromEntries(readFileSync(file, 'utf8').split('\n').map((l) => l.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/)).filter(Boolean)
    .map((m) => [m[1], m[2].replace(/^["']|["']$/g, '')]));
  const mentionsProd = Object.values(vars).some((v) => v.includes(PROD_REF));
  if (env === 'staging' && mentionsProd) throw new Error('.secrets/staging.env mentions the PROD project');
  if (env === 'prod' && !(vars.SUPABASE_URL || '').includes(PROD_REF)) throw new Error('.secrets/prod.env does not name the prod project');
  return vars;
}

// The project's service-role key: from .secrets/<env>.env, or, when that line is empty, fetched with the access token. Kept in memory, never printed or written.
export async function serviceKey(vars) {
  if (vars.SUPABASE_SERVICE_ROLE_KEY) return vars.SUPABASE_SERVICE_ROLE_KEY;
  if (!vars.SUPABASE_ACCESS_TOKEN || !vars.SUPABASE_PROJECT_REF) throw new Error('no SUPABASE_SERVICE_ROLE_KEY, and no SUPABASE_ACCESS_TOKEN to fetch it with');
  const r = await fetch(`https://api.supabase.com/v1/projects/${vars.SUPABASE_PROJECT_REF}/api-keys?reveal=true`, { headers: { Authorization: 'Bearer ' + vars.SUPABASE_ACCESS_TOKEN } });
  if (!r.ok) throw new Error('could not fetch the service-role key (http ' + r.status + ')');
  const keys = await r.json(), k = keys.find((x) => x.name === 'service_role') || keys.find((x) => x.type === 'secret');
  if (!k?.api_key) throw new Error('the project has no service-role key');
  return k.api_key;
}
