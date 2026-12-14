// FIT-146: trainer types /staff/gym-profile: Gym profile is owner-only.
import { opens, shown, visit } from './roleAccessHarness';

test('trainer types /staff/gym-profile', async () => {
  visit('trainer', '/staff/gym-profile');
  expect(await shown()).toBe(opens('/staff/today'));
});
