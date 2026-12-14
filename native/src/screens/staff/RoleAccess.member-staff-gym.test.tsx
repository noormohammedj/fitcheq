// FIT-146: member types /staff/gym: members have no staff pages, so land on Today.
import { opens, shown, visit } from './roleAccessHarness';

test('member types /staff/gym', async () => {
  visit('member', '/staff/gym');
  expect(await shown()).toBe(opens('/member/today'));
});
