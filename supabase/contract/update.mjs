// Regenerates supabase/contract/schema.json from the migrations. Run after a migration is added, and read the diff in review:
//   npm run contract:update
import { writeFileSync } from 'node:fs';
import { snapshotFromMigrations } from './lib.mjs';
writeFileSync(new URL('./schema.json', import.meta.url), JSON.stringify(await snapshotFromMigrations(), null, 2) + '\n');
console.log('Wrote supabase/contract/schema.json');
