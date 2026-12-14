// FIT-146: trainer types /test: an unknown address ends on the first page.
import { opens, shown, visit } from './roleAccessHarness';

test('trainer types /test', async () => {
  visit('trainer', '/test');
  expect(await shown()).toBe(opens('/staff/today'));
});
