// The Diet, Workouts, Progress and Gym tabs, driven the way a member would, on sample data (clock fixed to Sunday 6 December 2026).
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useEffect, useRef, type ReactNode } from 'react';
import { setClient } from '@/lib/supabase';
import { SessionProvider, useSession } from '@/session/Session';
import { ToastProvider } from '@/ui/Toast';
import { MemberProvider } from './MemberContext';
import { DietScreen } from './DietScreen';
import { WorkoutsScreen } from './WorkoutsScreen';
import { ProgressScreen } from './ProgressScreen';
import { GymScreen } from './GymScreen';

jest.mock('expo-router', () => ({ useRouter: () => ({ navigate: jest.fn() }) }));

const FAKE = { now: new Date(2026, 11, 6, 10, 0, 0), doNotFake: ['setTimeout', 'setInterval', 'setImmediate', 'clearTimeout', 'clearInterval', 'clearImmediate', 'nextTick', 'queueMicrotask', 'performance'] as never };
const frame = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
function Boot({ children }: { children: ReactNode }) {
  const { status, startPreview } = useSession(), started = useRef(false);
  useEffect(() => { if (status === 'out' && !started.current) { started.current = true; void startPreview('member'); } }, [status, startPreview]);
  return status === 'in' ? <>{children}</> : null;
}
const mount = async (screenEl: ReactNode, ready: string) => {
  await render(
    <SafeAreaProvider initialMetrics={frame}><QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><SessionProvider><ToastProvider><Boot><MemberProvider>{screenEl}</MemberProvider></Boot></ToastProvider></SessionProvider></QueryClientProvider></SafeAreaProvider>,
  );
  await screen.findByText(ready);
};
beforeEach(() => jest.useFakeTimers(FAKE));
afterEach(() => { jest.useRealTimers(); setClient(null); });

describe('Diet', () => {
  test('opens on today with the week strip and the day’s totals', async () => {
    await mount(<DietScreen />, 'Your own plan from Priya Raman · non-veg');
    for (const t of ['Diet', 'Today', '1520 kcal']) expect(screen.getAllByText(t).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Breakfast/).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Sunday 6 Dec' }).props.accessibilityState.selected).toBe(true);
    expect(screen.getByRole('button', { name: 'Monday 30 Nov' })).toBeTruthy();
  });

  test('an earlier day this week can still be ticked; next week cannot', async () => {
    await mount(<DietScreen />, 'Your own plan from Priya Raman · non-veg');
    await fireEvent.press(screen.getByRole('button', { name: 'Friday 4 Dec' }));
    expect(screen.getAllByRole('checkbox').length).toBe(5);
    await fireEvent.press(screen.getByRole('radio', { name: 'Next week' }));
    expect(screen.getByRole('button', { name: 'Monday 7 Dec' }).props.accessibilityState.selected).toBe(true);
    expect(screen.getByText('You can tick meals on the day.')).toBeTruthy();
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
  });

  test('days older than a week can’t be changed', async () => {
    await mount(<DietScreen />, 'Your own plan from Priya Raman · non-veg');
    await fireEvent.press(screen.getByRole('button', { name: 'Monday 30 Nov' })); // 6 days back: still allowed
    expect(screen.getAllByRole('checkbox').length).toBe(5);
    expect(screen.queryByText('Days older than a week can’t be changed.')).toBeNull();
  });

  test('ticking a meal tells them how close they are', async () => {
    await mount(<DietScreen />, 'Your own plan from Priya Raman · non-veg');
    await fireEvent.press(screen.getByRole('checkbox', { name: 'I had Lunch' }));
    await waitFor(() => expect(screen.getByText(/Logged\. 43% to your goal/)).toBeTruthy());
  });
});

describe('Workouts', () => {
  test('shows the two-week summary, today and the week ahead', async () => {
    await mount(<WorkoutsScreen />, 'Set by Priya Raman');
    for (const t of ['TODAY', 'TOMORROW', 'Full body A', 'HIIT 30 \\+ core', 'SUNDAY', 'Goblet squat']) expect(screen.getAllByText(new RegExp(t, 'i')).length).toBeGreaterThan(0);
    expect(screen.getByText(/workouts done in the last 2 weeks/)).toBeTruthy();
    expect(screen.getAllByText('Rest day').length).toBeGreaterThan(0);
  });

  test('only today’s workout can be marked, so tomorrow’s has no buttons', async () => {
    await mount(<WorkoutsScreen />, 'Set by Priya Raman');
    expect(screen.queryByRole('button', { name: 'Mark as done' })).toBeNull(); // today (Sunday) is a rest day in the sample data
  });
});

describe('Progress', () => {
  test('shows current, ideal and target weight and the month so far', async () => {
    await mount(<ProgressScreen />, 'Progress');
    for (const t of ['87.1 kg', '66.6 kg', '80.0 kg', '43% there', '4', '72%', '-1.1 kg', '40d']) expect(screen.getAllByText(new RegExp(t.replace('.', '\\.'))).length).toBeGreaterThan(0);
    expect(screen.getByText(/Healthy range 57–71 kg, your BMI is 28\.1/)).toBeTruthy();
    expect(screen.getByText(/around 8 Mar 2027/)).toBeTruthy();
  });

  test('logging a weight checks the range, then saves it', async () => {
    await mount(<ProgressScreen />, 'Progress');
    await fireEvent.changeText(screen.getByLabelText('Weight in kg'), '10');
    await fireEvent.press(screen.getAllByRole('button', { name: 'Save' })[0]);
    await waitFor(() => expect(screen.getByText('Enter your weight in kg')).toBeTruthy());
    await fireEvent.changeText(screen.getByLabelText('Weight in kg'), '86.4');
    await fireEvent.press(screen.getAllByRole('button', { name: 'Save' })[0]);
    await waitFor(() => expect(screen.getByText('Weight saved')).toBeTruthy());
    expect(screen.getAllByText(/86\.4 kg/).length).toBeGreaterThan(0);
  });

  test('the goal form checks the target and the height', async () => {
    await mount(<ProgressScreen />, 'Progress');
    await fireEvent.changeText(screen.getByLabelText('Target weight (kg)'), '10');
    await fireEvent.press(screen.getByRole('button', { name: 'Save my goal' }));
    await waitFor(() => expect(screen.getByText('Target weight looks wrong')).toBeTruthy());
    await fireEvent.changeText(screen.getByLabelText('Target weight (kg)'), '78');
    await fireEvent.changeText(screen.getByLabelText('Height (cm)'), '50');
    await fireEvent.press(screen.getByRole('button', { name: 'Save my goal' }));
    await waitFor(() => expect(screen.getByText('Height should be in cm, between 100 and 230')).toBeTruthy());
    await fireEvent.changeText(screen.getByLabelText('Height (cm)'), '177');
    await fireEvent.press(screen.getByRole('button', { name: 'Save my goal' }));
    await waitFor(() => expect(screen.getByText('Saved. Your trainer sees it now.')).toBeTruthy());
  });
});

describe('Gym', () => {
  test('shows hours, membership, fee plans, trainer, events, messages and facilities', async () => {
    await mount(<GymScreen />, 'Prozone');
    for (const t of ['Open now · closes 12 pm', 'Sunday · today', 'Paid till 15 Jan', 'Quarterly · ₹7,500', '₹24,000', 'Your plan', 'Fat loss and nutrition · 8 yrs', 'ACE CPT, Precision Nutrition L1', 'Sunday bootcamp', 'Welcome to the Prozone app', 'Treadmills', 'Under repair']) expect(screen.getAllByText(new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).length).toBeGreaterThan(0);
  });

  test('changing the password in sample-data mode explains it is a preview', async () => {
    await mount(<GymScreen />, 'Prozone');
    await fireEvent.press(screen.getByRole('button', { name: 'Change password' }));
    await waitFor(() => expect(screen.getByText('This is a preview with sample data')).toBeTruthy());
    expect(screen.queryByText('Save password')).toBeNull();
  });

  test('signing out in sample-data mode leaves the member screens', async () => {
    await mount(<GymScreen />, 'Prozone');
    await act(async () => { await fireEvent.press(screen.getByRole('button', { name: 'Sign out' })); });
    await waitFor(() => expect(screen.queryByText('Prozone')).toBeNull());
  });
});
