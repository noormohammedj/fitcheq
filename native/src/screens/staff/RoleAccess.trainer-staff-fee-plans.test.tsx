// FIT-146: trainer types /staff/fee-plans: Fee plans are owner-only.
import { opens, shown, visit } from './roleAccessHarness';

test('trainer types /staff/fee-plans', async () => {
  visit('trainer', '/staff/fee-plans');
  expect(await shown()).toBe(opens('/staff/today'));
});
