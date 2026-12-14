// FIT-146: owner types /staff/gym: the owner has Gym profile, not the trainer's Gym, so lands on Business.
import { opens, shown, visit } from './roleAccessHarness';

test('owner types /staff/gym', async () => {
  visit('owner', '/staff/gym');
  expect(await shown()).toBe(opens('/staff/business'));
});
