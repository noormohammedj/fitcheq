// FIT-146: trainer types /staff/business: an owner page is refused to a trainer, who ends on Today.
import { opens, shown, visit } from './roleAccessHarness';

test('trainer types /staff/business', async () => {
  visit('trainer', '/staff/business');
  expect(await shown()).toBe(opens('/staff/today'));
});
