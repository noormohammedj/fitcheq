// FIT-146: member types /member/gym: the member's own Gym opens.
import { opens, shown, visit } from './roleAccessHarness';

test('member types /member/gym', async () => {
  visit('member', '/member/gym');
  expect(await shown()).toBe(opens('/member/gym'));
});
