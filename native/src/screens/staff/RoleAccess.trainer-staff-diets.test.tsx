// FIT-146: trainer types /staff/diets: Diets is a trainer page, so it opens.
import { opens, shown, visit } from './roleAccessHarness';

test('trainer types /staff/diets', async () => {
  visit('trainer', '/staff/diets');
  expect(await shown()).toBe(opens('/staff/diets'));
});
