// FIT-146: member types /test: an unknown address ends on the first page.
import { opens, shown, visit } from './roleAccessHarness';

test('member types /test', async () => {
  visit('member', '/test');
  expect(await shown()).toBe(opens('/member/today'));
});
