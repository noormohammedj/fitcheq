import { scrubData, scrubString, scrubUrl, scrubValue } from './scrub';

describe('scrubString', () => {
  test.each([
    ['call 9876543210 now', 'call [phone] now'],
    ['+91 98765 43210', '[phone]'],
    ['+919876543210', '[phone]'],
    ['9000000103@login.fitcheq.inraasolution.com failed', '[email] failed'],
    ['Password: Fit-tkgh-h3c2', 'Password: [password]'],
    ['Authorization: Bearer abc.def-ghi_123', 'Authorization: Bearer [token]'],
    ['key sb_publishable_oY3NPj09LV_wsKum4t20tg_f8fWAssB here', 'key [key] here'],
    ['order 123456789012 shipped', 'order [number] shipped'],
  ])('%s', (input, expected) => expect(scrubString(input)).toBe(expected));

  test('removes a JWT', () => {
    const jwt = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl5cnhqc3FobWZvbmN1bmp1cmdhIn0.pp4huY6OKrDipxBQV';
    expect(scrubString('token ' + jwt)).toBe('token [token]');
  });
  test('keeps harmless text, small numbers and decimals', () => {
    expect(scrubString('fq_members 200 in 345 ms, version 1.0.0, weight 72.5')).toBe('fq_members 200 in 345 ms, version 1.0.0, weight 72.5');
  });
  test('cuts very long text', () => expect(scrubString('x'.repeat(2000)).length).toBeLessThan(510));
});

describe('scrubUrl', () => {
  test('keeps the path, drops every query value', () => {
    expect(scrubUrl('https://x.supabase.co/rest/v1/fq_members?select=*&phone=eq.9876543210&id=eq.abc')).toBe('https://x.supabase.co/rest/v1/fq_members?select&phone&id');
  });
  test('survives a relative or broken address', () => expect(scrubUrl('/rest/v1/a?phone=9876543210')).toBe('/rest/v1/a'));
});

describe('scrubValue', () => {
  test('hides the value of sensitive keys, whatever they hold', () => {
    expect(scrubValue({ phone: '1', password: 'x', full_name: 'Arjun Mehta', email: 'a@b.co', token: 't', Authorization: 'z', apikey: 'k', status: 200, table: 'fq_members', label: 'Arjun', text: 'hello' }))
      .toEqual({ phone: '[redacted]', password: '[redacted]', full_name: '[redacted]', email: '[redacted]', token: '[redacted]', Authorization: '[redacted]', apikey: '[redacted]', status: 200, table: 'fq_members', label: '[redacted]', text: '[redacted]' });
  });
  test('cleans nested values, arrays and errors', () => {
    expect(scrubValue({ rows: [{ note: 'call 9876543210' }], err: new Error('bad 9876543210') })).toEqual({ rows: [{ note: 'call [phone]' }], err: { type: 'Error', message: 'bad [phone]' } });
  });
  test('limits depth and size', () => {
    const deep = { a: { b: { c: { d: { e: 1 } } } } };
    expect(JSON.stringify(scrubValue(deep))).toContain('[deep]');
    expect((scrubValue(Array.from({ length: 100 }, (_, i) => i)) as number[]).length).toBe(20);
  });
  test('scrubData leaves undefined alone', () => expect(scrubData(undefined)).toBeUndefined());
});
