// FIT-146: owner types /: "/" sends the owner to Business.
import { opens, shown, visit } from './roleAccessHarness';

test('owner types /', async () => {
  visit('owner', '/');
  expect(await shown()).toBe(opens('/staff/business'));
});
