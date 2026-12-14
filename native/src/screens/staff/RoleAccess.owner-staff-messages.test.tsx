// FIT-146: owner types /staff/messages: Messages is switched off for everyone.
import { opens, shown, visit } from './roleAccessHarness';

test('owner types /staff/messages', async () => {
  visit('owner', '/staff/messages');
  expect(await shown()).toBe(opens('/staff/business'));
});
