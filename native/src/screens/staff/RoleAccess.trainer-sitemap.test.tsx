// FIT-146: trainer types /_sitemap: the router site map is not exposed.
import { opens, shown, visit } from './roleAccessHarness';

test('trainer types /_sitemap', async () => {
  visit('trainer', '/_sitemap');
  expect(await shown()).toBe(opens('/staff/today'));
});
