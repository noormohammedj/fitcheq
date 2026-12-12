// Puts the walkthrough (start/) and demo pages (demo/) next to the web app, so /demo/ and /start/ work here too.
// They are copied into public/ (git-ignored) before `npm run web` and the web exports; edit them in the repository root.
// The walkthrough lists the trial logins from js/config.js, so that file is written for the environment being run:
//   prod:    none (the walkthrough then hides its sample-logins parts).
//   staging: the staging logins, from .env.development.local (development run) or the build's environment (deployed staging site).
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url)), out = fileURLToPath(new URL('../public/', import.meta.url));
const kind = process.argv[2] || 'dev';                                   // dev | export
const env = process.env.EXPO_PUBLIC_APP_ENV || (kind === 'export' ? 'prod' : 'staging');

rmSync(out, { recursive: true, force: true });
mkdirSync(out + 'js', { recursive: true });
for (const folder of ['start', 'demo']) cpSync(root + folder, out + folder, { recursive: true });
copyFileSync(root + 'js/sitenav.js', out + 'js/sitenav.js');

if (env === 'prod') writeFileSync(out + 'js/config.js', '// prod has no sample logins, so the walkthrough shows none\nwindow.FQ_CONFIG = { trialAccounts: [] };\n');
else {
  const file = fileURLToPath(new URL('../.env.development.local', import.meta.url));
  // a development run reads .env.development.local; a deployed staging site gets the same three from the build's environment (CI variables),
  // because staging's sample logins are meant to be shown there. Prod never reaches this branch.
  const fromFile = kind === 'dev' && existsSync(file) ? Object.fromEntries(readFileSync(file, 'utf8').split('\n').map((l) => l.match(/^(EXPO_PUBLIC_STAGING_\w+)=(.*)$/)).filter(Boolean).map((m) => [m[1], m[2]])) : {};
  const vars = { ...Object.fromEntries(Object.entries(process.env).filter(([k, v]) => /^EXPO_PUBLIC_STAGING_\w+_PASSWORD$/.test(k) && v)), ...fromFile };
  const accounts = [['owner', 'Owner', 'Prozone Owner', '9000000001'], ['trainer', 'Trainer', 'Priya Raman', '9000000011'], ['member', 'Member', 'Arjun Mehta', '9000000101']]
    .map(([as, label, name, phone]) => ({ as, label, name, phone, password: vars['EXPO_PUBLIC_STAGING_' + as.toUpperCase() + '_PASSWORD'] })).filter((a) => a.password);
  writeFileSync(out + 'js/config.js', '// written by scripts/site-pages.mjs for staging; never commit\nwindow.FQ_CONFIG = ' + JSON.stringify({ trialAccounts: accounts }, null, 2) + ';\n');
}
console.log(`Walkthrough and demo pages copied (${env}).`);
