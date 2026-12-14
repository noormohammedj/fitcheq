// Diet templates and the Workouts library. The expected text and numbers were read from the old web app running on the same sample data
// (localhost:8737, #preview=owner), not taken from this app's own output. Clock fixed to Sunday 6 Dec 2026 10:00, so "this week" starts Mon 30 Nov.
import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { getClient, setClient } from '@/lib/supabase';
import TemplatesScreen from './TemplatesScreen';
import WorkoutsScreen from './WorkoutsScreen';
import { FAKE, mountStaff, resize } from './testUtils';

const mockNavigate = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ navigate: mockNavigate }), usePathname: () => '/staff/diets' }));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn().mockResolvedValue(true) }));

beforeEach(() => { jest.useFakeTimers(FAKE); mockNavigate.mockClear(); });
afterEach(() => { jest.useRealTimers(); setClient(null); });
afterAll(() => resize(1280));

const type = (label: string, v: string) => fireEvent.changeText(screen.getByLabelText(label), v);
const toastShows = (msg: string) => waitFor(() => expect(screen.getByText(msg)).toBeTruthy());
const val = (label: string) => screen.getByLabelText(label).props.value as string;
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MEALS = ['Breakfast', 'Mid-morning', 'Lunch', 'Evening snack', 'Dinner'];
const filled = () => MEALS.reduce((n, m) => n + DAYS.filter((d) => val(d + ' ' + m)).length, 0);
const week = async (label: string, text: string) => { await fireEvent.press(screen.getByRole('radio', { name: label })); await screen.findByText(text); };
const savedItems = async (weekStart: string, diet = 'veg') => {
  const { data } = await getClient().from('fq_diet_plans').select('id, fq_diet_items(*)').eq('week_start', weekStart).eq('diet_type', diet).maybeSingle();
  return (data?.fq_diet_items ?? []) as { day: number; meal: string; items: string; kcal: number | null }[];
};

describe('Diet templates', () => {
  const open = (role: 'owner' | 'trainer' = 'owner', w = 1280) => mountStaff(role, <TemplatesScreen />, 'Week of 30 Nov 2026 · saved', w);

  test('says what the page is for, and has the three buttons and the two switches', async () => {
    await open();
    expect(screen.getByText('Starting points only. Members get the meals you set on their own page; use “Fill from template” there and then adjust for each person.')).toBeTruthy();
    for (const b of ['Paste from sheet', 'Copy last week', 'Save template']) expect(screen.getByRole('button', { name: b })).toBeTruthy();
    for (const r of ['Vegetarian', 'Non-veg', 'Last week', 'This week', 'Next week', 'Week after']) expect(screen.getByRole('radio', { name: r })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Vegetarian' }).props.accessibilityState.selected).toBe(true);
    expect(screen.getByRole('radio', { name: 'This week' }).props.accessibilityState.selected).toBe(true);
  });

  test('the grid has the week’s days with their dates and the five meals with their times', async () => {
    await open();
    for (const h of ['Mon 30', 'Tue 1', 'Wed 2', 'Thu 3', 'Fri 4', 'Sat 5', 'Sun 6']) expect(screen.getByText(h)).toBeTruthy();
    for (const [m, t] of [['Breakfast', '8:00'], ['Mid-morning', '11:00'], ['Lunch', '13:30'], ['Evening snack', '17:00'], ['Dinner', '20:30']]) { expect(screen.getByText(m)).toBeTruthy(); expect(screen.getByText(t)).toBeTruthy(); }
  });

  test('this week’s vegetarian template: every meal and its kcal as the old page shows', async () => {
    await open();
    const want: Record<string, [string, string][]> = {
      Breakfast: [['Moong dal chilla ×2, mint chutney', '310'], ['Vegetable poha with peanuts', '330'], ['Ragi dosa ×2, sambar', '340'], ['Idli ×3, sambar', '330'], ['Oats upma with vegetables', '300'], ['Paneer bhurji 80 g, 1 phulka', '380'], ['Besan chilla ×2, curd', '320']],
      'Mid-morning': [['Buttermilk, 1 apple', '140'], ['Sprouts chaat, 1 cup', '160'], ['Greek yogurt 150 g', '140'], ['Roasted chana 30 g, green tea', '130'], ['Papaya bowl', '110'], ['Coconut water, 10 almonds', '130'], ['Whey, 1 scoop in water', '120']],
      Lunch: [['2 phulka, dal, palak paneer, salad', '560'], ['Brown rice, rajma, cucumber salad', '520'], ['Millet pongal, sambar, beans poriyal', '480'], ['Soya pulao, raita', '500'], ['2 phulka, chana masala, salad', '520'], ['Curd rice, poriyal, sundal', '470'], ['Veg biryani (small), raita', '540']],
      'Evening snack': [['Roasted makhana, black coffee', '120'], ['Paneer tikka 80 g', '210'], ['Chickpea sundal', '180'], ['Fruit bowl', '120'], ['Peanut chikki (small), tea', '150'], ['Corn chaat', '160'], ['Buttermilk, 2 khakhra', '140']],
      Dinner: [['2 phulka, mixed dal, bhindi', '430'], ['Grilled paneer 100 g, sautéed veg', '400'], ['Tofu stir-fry, quinoa', '420'], ['Ragi mudde, keerai kootu', '380'], ['Vegetable khichdi, curd', '410'], ['2 phulka, paneer bhurji, salad', '450'], ['Moong dal soup, 1 phulka, salad', '340']],
    };
    for (const m of MEALS) DAYS.forEach((d, i) => { expect(val(d + ' ' + m)).toBe(want[m][i][0]); expect(val(d + ' ' + m + ' kcal')).toBe(want[m][i][1]); });
    expect(filled()).toBe(35);
  });

  test('Non-veg shows its own meals', async () => {
    await open();
    await fireEvent.press(screen.getByRole('radio', { name: 'Non-veg' }));
    await waitFor(() => expect(val('Monday Breakfast')).toBe('Egg-white omelette (4), 2 toast'));
    expect(val('Monday Breakfast kcal')).toBe('320'); expect(val('Tuesday Breakfast')).toBe('Masala omelette (2 eggs), 1 phulka'); expect(val('Tuesday Breakfast kcal')).toBe('330');
    expect(val('Monday Lunch')).toBe('Grilled chicken 150 g, rice, rasam'); expect(val('Monday Lunch kcal')).toBe('560');
    expect(val('Tuesday Dinner')).toBe('Tandoori fish 150 g, greens'); expect(val('Tuesday Dinner kcal')).toBe('360');
    expect(val('Monday Mid-morning')).toBe('Buttermilk, 1 apple');                     // some meals are the same in both diets
    expect(screen.getByRole('radio', { name: 'Non-veg' }).props.accessibilityState.selected).toBe(true);
  });

  test('the week switch moves the dates, the saved or empty note and the meals', async () => {
    await open();
    await week('Last week', 'Week of 23 Nov 2026 · saved');
    expect(screen.getByText('Mon 23')).toBeTruthy(); expect(screen.getByText('Sun 29')).toBeTruthy();
    expect(val('Monday Breakfast')).toBe('Besan chilla ×2, curd'); expect(val('Monday Breakfast kcal')).toBe('320'); expect(val('Tuesday Lunch')).toBe('2 phulka, dal, palak paneer, salad');
    await week('Next week', 'Week of 7 Dec 2026 · saved');
    expect(screen.getByText('Mon 7')).toBeTruthy(); expect(screen.getByText('Sun 13')).toBeTruthy();
    expect(val('Monday Breakfast')).toBe('Vegetable poha with peanuts'); expect(val('Tuesday Breakfast')).toBe('Ragi dosa ×2, sambar'); expect(val('Tuesday Lunch kcal')).toBe('480'); expect(val('Wednesday Lunch kcal')).toBe('500');
    await week('Week after', 'Week of 14 Dec 2026 · empty');
    expect(filled()).toBe(0);
    await week('This week', 'Week of 30 Nov 2026 · saved');
    expect(val('Monday Breakfast')).toBe('Moong dal chilla ×2, mint chutney');
  });

  test('a trainer has the same page', async () => {
    await open('trainer');
    expect(screen.getByRole('button', { name: 'Save template' })).toBeTruthy(); expect(val('Sunday Dinner')).toBe('Moong dal soup, 1 phulka, salad');
  });

  test('on a phone the grid scrolls sideways and has everything', async () => {
    await open('owner', 390);
    expect(screen.getByText('Sun 6')).toBeTruthy(); expect(val('Friday Lunch')).toBe('2 phulka, chana masala, salad'); expect(screen.getByRole('button', { name: 'Save template' })).toBeTruthy();
  });

  test('Save needs at least one meal', async () => {
    await open();
    await week('Week after', 'Week of 14 Dec 2026 · empty');
    await fireEvent.press(screen.getByRole('button', { name: 'Save template' }));
    await toastShows('Add at least one meal before saving');
    expect(screen.getByText('Week of 14 Dec 2026 · empty')).toBeTruthy();
    expect(await savedItems('2026-12-14')).toHaveLength(0);
  });

  test('saving an empty week creates its template with only the meals that have text', async () => {
    await open();
    await week('Week after', 'Week of 14 Dec 2026 · empty');
    await type('Monday Breakfast', '  Poha with peanuts  '); await type('Monday Breakfast kcal', '300');
    await type('Friday Dinner', 'Soup and salad');                   // no kcal
    await fireEvent.press(screen.getByRole('button', { name: 'Save template' }));
    await toastShows('Template saved');
    await waitFor(() => expect(screen.getByText('Week of 14 Dec 2026 · saved')).toBeTruthy());
    const rows = (await savedItems('2026-12-14')).sort((a, b) => a.day - b.day);
    expect(rows).toEqual([expect.objectContaining({ day: 0, meal: 'breakfast', items: 'Poha with peanuts', kcal: 300 }), expect.objectContaining({ day: 4, meal: 'dinner', items: 'Soup and salad', kcal: null })]);
    expect(val('Monday Breakfast')).toBe('Poha with peanuts'); expect(val('Friday Dinner kcal')).toBe('');
    expect(await savedItems('2026-12-14', 'nonveg')).toHaveLength(0);            // only that diet's template
  });

  test('saving again replaces the template: an emptied meal is gone and a cleared kcal is no number', async () => {
    await open();
    expect(await savedItems('2026-11-30')).toHaveLength(35);
    await type('Monday Breakfast', ''); await type('Tuesday Breakfast kcal', ''); await type('Wednesday Lunch', 'Curd rice and pickle');
    await fireEvent.press(screen.getByRole('button', { name: 'Save template' }));
    await toastShows('Template saved');
    await waitFor(async () => expect(await savedItems('2026-11-30')).toHaveLength(34));
    const rows = await savedItems('2026-11-30');
    expect(rows.find((r) => r.day === 0 && r.meal === 'breakfast')).toBeUndefined();
    expect(rows.find((r) => r.day === 1 && r.meal === 'breakfast')?.kcal).toBeNull();
    expect(rows.find((r) => r.day === 2 && r.meal === 'lunch')).toEqual(expect.objectContaining({ items: 'Curd rice and pickle', kcal: 480 }));
    await waitFor(() => expect(val('Monday Breakfast')).toBe(''));
  });

  test('Copy last week fills the grid from the week before and waits for Save', async () => {
    await open();
    await week('Week after', 'Week of 14 Dec 2026 · empty');
    await fireEvent.press(screen.getByRole('button', { name: 'Copy last week' }));
    await toastShows('Copied. Check it, then press Save.');
    expect(filled()).toBe(35);
    expect(val('Monday Breakfast')).toBe('Vegetable poha with peanuts'); expect(val('Monday Breakfast kcal')).toBe('330'); expect(val('Tuesday Breakfast')).toBe('Ragi dosa ×2, sambar');
    expect(screen.getByText('Week of 14 Dec 2026 · empty')).toBeTruthy();
    expect(await savedItems('2026-12-14')).toHaveLength(0);                       // nothing is saved until Save
    await fireEvent.press(screen.getByRole('button', { name: 'Save template' }));
    await toastShows('Template saved');
    expect(await savedItems('2026-12-14')).toHaveLength(35);
  });

  test('Copy last week says so when the week before has no template', async () => {
    await open();
    await week('Last week', 'Week of 23 Nov 2026 · saved');
    await fireEvent.press(screen.getByRole('button', { name: 'Copy last week' }));
    await toastShows('There is no template for the week before to copy');
    expect(val('Monday Breakfast')).toBe('Besan chilla ×2, curd');                 // unchanged
  });

  describe('Paste from sheet', () => {
    const paste = async (text: string) => {
      await fireEvent.press(screen.getByRole('button', { name: 'Paste from sheet' }));
      await screen.findByText('Paste from a spreadsheet');
      await fireEvent.changeText(screen.getByLabelText('Rows'), text);
      await fireEvent.press(screen.getByRole('button', { name: 'Fill the template' }));
    };

    test('explains the format', async () => {
      await open();
      await fireEvent.press(screen.getByRole('button', { name: 'Paste from sheet' }));
      await screen.findByText('Paste from a spreadsheet');
      expect(screen.getByText('One row per meal: day, meal, items, kcal. Day is Mon–Sun; meal is Breakfast, Mid-morning, Lunch, Snack or Dinner.')).toBeTruthy();
    });
    test('fills the matching meals, counts them, and keeps the rest as it was', async () => {
      await open();
      await paste('Mon\tBreakfast\tPoha\t300\nTue,Lunch,"Rice, dal",450\nxyz\tBreakfast\tignored\t1\nWed\tSnack\tChikki\tabc\nThu\tDinner\tSoup');
      await toastShows('4 meals filled. Press Save.');
      expect(screen.queryByText('Paste from a spreadsheet')).toBeNull();
      expect(val('Monday Breakfast')).toBe('Poha'); expect(val('Monday Breakfast kcal')).toBe('300');
      expect(val('Tuesday Lunch')).toBe('Rice, dal'); expect(val('Tuesday Lunch kcal')).toBe('450');
      expect(val('Wednesday Evening snack')).toBe('Chikki'); expect(val('Wednesday Evening snack kcal')).toBe('');      // "abc" is not a number
      expect(val('Thursday Dinner')).toBe('Soup'); expect(val('Thursday Dinner kcal')).toBe('380');                     // no kcal given, so the old one stays
      expect(val('Friday Breakfast')).toBe('Oats upma with vegetables');
      expect(await savedItems('2026-11-30')).toHaveLength(35);                       // not saved yet
      expect((await savedItems('2026-11-30')).find((r) => r.day === 0 && r.meal === 'breakfast')?.items).toBe('Moong dal chilla ×2, mint chutney');
    });
    test('says when no row matched', async () => {
      await open();
      await paste('Day,Meal,Items\nsome words');
      await toastShows('No rows matched the format');
      expect(val('Monday Breakfast')).toBe('Moong dal chilla ×2, mint chutney');
    });
  });
});

describe('Workouts', () => {
  const open = (w = 1280) => mountStaff('owner', <WorkoutsScreen />, 'Full body A', w);
  const card = (name: string) => screen.getByText(name).parent!;
  const LIB: [string, string, [string, string][]][] = [
    ['Full body A', 'Strength · 50 min', [['Goblet squat', '4 × 10'], ['Dumbbell bench press', '4 × 10'], ['Seated row', '3 × 12'], ['Romanian deadlift', '3 × 10'], ['Plank', '3 × 40 s']]],
    ['HIIT 30 + core', 'Fat loss · 30 min', [['Air bike sprints', '10 × 20 s'], ['Kettlebell swings', '4 × 15'], ['Burpees', '3 × 10'], ['Dead bug', '3 × 12 each side']]],
    ['Legs', 'Muscle gain · 60 min', [['Back squat', '5 × 5'], ['Bulgarian split squat', '3 × 8 each leg'], ['Leg extension', '3 × 12'], ['Calf raise', '4 × 15']]],
    ['Lower body + incline walk', 'Fat loss · 55 min', [['Leg press', '4 × 12'], ['Walking lunges', '3 × 12 each leg'], ['Leg curl', '3 × 12'], ['Incline walk', '20 min at 10%']]],
    ['Mobility and recovery', 'Recovery · 30 min', [['Mobility flow', '15 min'], ['Foam rolling', '10 min'], ['Easy cycling', '10 min']]],
    ['Pull', 'Muscle gain · 60 min', [['Deadlift', '5 × 5'], ['Lat pulldown', '4 × 10'], ['Chest-supported row', '4 × 10'], ['Hammer curl', '3 × 12']]],
    ['Push', 'Muscle gain · 60 min', [['Bench press', '5 × 5'], ['Shoulder press', '4 × 8'], ['Cable fly', '3 × 12'], ['Assisted dips', '3 × 8']]],
  ];

  test('lists the library by name, each with its focus, minutes and exercises, as the old page does', async () => {
    await open();
    expect(screen.getByText('Your library. Pick one when planning a member’s day.')).toBeTruthy();
    const flat = JSON.stringify(screen.toJSON()), at = LIB.map(([n]) => flat.indexOf('"' + n + '"'));
    expect(at.every((i) => i >= 0)).toBe(true); expect([...at].sort((a, b) => a - b)).toEqual(at);
    for (const [name, line, exs] of LIB) {
      const c = within(card(name));
      expect(c.getByText(line)).toBeTruthy();
      for (const [e, sets] of exs) expect(within(c.getByText(e).parent!).getByText(sets)).toBeTruthy();      // the sets sit in the same row as the exercise
    }
    expect(screen.getAllByRole('button', { name: 'Edit' })).toHaveLength(7); expect(screen.getAllByRole('button', { name: 'Delete' })).toHaveLength(7);
  });

  test('on a phone the cards stack', async () => {
    await open(390);
    expect(screen.getByText('Push')).toBeTruthy(); expect(screen.getByRole('button', { name: 'New workout' })).toBeTruthy();
  });

  test('Edit shows the workout with its exercises one per line, and a change shows on the card', async () => {
    await open();
    await fireEvent.press(within(card('Legs')).getByRole('button', { name: 'Edit' }));
    await screen.findByText('Edit workout');
    expect(val('Name')).toBe('Legs'); expect(val('Focus')).toBe('Muscle gain'); expect(val('Minutes')).toBe('60');
    expect(val('Exercises: one per line, “name | sets”')).toBe('Back squat | 5 × 5\nBulgarian split squat | 3 × 8 each leg\nLeg extension | 3 × 12\nCalf raise | 4 × 15');
    await type('Minutes', '65'); await type('Exercises: one per line, “name | sets”', 'Back squat | 5 x 5\nHip thrust | 4 x 10\nPlank');
    await fireEvent.press(screen.getByRole('button', { name: 'Save workout' }));
    await toastShows('Workout saved');
    await waitFor(() => expect(screen.getByText('Hip thrust')).toBeTruthy());
    const c = within(card('Legs'));
    expect(c.getByText('Muscle gain · 65 min')).toBeTruthy(); expect(c.getByText('4 x 10')).toBeTruthy(); expect(c.getByText('Plank')).toBeTruthy();
    expect(c.queryByText('Calf raise')).toBeNull();
  });

  test('New workout starts blank, needs a name, and the new workout joins the list', async () => {
    await open();
    await fireEvent.press(screen.getByRole('button', { name: 'New workout' }));
    await screen.findByText('New workout', { exact: true }).catch(() => undefined);
    await screen.findByLabelText('Exercises: one per line, “name | sets”');
    expect(val('Name')).toBe(''); expect(val('Exercises: one per line, “name | sets”')).toBe('');
    await fireEvent.press(screen.getByRole('button', { name: 'Save workout' }));
    await toastShows('Enter the name');
    await type('Name', 'Core burner'); await type('Focus', 'Fat loss'); await type('Minutes', '20');
    await type('Exercises: one per line, “name | sets”', 'Crunch | 3 x 20\n\n  Leg raise | 3 x 15  \nPlank');
    await fireEvent.press(screen.getByRole('button', { name: 'Save workout' }));
    await toastShows('Workout saved');
    await waitFor(() => expect(screen.getByText('Core burner')).toBeTruthy());
    const c = within(card('Core burner'));
    expect(c.getByText('Fat loss · 20 min')).toBeTruthy(); expect(c.getByText('Crunch')).toBeTruthy(); expect(c.getByText('3 x 20')).toBeTruthy(); expect(c.getByText('Leg raise')).toBeTruthy(); expect(c.getByText('Plank')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Edit' })).toHaveLength(8);
  });

  test('Delete removes the workout straight away', async () => {
    await open();
    await fireEvent.press(within(card('Pull')).getByRole('button', { name: 'Delete' }));
    await toastShows('Deleted');
    await waitFor(() => expect(screen.queryByText('Chest-supported row')).toBeNull());
    expect(screen.getByText('Push')).toBeTruthy(); expect(screen.getAllByRole('button', { name: 'Delete' })).toHaveLength(6);
  });
});
