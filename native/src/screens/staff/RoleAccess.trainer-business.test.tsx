// FIT-146: trainer types /business: the old flat addresses no longer exist.
import { opens, shown, visit } from './roleAccessHarness';

test('trainer types /business', async () => {
  visit('trainer', '/business');
  expect(await shown()).toBe(opens('/staff/today'));
});
