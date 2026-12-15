// Ported from tests/logic.test.mjs: the same cases and expected values, run against the TypeScript port of js/core.js.
// The clock is fixed to Sunday 6 December 2026, 10:00 so dates never drift.
import { addDays, dayIdx, fmt, key, monday, parse, today } from './dates';
import { MEALS, initials, inr, isTrialPhone, kg, num, phone10, phoneDisplay, telLink, waLink } from './format';
import { bmiOf, goalStats, idealOf } from './body';
import { dayHours, hoursSummary, openState, schedOf, t12, type DaySchedule, type Schedule } from './hours';
import { consistency, paidState } from './consistency';

beforeAll(() => { jest.useFakeTimers({ now: new Date(2026, 11, 6, 10, 0, 0) }); });
afterAll(() => { jest.useRealTimers(); });

describe('formatting', () => {
  test('phone10 keeps the last 10 digits', () => {
    expect(phone10('+91 98765-43210')).toBe('9876543210');
    expect(phone10('98765 43210')).toBe('9876543210');
    expect(phone10('12345')).toBe('12345');
    expect(phone10(null)).toBe('');
  });

  test('inr formats paise as rupees with Indian digit grouping', () => {
    expect(inr(280000)).toBe('₹2,800');
    expect(inr(2400000)).toBe('₹24,000');
    expect(inr(12345600)).toBe('₹1,23,456');
    expect(inr(123456700)).toBe('₹12,34,567');
    expect(inr(0)).toBe('₹0');
    expect(inr(null)).toBe('₹0');
    expect(inr(99900)).toBe('₹999');
    expect(inr(-280000)).toBe('-₹2,800');
  });

  test('initials, num and kg', () => {
    expect(initials('Arjun Mehta')).toBe('AM'); expect(initials('madonna')).toBe('M');
    expect(initials('A B C')).toBe('AB'); expect(initials(null)).toBe('?');
    expect(num(null)).toBeNull(); expect(num('')).toBeNull(); expect(num('5.5')).toBe(5.5); expect(num(0)).toBe(0);
    expect(kg(null)).toBe('—'); expect(kg(87.14)).toBe('87.1 kg'); expect(kg('80')).toBe('80.0 kg');
  });

  test('isTrialPhone matches the shared owner and trainer logins', () => {
    expect(isTrialPhone('9000000001')).toBe(true); expect(isTrialPhone('9000000011')).toBe(true); expect(isTrialPhone(9000000012)).toBe(true);
    expect(isTrialPhone('9876543210')).toBe(false); expect(isTrialPhone('90000000')).toBe(false); expect(isTrialPhone(null)).toBe(false);
  });

  // KNOWN BUG, kept as in the web app: the pattern stops at 9000000099, so the trial member logins (9000000101 and up) are not covered.
  // `test.failing` passes while the bug exists and fails once it is fixed, which is the signal to turn it into a normal test.
  test.failing('isTrialPhone also matches the trial member logins', () => {
    expect(isTrialPhone('9000000101')).toBe(true); expect(isTrialPhone(9000000104)).toBe(true);
  });

  test('phoneDisplay shows every stored form the same way, telLink dials it with +91', () => {
    expect(phoneDisplay('9000000011')).toBe('+91 90000 00011');
    expect(phoneDisplay('+91 90000 00001')).toBe('+91 90000 00001');
    expect(phoneDisplay('')).toBe('');
    expect(telLink('+91 90000 00001')).toBe('tel:+919000000001');
  });
  test('waLink builds a wa.me link with an encoded message', () => {
    expect(waLink('98765 43210', 'Hi there & welcome')).toBe('https://wa.me/919876543210?text=Hi%20there%20%26%20welcome');
  });

  test('the five meal slots keep their names and times', () => {
    expect(MEALS.map((m) => m[0])).toEqual(['breakfast', 'midmorning', 'lunch', 'snack', 'dinner']);
    expect(MEALS.map((m) => m[2])).toEqual(['8:00', '11:00', '13:30', '17:00', '20:30']);
  });
});

describe('dates', () => {
  test('key and parse round-trip, fmt shortens', () => {
    expect(key(parse('2026-01-05'))).toBe('2026-01-05');
    expect(key(today())).toBe('2026-12-06');
    expect(fmt('2026-12-06')).toBe('6 Dec'); expect(fmt('2026-12-06', true)).toBe('6 Dec 2026');
    expect(fmt(new Date(2027, 0, 1))).toBe('1 Jan');
  });

  test('addDays, monday and dayIdx treat Monday as day 0', () => {
    expect(key(addDays(today(), 30))).toBe('2027-01-05');
    expect(key(addDays(today(), -6))).toBe('2026-11-30');
    expect(key(monday(today()))).toBe('2026-11-30'); // Sunday belongs to the week that started Monday 30 Nov
    expect(key(monday(parse('2026-12-07')))).toBe('2026-12-07');
    expect(dayIdx(parse('2026-12-06'))).toBe(6); expect(dayIdx(parse('2026-12-07'))).toBe(0);
  });
});

describe('goal maths', () => {
  test('goalStats for weight loss', () => {
    const g = goalStats({ start_weight: 92.4, current_weight: 87.1, target_weight: 80 }, 0.8)!;
    expect(g.gain).toBe(false);
    expect(g.moved).toBeCloseTo(5.3, 2); expect(g.toGo).toBeCloseTo(7.1, 2); expect(g.pct).toBeCloseTo(42.74, 2); expect(g.adherence).toBe(0.8);
    expect(g.monthly).toBeCloseTo(2.1, 2); expect(g.fullMonthly).toBeCloseTo(2.79, 2);
    expect(key(g.eta!)).toBe('2027-03-17'); // 7.1 kg at 0.49 kg/week is 101 days away
    expect(key(g.etaFull!)).toBe('2027-02-20'); // at the full 0.65 kg/week it is 76 days
  });

  test('goalStats for weight gain', () => {
    const g = goalStats({ start_weight: 52, current_weight: 54.1, target_weight: 57 }, 1)!;
    expect(g.gain).toBe(true);
    expect(g.moved).toBeCloseTo(2.1, 2); expect(g.toGo).toBeCloseTo(2.9, 2); expect(g.pct).toBeCloseTo(42, 2); expect(g.monthly).toBeCloseTo(1.29, 2);
    expect(key(g.eta!)).toBe('2027-02-12'); // 2.9 kg at 0.3 kg/week is 68 days
  });

  test('goalStats assumes 80% adherence when none is given', () => {
    expect(goalStats({ start_weight: 90, current_weight: 88, target_weight: 80 })!.adherence).toBe(0.8);
  });

  test('goalStats edge cases', () => {
    expect(goalStats({ start_weight: 80, current_weight: 80, target_weight: 80 })).toBeNull(); // start equals target
    expect(goalStats({ start_weight: null, current_weight: 80, target_weight: 70 })).toBeNull();
    expect(goalStats({ start_weight: 90, current_weight: null, target_weight: 80 })).toBeNull();
    const back = goalStats({ start_weight: 90, current_weight: 95, target_weight: 80 }, 0.8)!; // moved the wrong way
    expect(back.pct).toBe(0); expect(back.toGo).toBeCloseTo(15, 2);
    const done = goalStats({ start_weight: 90, current_weight: 79, target_weight: 80 }, 0.8)!; // past the target
    expect(done.pct).toBe(100); expect(done.toGo).toBe(0); expect(key(done.eta!)).toBe('2026-12-06');
    expect(goalStats({ start_weight: 90, current_weight: 88, target_weight: 80 }, 0.1)!.eta).toBeNull(); // too slow to project
  });
});

describe('body metrics', () => {
  test('idealOf uses the trainer’s figure or the middle of the Indian healthy BMI range', () => {
    const calc = idealOf({ height_cm: 176 })!;
    expect(calc.set).toBe(false); expect(calc.w).toBeCloseTo(66.6, 2); expect(calc.range).toEqual({ lo: 57, hi: 71 });
    const set = idealOf({ height_cm: 176, ideal_weight: 68 })!;
    expect(set.set).toBe(true); expect(set.w).toBe(68); expect(set.range).toEqual({ lo: 57, hi: 71 });
    expect(idealOf({ ideal_weight: 60 })).toEqual({ w: 60, set: true, range: null });
    expect(idealOf({})).toBeNull();
  });

  test('bmiOf needs both height and weight', () => {
    expect(bmiOf({ height_cm: 176, current_weight: 87.1 })).toBeCloseTo(28.12, 2);
    expect(bmiOf({ current_weight: 87 })).toBeNull(); expect(bmiOf({ height_cm: 170 })).toBeNull();
  });
});

describe('opening hours', () => {
  const day = (...slots: [string, string][]): DaySchedule => ({ closed: false, slots });
  const shut: DaySchedule = { closed: true, slots: [] };
  const week = (f: (i: number) => DaySchedule): Schedule => [0, 1, 2, 3, 4, 5, 6].map(f);

  test('t12 writes 12-hour times', () => {
    expect(t12('05:30')).toBe('5:30 am'); expect(t12('13:00')).toBe('1 pm'); expect(t12('00:00')).toBe('12 am');
    expect(t12('12:00')).toBe('12 pm'); expect(t12('22:15')).toBe('10:15 pm');
  });

  test('schedOf accepts only a 7-day schedule', () => {
    expect(schedOf({ schedule: [] })).toBeNull(); expect(schedOf(null)).toBeNull(); expect(schedOf({ schedule: [1, 2] })).toBeNull();
    const sc = week(() => shut); expect(schedOf({ schedule: sc })).toBe(sc);
  });

  test('dayHours and hoursSummary', () => {
    expect(dayHours(shut)).toBe('Closed'); expect(dayHours(null)).toBe('Closed'); expect(dayHours(day())).toBe('Closed');
    expect(dayHours(day(['05:30', '10:30'], ['16:00', '22:00']))).toBe('5:30 am–10:30 am, 4 pm–10 pm');
    expect(hoursSummary(week((i) => (i === 6 ? shut : day(['06:00', '22:00']))))).toBe('Mon–Sat 6 am–10 pm · Sun Closed');
    expect(hoursSummary(week(() => day(['06:00', '22:00'])))).toBe('Mon–Sun 6 am–10 pm');
    expect(hoursSummary(null)).toBe('');
  });

  test('openState says whether the gym is open and when it next opens', () => {
    const sun = (h: number, m: number) => new Date(2026, 11, 6, h, m); // the mocked day is a Sunday
    const open = week(() => day(['06:00', '22:00']));
    expect(openState(open, sun(10, 0))).toEqual({ open: true, text: 'Open now · closes 10 pm' });
    expect(openState(open, sun(5, 0))).toEqual({ open: false, text: 'Closed now · opens at 6 am' });
    expect(openState(open, sun(22, 0))).toEqual({ open: false, text: 'Closed now · opens tomorrow 6 am' }); // closing time is exclusive
    const split = week(() => day(['05:30', '10:30'], ['16:00', '22:00']));
    expect(openState(split, sun(11, 0))).toEqual({ open: false, text: 'Closed now · opens at 4 pm' });
    expect(openState(split, sun(17, 0))!.open).toBe(true);
    const sunShut = week((i) => (i === 6 ? shut : day(['06:00', '22:00'])));
    expect(openState(sunShut, sun(10, 0))!.text).toBe('Closed now · opens tomorrow 6 am');
    const monTueShut = week((i) => (i === 6 || i === 0 || i === 1 ? shut : day(['07:00', '21:00'])));
    expect(openState(monTueShut, sun(10, 0))!.text).toBe('Closed now · opens Wednesday 7 am');
    expect(openState(week(() => shut), sun(10, 0))).toEqual({ open: false, text: 'Closed' });
    expect(openState(null)).toBeNull();
    expect(openState(open)!.open).toBe(true); // defaults to the (mocked) current time
  });
});

describe('fee status', () => {
  const p = (d: string | null) => paidState({ paid_until: d });
  test('paidState', () => {
    expect(p(null)).toEqual({ cls: 'no', label: 'Not paid', days: null });
    expect(p('2026-12-02')).toEqual({ cls: 'no', label: 'Overdue 4d', days: -4 });
    expect(p('2026-12-05')).toEqual({ cls: 'no', label: 'Overdue 1d', days: -1 });
    expect(p('2026-12-06')).toEqual({ cls: 'wa', label: 'Due in 0d', days: 0 }); // due today
    expect(p('2026-12-13')).toEqual({ cls: 'wa', label: 'Due in 7d', days: 7 }); // the warning window is 7 days
    expect(p('2026-12-14')).toEqual({ cls: 'ok', label: 'Paid till 14 Dec', days: 8 });
  });
});

describe('consistency', () => {
  const wo = (on_date: string, status: string) => ({ on_date, status });
  const lg = (on_date: string, status: string) => ({ on_date, status });

  test('summarises workouts and meals', () => {
    const c = consistency(
      [wo('2026-12-02', 'skipped'), wo('2026-12-03', 'assigned'), wo('2026-12-04', 'done'), wo('2026-12-05', 'done'), wo('2026-12-06', 'assigned')],
      [lg('2026-12-05', 'done'), lg('2026-12-05', 'done'), lg('2026-12-05', 'done'), lg('2026-12-05', 'skipped'), lg('2026-12-06', 'done'), lg('2026-12-06', 'done')],
    );
    expect(c.days).toHaveLength(14); expect(c.days[13].dk).toBe('2026-12-06'); expect(c.days[0].dk).toBe('2026-11-23');
    expect(c.woPlanned).toBe(4); // today's unmarked workout is not counted against them yet
    expect(c.woDone).toBe(2);
    expect(c.mealPct).toBeCloseTo(5 / 6, 9);
    expect(c.lastDone).toBe('2026-12-05'); expect(c.daysSince).toBe(1);
    expect(c.streak).toBe(2); // 4 and 5 Dec done; 3 Dec was never marked
    expect(c.days[13]).toEqual({ dk: '2026-12-06', had: 2, skipped: 0, wo: 'assigned' });
    expect(c.days[12]).toEqual({ dk: '2026-12-05', had: 3, skipped: 1, wo: 'done' });
  });

  test('with no activity', () => {
    const c = consistency([], []);
    expect(c.woPlanned).toBe(0); expect(c.woDone).toBe(0); expect(c.mealPct).toBeNull();
    expect(c.lastDone).toBeNull(); expect(c.daysSince).toBeNull(); expect(c.streak).toBe(0);
  });

  test('counts today’s workout once it is marked, and honours the day window', () => {
    const c = consistency([wo('2026-12-06', 'done'), wo('2026-11-01', 'done')], [], 7);
    expect(c.days).toHaveLength(7); expect(c.woPlanned).toBe(1); expect(c.woDone).toBe(1); expect(c.streak).toBe(1); expect(c.daysSince).toBe(0);
    expect(consistency([wo('2026-12-07', 'done')], []).lastDone).toBeNull(); // a future "done" does not count
  });
});
