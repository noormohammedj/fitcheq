// FIT-146: member types /member/diet: a member opens a member page.
import { opens, shown, visit } from './roleAccessHarness';

test('member types /member/diet', async () => {
  visit('member', '/member/diet');
  expect(await shown()).toBe(opens('/member/diet'));
});
