// FIT-146: member types /: "/" sends a member to Today.
import { opens, shown, visit } from './roleAccessHarness';

test('member types /', async () => {
  visit('member', '/');
  expect(await shown()).toBe(opens('/member/today'));
});
