// FIT-146: trainer types /staff/events: Events is switched off for everyone.
import { opens, shown, visit } from './roleAccessHarness';

test('trainer types /staff/events', async () => {
  visit('trainer', '/staff/events');
  expect(await shown()).toBe(opens('/staff/today'));
});
