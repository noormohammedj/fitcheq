// FIT-123: the trainer's Gym tab. The member app's Gym screen with a summary of the trainer's members where a member sees "My trainer"; no money.
// (Sample data: trainer Priya Raman has 3 clients; clock fixed to Sunday 6 December 2026.)
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { setClient } from '@/lib/supabase';
import GymTabScreen from './GymTabScreen';
import { FAKE, mountStaff } from './testUtils';

const mockNavigate = jest.fn();
jest.mock('expo-router', () => {
  const { Text } = jest.requireActual('react-native'), React = jest.requireActual('react');
  return { useRouter: () => ({ navigate: mockNavigate }), usePathname: () => '/gym', Redirect: ({ href }: { href: string }) => React.createElement(Text, null, 'redirected:' + href) };
});
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn().mockResolvedValue(true) }));

beforeEach(() => { jest.useFakeTimers(FAKE); mockNavigate.mockClear(); });
afterEach(() => { jest.useRealTimers(); setClient(null); });
const open = () => mountStaff('trainer', <GymTabScreen />, 'Members summary');
const has = (t: string) => expect(screen.getAllByText(new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).length).toBeGreaterThan(0);

test('shows what a member sees about the gym: open now, hours, events, messages and facilities', async () => {
  await open();
  for (const t of ['Prozone', 'Open now · closes 12 pm', 'Opening hours', 'Sunday · today', 'Sunday bootcamp', 'Welcome to the Prozone app', 'Treadmills', 'Under repair']) has(t);
});

test('nothing about one member or about money: no membership, plan, fee plans or "My trainer", and no personal messages', async () => {
  await open();
  for (const t of ['Membership', 'Plan', 'Fee plans', 'My trainer', 'Your plan', 'Paid till']) expect(screen.queryByText(t)).toBeNull();
  expect(screen.queryByText(/₹/)).toBeNull();
  expect(screen.queryByText(/Membership payment/)).toBeNull();                      // a reminder sent to one member
  expect(screen.queryByText('We missed you')).toBeNull();
});

test('the Members summary has the four numbers of Today, and tapping it opens Members', async () => {
  await open();
  expect(screen.getByText('Members summary')).toBeTruthy();
  for (const k of ['Clients', 'Came today', 'Away 3+ days', 'Plans ready, next 3 days']) expect(screen.getByText(k)).toBeTruthy();
  expect(screen.getAllByText('3').length).toBeGreaterThan(0);                       // Priya's three clients
  expect(screen.getByText('100%')).toBeTruthy();                                    // every client has meals planned for the next 3 days
  await fireEvent.press(screen.getByRole('button', { name: 'Open members' }));
  expect(mockNavigate).toHaveBeenCalledWith('/members');
});

test('Change password and Sign out are here as in the member app, and Delete account opens the request page', async () => {
  await open();
  await fireEvent.press(screen.getByRole('button', { name: 'Change password' }));
  await waitFor(() => expect(screen.getByText('This is a preview with sample data')).toBeTruthy());
  await fireEvent.press(screen.getByRole('button', { name: 'Delete account' }));
  expect(mockNavigate).toHaveBeenCalledWith('/delete-account');
  expect(screen.getByRole('button', { name: 'Sign out' })).toBeTruthy();
});

test('the owner has no Gym tab: they are sent to their own first page', async () => {
  await mountStaff('owner', <GymTabScreen />, 'redirected:/overview');
  expect(screen.queryByText('Members summary')).toBeNull();
});
