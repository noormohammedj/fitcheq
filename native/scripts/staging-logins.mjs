// Copies the three staging trial passwords into .env.development.local (git-ignored) so the sign-in screen can offer them in development.
//   npm run staging:logins      then start the app again
import { readFileSync, writeFileSync } from 'node:fs';

const rows = readFileSync(new URL('../../.secrets/staging.trial-logins.md', import.meta.url), 'utf8').split('\n').map((l) => l.split('|').map((c) => c.trim()));
const lines = [['OWNER', '9000000001'], ['TRAINER', '9000000011'], ['MEMBER', '9000000101']].map(([role, mobile]) => {
  const password = rows.find((c) => c[3] === mobile)?.[4];
  if (!password) { console.error('Stopped: no login for ' + mobile + ' in .secrets/staging.trial-logins.md'); process.exit(1); }
  return 'EXPO_PUBLIC_STAGING_' + role + '_PASSWORD=' + password;
});
writeFileSync(new URL('../.env.development.local', import.meta.url), '# staging trial logins, written by scripts/staging-logins.mjs; never commit\n' + lines.join('\n') + '\n', { mode: 0o600 });
console.log('Wrote .env.development.local with the three staging trial logins.');
