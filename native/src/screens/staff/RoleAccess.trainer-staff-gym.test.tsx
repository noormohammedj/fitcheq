// FIT-146: trainer types /staff/gym: Gym is a trainer page (FIT-123), so it opens.
import { opens, shown, visit } from './roleAccessHarness';

test('trainer types /staff/gym', async () => {
  visit('trainer', '/staff/gym');
  expect(await shown()).toBe(opens('/staff/gym'));
});
