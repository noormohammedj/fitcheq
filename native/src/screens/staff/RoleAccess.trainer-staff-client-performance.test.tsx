// FIT-146: trainer types /staff/client-performance: Client performance is a trainer page, so it opens.
import { opens, shown, visit } from './roleAccessHarness';

test('trainer types /staff/client-performance', async () => {
  visit('trainer', '/staff/client-performance');
  expect(await shown()).toBe(opens('/staff/client-performance'));
});
