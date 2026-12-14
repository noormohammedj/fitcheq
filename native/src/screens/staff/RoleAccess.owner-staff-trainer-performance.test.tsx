// FIT-146: owner types /staff/trainer-performance: the owner opens Trainer performance.
import { opens, shown, visit } from './roleAccessHarness';

test('owner types /staff/trainer-performance', async () => {
  visit('owner', '/staff/trainer-performance');
  expect(await shown()).toBe(opens('/staff/trainer-performance'));
});
