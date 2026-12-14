// FIT-146: owner types /staff/gym-profile: the owner opens Gym profile.
import { opens, shown, visit } from './roleAccessHarness';

test('owner types /staff/gym-profile', async () => {
  visit('owner', '/staff/gym-profile');
  expect(await shown()).toBe(opens('/staff/gym-profile'));
});
