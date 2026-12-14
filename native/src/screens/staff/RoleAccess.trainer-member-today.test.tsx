// FIT-146: trainer types /member/today: a trainer has no member pages.
import { opens, shown, visit } from './roleAccessHarness';

test('trainer types /member/today', async () => {
  visit('trainer', '/member/today');
  expect(await shown()).toBe(opens('/staff/today'));
});
