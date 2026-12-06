// The sign-in and Today screens, driven the way a person would use them, on sample data (clock fixed to Sunday 6 December 2026).
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useEffect, useRef, type ReactNode } from 'react';
import { setClient } from '@/lib/supabase';
import { SessionProvider, useSession } from '@/session/Session';
import { ToastProvider } from '@/ui/Toast';
import { MemberProvider } from './member/MemberContext';
import { TodayScreen } from './member/TodayScreen';
import { LoginScreen } from './LoginScreen';

const mockNavigate = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ navigate: mockNavigate }) }));

const FAKE = { now: new Date(2026, 11, 6, 10, 0, 0), doNotFake: ['setTimeout', 'setInterval', 'setImmediate', 'clearTimeout', 'clearInterval', 'clearImmediate', 'nextTick', 'queueMicrotask', 'performance'] as never };
const frame = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const wrap = (children: ReactNode) => (
  <SafeAreaProvider initialMetrics={frame}><QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><SessionProvider><ToastProvider>{children}</ToastProvider></SessionProvider></QueryClientProvider></SafeAreaProvider>
);
beforeEach(() => { jest.useFakeTimers(FAKE); mockNavigate.mockClear(); });
afterEach(() => { jest.useRealTimers(); setClient(null); });

describe('sign-in screen', () => {
  const mount = async (signIn?: (m: unknown) => unknown) => {
    setClient({
      auth: { getSession: async () => ({ data: { session: null } }), signInWithPassword: async (a: unknown) => signIn?.(a) ?? { error: { message: 'Invalid login credentials' } }, signOut: async () => ({}), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) },
      from: () => ({}),
    });
    await render(wrap(<LoginScreen />));
  };

  test('shows the gym, the form and the trial logins', async () => {
    await mount();
    for (const t of ['Sign in', 'Prozone · Dindigul', 'Forgot your password? Ask your gym to reset it.']) expect(screen.getAllByText(t).length).toBeGreaterThan(0);
    for (const l of ['Owner', 'Trainer', 'Member']) expect(screen.getByRole('button', { name: l })).toBeTruthy();
  });

  test('asks for a 10-digit number, then for a password', async () => {
    await mount();
    await fireEvent.changeText(screen.getByLabelText('Mobile number'), '12345');
    await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
    expect(screen.getByText('Enter your 10-digit mobile number.')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Mobile number'), '98765 43210');
    await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
    expect(screen.getByText('Enter your password.')).toBeTruthy();
  });

  test('a trial button fills in the login', async () => {
    await mount();
    await fireEvent.press(screen.getByRole('button', { name: 'Trainer' }));
    expect(screen.getByLabelText('Mobile number').props.value).toBe('9000000011');
    expect(screen.getByLabelText('Password').props.value).not.toBe('');
  });

  test('a wrong password shows the friendly message and lets them try again', async () => {
    await mount();
    await fireEvent.changeText(screen.getByLabelText('Mobile number'), '9876543210');
    await fireEvent.changeText(screen.getByLabelText('Password'), 'nope');
    await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(screen.getByText('Mobile number or password is wrong.')).toBeTruthy());
    expect(screen.getByRole('button', { name: 'Sign in' }).props.accessibilityState.disabled).toBeFalsy();
  });
});

describe('Today screen', () => {
  function Boot({ children }: { children: ReactNode }) {
    const { status, startPreview } = useSession(), started = useRef(false);
    useEffect(() => { if (status === 'out' && !started.current) { started.current = true; void startPreview('member'); } }, [status, startPreview]);
    return status === 'in' ? <>{children}</> : null;
  }
  const mount = async () => { await render(wrap(<Boot><MemberProvider><TodayScreen /></MemberProvider></Boot>)); await screen.findByText('Hi, Arjun'); };

  test('greets the member and shows the goal, the week and today’s meals', async () => {
    await mount();
    for (const t of ['Sunday, 6 Dec', '43% there', '5.3 kg', '7.1 kg', 'This week', '77%', '0 of 5 had', 'Breakfast', 'Egg bhurji, 1 phulka', 'No workout today. Rest, walk and sleep well.', 'Sunday bootcamp', 'Welcome to the Prozone app']) expect(screen.getAllByText(new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Membership:/)).toBeNull(); // paid up for 40 more days
  });

  test('ticking a meal counts it and tells them how close they are', async () => {
    await mount();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'I had Breakfast' }));
    await waitFor(() => expect(screen.getByText('1 of 5 had')).toBeTruthy());
    expect(screen.getByText(/Logged\. 43% to your goal, 7\.1 kg to go/)).toBeTruthy();
    expect(screen.getByRole('checkbox', { name: 'I had Breakfast' }).props.accessibilityState.checked).toBe(true);
    await fireEvent.press(screen.getByRole('checkbox', { name: 'I had Breakfast' })); // again clears it
    await waitFor(() => expect(screen.getByText('0 of 5 had')).toBeTruthy());
  });

  test('skipping a meal says so', async () => {
    await mount();
    await fireEvent.press(screen.getByRole('button', { name: 'Skip Lunch' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Skipped Lunch' })).toBeTruthy());
    expect(screen.getByText('Marked as skipped')).toBeTruthy();
  });

  test('toasts go away on their own', async () => {
    await mount();
    await fireEvent.press(screen.getByRole('button', { name: 'Skip Dinner' }));
    await waitFor(() => expect(screen.getByText('Marked as skipped')).toBeTruthy());
    await act(async () => { await new Promise((r) => setTimeout(r, 2400)); });
    expect(screen.queryByText('Marked as skipped')).toBeNull();
  });
});
