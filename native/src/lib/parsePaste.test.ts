// "Paste from a spreadsheet": which rows are understood. Ported from pasteSheet() in js/staff.js.
import { parsePaste } from './plan';

describe('parsePaste', () => {
  test('reads tab-separated rows: day, meal, items, kcal', () => {
    expect(parsePaste('Mon\tBreakfast\tIdli\t320')).toEqual([{ day: 0, meal: 'breakfast', items: 'Idli', kcal: '320' }]);
  });
  test('CURRENT BEHAVIOR (same as the old page): commas outside quotes split even a tab-separated row, so unquoted items with a comma lose their tail and the kcal', () => {
    expect(parsePaste('Mon\tBreakfast\tIdli x3, sambar\t320')).toEqual([{ day: 0, meal: 'breakfast', items: 'Idli x3', kcal: '' }]);
    expect(parsePaste('Mon\tBreakfast\t"Idli x3, sambar"\t320')).toEqual([{ day: 0, meal: 'breakfast', items: 'Idli x3, sambar', kcal: '320' }]);   // quoting keeps them together
  });
  test('reads comma-separated rows, keeping commas inside quotes and dropping the quotes', () => {
    expect(parsePaste('Tue, Lunch, "Rice, dal, poriyal", 450')).toEqual([{ day: 1, meal: 'lunch', items: 'Rice, dal, poriyal', kcal: '450' }]);
  });
  test('the day only needs its first three letters, in any case', () => {
    expect(parsePaste('monday\tDinner\tSoup\t200\nSATURDAY,dinner,Salad,150\nsun\tLunch\tRice').map((r) => r.day)).toEqual([0, 5, 6]);
  });
  test('meal names: ignores punctuation and case, and understands Snack and Evening snack', () => {
    const meals = ['Breakfast', 'MID-MORNING', 'mid morning', 'Lunch', 'Snack', 'Evening snack', 'snacks', 'Dinner'].map((m) => parsePaste('Mon\t' + m + '\tx')[0]?.meal);
    expect(meals).toEqual(['breakfast', 'midmorning', 'midmorning', 'lunch', 'snack', 'snack', 'snack', 'dinner']);
  });
  test('skips rows with an unknown day or meal, such as a header row', () => {
    expect(parsePaste('Day\tMeal\tItems\tkcal\nFri\tSupper\tx\t1\nXyz\tLunch\tx\t1\nFri\tLunch\tCurd rice\t400')).toEqual([{ day: 4, meal: 'lunch', items: 'Curd rice', kcal: '400' }]);
  });
  test('kcal is left out when there is none, and is empty when it is not a number', () => {
    const [a, b, c] = parsePaste('Mon\tLunch\tRice\nMon\tDinner\tSoup\tabc\nMon\tBreakfast\tPoha\t310 kcal');
    expect(a).toEqual({ day: 0, meal: 'lunch', items: 'Rice' }); expect('kcal' in a).toBe(false);
    expect(b.kcal).toBe(''); expect(c.kcal).toBe('310');
  });
  test('handles Windows line endings, blank lines, and a row with no items', () => {
    expect(parsePaste('Mon\tLunch\tRice\t400\r\n\r\nTue\tLunch\t\t300')).toEqual([{ day: 0, meal: 'lunch', items: 'Rice', kcal: '400' }, { day: 1, meal: 'lunch', items: '', kcal: '300' }]);
  });
  test('nothing in, nothing out', () => { expect(parsePaste('')).toEqual([]); expect(parsePaste('just some words')).toEqual([]); });
});
