// FIT-146: trainer types /staff/trainer-performance: Trainer performance is owner-only.
import { opens, shown, visit } from './roleAccessHarness';

test('trainer types /staff/trainer-performance', async () => {
  visit('trainer', '/staff/trainer-performance');
  expect(await shown()).toBe(opens('/staff/today'));
});
