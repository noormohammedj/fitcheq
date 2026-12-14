// FIT-146: trainer types /: "/" sends a trainer to Today.
import { opens, shown, visit } from './roleAccessHarness';

test('trainer types /', async () => {
  visit('trainer', '/');
  expect(await shown()).toBe(opens('/staff/today'));
});
