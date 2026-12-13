// Onboards a gym and its first owner (operator-only: uses the service-role key from .secrets/<env>.env).
//   node scripts/onboard-owner.mjs --env staging --gym "Iron Works" --owner "Ravi Kumar" --phone 9876543210 [--address "..."] [--gym-phone "..."] [--password "..."] [--dry-run]
//   node scripts/onboard-owner.mjs --env prod ... --confirm "Iron Works"       prod also needs --confirm with the exact gym name
//   node scripts/onboard-owner.mjs --env staging --reset-owner-password --phone 9876543210 [--password "..."]
// Prints the login message to give the owner and saves a copy in .secrets/<env>.owners/ (git-ignored). The owner then adds trainers and members in the app.
import { createClient } from '@supabase/supabase-js';
import { chmodSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { APP_URL, onboardOwner, phone10, resetOwnerPassword } from './lib/onboard.mjs';
import { ENVS, loadEnv, serviceKey } from './lib/secrets.mjs';

const args = process.argv.slice(2), flag = (n) => args.includes('--' + n), opt = (n) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : undefined; };
const stop = (msg) => { console.error('Stopped: ' + msg); process.exit(1); };
const envName = opt('env');
if (!ENVS.includes(envName)) stop('--env must be staging or prod');

let vars; try { vars = loadEnv(envName); } catch (e) { stop(e.message); }
const reset = flag('reset-owner-password');
if (!reset && (!opt('gym') || !opt('owner') || !opt('phone'))) stop('needs --gym, --owner and --phone (see the top of this file)');
if (reset && !opt('phone')) stop('needs --phone');
if (envName === 'prod' && !flag('dry-run')) {
  if (reset ? opt('confirm') !== phone10(opt('phone')) : opt('confirm') !== opt('gym')) stop(reset ? 'prod needs --confirm <the owner\'s 10-digit mobile>' : 'prod needs --confirm with the exact gym name: --confirm "' + opt('gym') + '"');
}

let key; try { key = await serviceKey(vars); } catch (e) { stop(e.message); }
const sb = createClient(vars.SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
console.log(`${envName}: ${vars.SUPABASE_URL}${flag('dry-run') ? '  (dry run, nothing is written)' : ''}`);

try {
  if (reset) {
    const r = await resetOwnerPassword(sb, { phone: opt('phone'), password: opt('password') });
    console.log(`\nNew password for ${r.name} (${phone10(opt('phone'))}): ${r.password}\nGive it to them privately; they can change it in the app (Password in the menu).`);
  } else {
    const r = await onboardOwner(sb, { gymName: opt('gym'), ownerName: opt('owner'), ownerPhone: opt('phone'), address: opt('address'), gymPhone: opt('gym-phone'), password: opt('password'), allowDuplicateName: flag('allow-duplicate-name') },
      { appUrl: opt('app-url') || vars.APP_URL || APP_URL[envName], dryRun: flag('dry-run') });
    console.log(r.dryRun ? '\nWould create the gym and owner. The login message would be:\n' : '\nCreated the gym and its owner. Give them this message:\n');
    console.log(r.message);
    if (!r.dryRun) {
      const dir = fileURLToPath(new URL(`../.secrets/${envName}.owners/`, import.meta.url)), file = dir + phone10(opt('phone')) + '.md';
      mkdirSync(dir, { recursive: true, mode: 0o700 });
      writeFileSync(file, `# ${opt('gym')}: owner login (${envName})\n\nGym id: ${r.gymId}\nOwner id: ${r.ownerId}\n\n${r.message}\n`, { mode: 0o600 }); chmodSync(file, 0o600);
      console.log(`\nA copy is in .secrets/${envName}.owners/${phone10(opt('phone'))}.md (git-ignored).`);
    }
  }
} catch (e) { stop(e.message); }
