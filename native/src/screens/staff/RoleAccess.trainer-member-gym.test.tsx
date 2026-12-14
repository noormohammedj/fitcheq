// FIT-146: trainer types /member/gym: trainers have no member pages, so land on Today.
import { opens, shown, visit } from './roleAccessHarness';

test('trainer types /member/gym', async () => {
  visit('trainer', '/member/gym');
  expect(await shown()).toBe(opens('/staff/today'));
});
