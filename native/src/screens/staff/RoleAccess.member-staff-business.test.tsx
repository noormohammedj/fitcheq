// FIT-146: member types /staff/business: a staff page is refused to a member.
import { opens, shown, visit } from './roleAccessHarness';

test('member types /staff/business', async () => {
  visit('member', '/staff/business');
  expect(await shown()).toBe(opens('/member/today'));
});
