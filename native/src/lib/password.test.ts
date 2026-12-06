// The temporary password has the same shape as the web app's genPass(): "Fit-xxxx-xxxx", from letters and digits that are hard to mix up.
import { genPass } from './password';

test('looks like Fit-xxxx-xxxx', () => { expect(genPass()).toMatch(/^Fit-[a-z0-9]{4}-[a-z0-9]{4}$/); });
test('never uses the look-alike characters 0, 1, i, l or o', () => { for (let i = 0; i < 200; i++) expect(genPass()).not.toMatch(/Fit-.*[01ilo]/); });
test('is built from ten random numbers, mapped onto the allowed alphabet', () => {
  const nums = Uint32Array.from([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);                 // the alphabet starts a b c d e f g h j k
  expect(genPass(() => nums)).toBe('Fit-abcd-efgh');
  expect(genPass(() => Uint32Array.from([31, 32, 33, 34, 35, 36, 37, 38, 39, 40]))).toBe('Fit-abcd-efgh');   // 31 letters, so numbers wrap round
});
test('two calls give different passwords', () => { expect(genPass()).not.toBe(genPass()); });
