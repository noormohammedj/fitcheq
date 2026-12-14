// FIT-146: owner types /test: an unknown address ends on the first page.
import { opens, shown, visit } from './roleAccessHarness';

test('owner types /test', async () => {
  visit('owner', '/test');
  expect(await shown()).toBe(opens('/staff/business'));
});
