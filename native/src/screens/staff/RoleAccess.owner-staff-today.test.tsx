// FIT-146: owner types /staff/today: the trainer's Today page is not in the owner's menu.
import { opens, shown, visit } from './roleAccessHarness';

test('owner types /staff/today', async () => {
  visit('owner', '/staff/today');
  expect(await shown()).toBe(opens('/staff/business'));
});
