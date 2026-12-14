// FIT-146: owner types /member/today: an owner has no member pages.
import { opens, shown, visit } from './roleAccessHarness';

test('owner types /member/today', async () => {
  visit('owner', '/member/today');
  expect(await shown()).toBe(opens('/staff/business'));
});
