// The opening-hours form's checks and messages, ported from readHours() in js/staff.js. The message wording is the old app's.
import { copyMonday, defaultSchedule, readHours, rowsOf, type HourRow } from './hoursForm';

const open = (): HourRow => ({ closed: false, a1: '05:30', b1: '10:30', a2: '16:00', b2: '22:00' });
const week = (over: Record<number, Partial<HourRow>> = {}): HourRow[] => Array.from({ length: 7 }, (_, i) => ({ ...open(), ...(over[i] || {}) }));

describe('the default schedule', () => {
  test('is 5:30–10:30 and 4–10 pm on weekdays and Saturday, 6 am to noon on Sunday', () => {
    const d = defaultSchedule();
    expect(d).toHaveLength(7);
    for (let i = 0; i < 6; i++) expect(d[i]).toEqual({ closed: false, slots: [['05:30', '10:30'], ['16:00', '22:00']] });
    expect(d[6]).toEqual({ closed: false, slots: [['06:00', '12:00']] });
  });
  test('turns into form rows and back without change', () => {
    expect(rowsOf(defaultSchedule())[6]).toEqual({ closed: false, a1: '06:00', b1: '12:00', a2: '', b2: '' });
    expect(readHours(rowsOf(defaultSchedule()))).toEqual(defaultSchedule());
  });
});

describe('readHours', () => {
  test('keeps two sessions, one session, or none for a closed day', () => {
    const sc = readHours(week({ 1: { a2: '', b2: '' }, 2: { closed: true } }));
    expect(sc[0].slots).toEqual([['05:30', '10:30'], ['16:00', '22:00']]);
    expect(sc[1].slots).toEqual([['05:30', '10:30']]);
    expect(sc[2]).toEqual({ closed: true, slots: [] });       // a closed day keeps no slots, even if times are filled in
  });
  test('the evening alone is fine (no morning session)', () => {
    expect(readHours(week({ 3: { a1: '', b1: '' } }))[3].slots).toEqual([['16:00', '22:00']]);
  });
  test('a session needs both its opening and closing time', () => {
    expect(() => readHours(week({ 0: { b1: '' } }))).toThrow('Monday: fill both the opening and closing time');
    expect(() => readHours(week({ 4: { a2: '' } }))).toThrow('Friday: fill both the opening and closing time');
  });
  test('closing must be after opening', () => {
    expect(() => readHours(week({ 1: { b1: '05:30' } }))).toThrow('Tuesday: closing time must be after opening time');
    expect(() => readHours(week({ 5: { b2: '15:00' } }))).toThrow('Saturday: closing time must be after opening time');
  });
  test('the evening session may not start before the morning one ends', () => {
    expect(() => readHours(week({ 2: { a2: '10:00' } }))).toThrow('Wednesday: the evening session overlaps the morning one');
    expect(readHours(week({ 2: { a2: '10:30' } }))[2].slots).toHaveLength(2);           // starting exactly when it ends is allowed
  });
  test('an open day needs hours, a closed day does not', () => {
    expect(() => readHours(week({ 6: { a1: '', b1: '', a2: '', b2: '' } }))).toThrow('Sunday: add opening hours or tick Closed');
    expect(readHours(week({ 6: { closed: true, a1: '', b1: '', a2: '', b2: '' } }))[6]).toEqual({ closed: true, slots: [] });
  });
  test('reports the first problem in day order', () => {
    expect(() => readHours(week({ 4: { b1: '' }, 1: { b1: '05:00' } }))).toThrow('Tuesday: closing time must be after opening time');
  });
  test('a closed day with a half-filled session is still reported, as in the old form', () => {
    expect(() => readHours(week({ 0: { closed: true, b1: '' } }))).toThrow('Monday: fill both the opening and closing time');
  });
});

describe('Copy Monday to Tuesday–Saturday', () => {
  test('copies Monday (including Closed) onto Tuesday to Saturday and leaves Sunday alone', () => {
    const rows = week({ 0: { closed: true, a1: '07:00', b1: '09:00', a2: '', b2: '' }, 6: { a1: '08:00', b1: '11:00', a2: '', b2: '' } });
    const out = copyMonday(rows);
    for (let i = 1; i <= 5; i++) expect(out[i]).toEqual(rows[0]);
    expect(out[0]).toEqual(rows[0]); expect(out[6]).toEqual(rows[6]);
    expect(out[1]).not.toBe(out[2]);                       // separate rows, so editing one does not change another
  });
});
