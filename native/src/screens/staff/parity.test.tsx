// Behaviour the old web app has that a side-by-side comparison found missing here: the rules of its number boxes
// (digits only, minimum, maximum, whole numbers or one decimal). Layout and screen-reader state are checked in scripts/smoke-web.mjs.
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { saveGoal, saveWeight } from '@/data/member';
import type { MemberData } from '@/data/types';
import { digits, numberProblem } from '@/lib/format';
import { setClient } from '@/lib/supabase';
import { outOfRange } from '@/sheets/MemberSheet';
import FacilitiesScreen from './FacilitiesScreen';
import FeesScreen from './FeesScreen';
import MemberPage from './member/MemberPage';
import { usePeople } from './StaffContext';
import { FAKE, mountStaff } from './testUtils';

jest.mock('expo-router', () => ({ useRouter: () => ({ navigate: jest.fn() }), usePathname: () => '/x' }));
beforeEach(() => jest.useFakeTimers(FAKE));
afterEach(() => { jest.useRealTimers(); setClient(null); });

const type = (label: string, value: string) => fireEvent.changeText(screen.getByLabelText(label), value);
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const says = (text: string) => waitFor(() => expect(screen.getByText(text)).toBeTruthy());

describe('number boxes', () => {
  test('only digits, a point and a minus sign can be typed', () => {
    expect(digits('abc')).toBe('');
    expect(digits('₹1,250.5x')).toBe('1250.5');
    expect(digits('-3')).toBe('-3');
  });
  test('minimum, maximum and step', () => {
    expect(numberProblem('', 0)).toBeNull();
    expect(numberProblem('12', 0)).toBeNull();
    expect(numberProblem('-1', 0)).toBe('range');
    expect(numberProblem('-', 0)).toBe('range');
    expect(numberProblem('9.5', 0)).toBe('step');
    expect(numberProblem('80.1', 20, 350, 0.1)).toBeNull();
    expect(numberProblem('80.55', 20, 350, 0.1)).toBe('step');
  });
  test('heights are whole centimetres and weights have one decimal', () => {
    expect(outOfRange({ height: '170', start: '80.5' })).toBeNull();
    expect(outOfRange({ height: '170.5' })).toBe('Height must be a whole number');
    expect(outOfRange({ start: '80.55' })).toBe('Starting weight can have one decimal place');
    expect(outOfRange({ target: '900' })).toBe('Target weight looks wrong');
  });
  test('a member’s own weight and goal are checked the same way', async () => {
    const S = {} as MemberData;
    await expect(saveWeight(S, 80.55)).rejects.toThrow('Weight can have one decimal place');
    await expect(saveGoal(S, { diet: 'veg', goal: 'fit', target: '70.55', height: '' })).rejects.toThrow('Target weight can have one decimal place');
    await expect(saveGoal(S, { diet: 'veg', goal: 'fit', target: '', height: '170.5' })).rejects.toThrow('Height should be in cm');
  });

  test('facility quantity: letters cannot be typed, and a fraction is refused', async () => {
    await mountStaff('owner', <FacilitiesScreen />, 'Spin bikes');
    await fireEvent.press(screen.getAllByRole('button', { name: 'Edit' })[0]);
    await type('Quantity', 'abc');
    expect(screen.getByLabelText('Quantity').props.value).toBe('');
    await type('Quantity', '1.5');
    await press('Save');
    await says('Quantity must be a whole number');
  });
  test('fee plans take whole rupees and whole months', async () => {
    await mountStaff('owner', <FeesScreen />, 'Quarterly');
    await press('Add plan');
    await type('Name', 'Weekly'); await type('Months', '1.5'); await type('Fee (₹)', '10');
    await press('Save');
    await says('Months must be a whole number');
    await type('Months', '1'); await type('Fee (₹)', '10.5');
    await press('Save');
    await says('Enter the fee in whole rupees');
  });
});

describe('a member’s page', () => {
  function Arjun() {
    const m = usePeople().data?.members.find((x) => x.p.full_name === 'Arjun Mehta');
    return m ? <MemberPage id={m.profile_id} /> : null;
  }
  const open = () => mountStaff('owner', <Arjun />, 'Arjun Mehta');

  test.each([['Breakfast kcal', '-5'], ['Breakfast kcal', '10.5'], ['Breakfast protein', '-5']])('the day is not saved with %s = %s', async (label, value) => {
    await open();
    await waitFor(() => screen.getByLabelText(label));
    await type(label, value);
    await press('Save today');
    await says('Calories and protein must be whole numbers, 0 or more');
  });
  test.each([['-1', 'Fee looks wrong'], ['99.5', 'Enter the fee in whole rupees']])('the member’s fee cannot be %s', async (value, message) => {
    await open();
    await press('Edit');
    await type('Fee (₹)', value);
    await press('Save changes');
    await says(message);
  });
  test('a payment is in whole rupees', async () => {
    await open();
    await fireEvent.press(screen.getByRole('tab', { name: 'Membership' }));
    await press('Record payment');
    await type('Amount (₹)', '99.5');
    await press('Save payment');
    await says('Enter the amount in whole rupees');
  });
});
