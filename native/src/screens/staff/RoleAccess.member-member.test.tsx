// FIT-146: member types /member: "/member" opens Today.
import { opens, shown, visit } from './roleAccessHarness';

test('member types /member', async () => {
  visit('member', '/member');
  expect(await shown()).toBe(opens('/member/today'));
});
