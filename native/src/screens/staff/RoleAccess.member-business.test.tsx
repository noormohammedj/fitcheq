// FIT-146: member types /business: the old flat addresses no longer exist.
import { opens, shown, visit } from './roleAccessHarness';

test('member types /business', async () => {
  visit('member', '/business');
  expect(await shown()).toBe(opens('/member/today'));
});
