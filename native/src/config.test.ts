import { CONFIG } from './config';

test('the trial logins match the current web app (js/config.js)', () => {
  expect(CONFIG.trialAccounts.map((a) => a.phone)).toEqual(['9000000001', '9000000011', '9000000101']);
  expect(CONFIG.loginDomain).toBe('login.fitcheq.inraasolution.com');
});
