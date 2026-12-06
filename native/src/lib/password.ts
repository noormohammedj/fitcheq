// A temporary password in the same shape as the web app's genPass(): "Fit-xxxx-xxxx" from letters and digits that are hard to mix up.
import * as Crypto from 'expo-crypto';

const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
export function genPass(random: (n: number) => Uint32Array = (n) => Crypto.getRandomValues(new Uint32Array(n))): string {
  let s = '';
  random(10).forEach((n) => { s += ALPHABET[n % ALPHABET.length]; });
  return 'Fit-' + s.slice(0, 4) + '-' + s.slice(4, 8);
}
