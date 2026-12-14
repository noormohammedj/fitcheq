// FIT-146: member types /_sitemap: the router site map is not exposed.
import { opens, shown, visit } from './roleAccessHarness';

test('member types /_sitemap', async () => {
  visit('member', '/_sitemap');
  expect(await shown()).toBe(opens('/member/today'));
});
