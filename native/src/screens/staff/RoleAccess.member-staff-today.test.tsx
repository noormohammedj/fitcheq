// FIT-146: member types /staff/today: a staff page is refused to a member.
import { opens, shown, visit } from './roleAccessHarness';

test('member types /staff/today', async () => {
  visit('member', '/staff/today');
  expect(await shown()).toBe(opens('/member/today'));
});
