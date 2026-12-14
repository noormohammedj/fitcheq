// FIT-146: trainer types /staff/daily: the old staff names no longer exist.
import { opens, shown, visit } from './roleAccessHarness';

test('trainer types /staff/daily', async () => {
  visit('trainer', '/staff/daily');
  expect(await shown()).toBe(opens('/staff/today'));
});
