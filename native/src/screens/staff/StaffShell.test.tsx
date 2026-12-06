// The staff frame: the right menu for each role, navigation, the active item, and the wide and phone layouts (sample data, fixed clock).
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useEffect, useRef, type ReactNode } from 'react';
import { Dimensions, Text } from 'react-native';
import type { PreviewRole } from '@/lib/mockClient';
import { setClient } from '@/lib/supabase';
import { SessionProvider, useSession } from '@/session/Session';
import { ToastProvider } from '@/ui/Toast';
import { StaffProvider } from './StaffContext';
import { StaffShell } from './StaffShell';
import { homeFor, navFor, NAV_OWNER, NAV_TRAINER } from './nav';

const mockNavigate = jest.fn();
let mockPath = '/today';
jest.mock('expo-router', () => ({ useRouter: () => ({ navigate: mockNavigate }), usePathname: () => mockPath }));

const FAKE = { now: new Date(2026, 11, 6, 10, 0, 0), doNotFake: ['setTimeout', 'setInterval', 'setImmediate', 'clearTimeout', 'clearInterval', 'clearImmediate', 'nextTick', 'queueMicrotask', 'performance'] as never };
const frame = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const size = (width: number) => { Dimensions.set({ window: { width, height: 900, scale: 1, fontScale: 1 }, screen: { width, height: 900, scale: 1, fontScale: 1 } }); };

function Boot({ role, children }: { role: PreviewRole; children: ReactNode }) {
  const { status, startPreview } = useSession(), started = useRef(false);
  useEffect(() => { if (status === 'out' && !started.current) { started.current = true; void startPreview(role); } }, [status, startPreview, role]);
  return status === 'in' ? <>{children}</> : null;
}
const mount = async (role: PreviewRole, width = 1280) => {
  size(width);
  await render(
    <SafeAreaProvider initialMetrics={frame}><QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><SessionProvider><ToastProvider><Boot role={role}><StaffProvider><StaffShell><Text>page body</Text></StaffShell></StaffProvider></Boot></ToastProvider></SessionProvider></QueryClientProvider></SafeAreaProvider>,
  );
  await screen.findByText('page body');
};
beforeEach(() => { jest.useFakeTimers(FAKE); mockNavigate.mockClear(); mockPath = '/today'; });
afterEach(() => { jest.useRealTimers(); setClient(null); });
afterAll(() => size(1280));

test('the menus are the ones from the web app, and each role lands on its own first page', () => {
  expect(NAV_TRAINER.map((n) => n[1])).toEqual(['Today', 'Members', 'Client performance', 'Diet templates', 'Workouts']);
  expect(NAV_OWNER.map((n) => n[1])).toEqual(['Business', 'Members', 'Client performance', 'Trainer performance', 'Trainers', 'Fee plans', 'Gym and hours', 'Facilities', 'Diet templates', 'Workouts', 'Events', 'Messages']);
  expect(homeFor(false)).toBe('/today'); expect(homeFor(true)).toBe('/overview'); expect(navFor(true)).toBe(NAV_OWNER);
});

describe('wide screens', () => {
  test('a trainer sees the gym, their name and role, and five menu items', async () => {
    await mount('trainer');
    expect(screen.getByText('Prozone')).toBeTruthy(); expect(screen.getByText('Priya Raman · Trainer')).toBeTruthy();
    for (const n of NAV_TRAINER) expect(screen.getByRole('button', { name: n[1] })).toBeTruthy();
    for (const hidden of ['Business', 'Trainers', 'Fee plans', 'Events']) expect(screen.queryByRole('button', { name: hidden })).toBeNull();
    expect(screen.getByRole('button', { name: 'Password' })).toBeTruthy(); expect(screen.getByRole('button', { name: 'Sign out' })).toBeTruthy();
  });

  test('the owner sees all twelve items', async () => {
    await mount('owner');
    expect(screen.getByText('Prozone Owner · Owner')).toBeTruthy();
    for (const n of NAV_OWNER) expect(screen.getByRole('button', { name: n[1] })).toBeTruthy();
  });

  test('tapping an item opens its page, and the logo goes home', async () => {
    await mount('trainer');
    await fireEvent.press(screen.getByRole('button', { name: 'Client performance' }));
    expect(mockNavigate).toHaveBeenLastCalledWith('/cperf');
    await fireEvent.press(screen.getByRole('button', { name: 'Home' }));
    expect(mockNavigate).toHaveBeenLastCalledWith('/today');
  });

  test('the owner’s logo goes to Business', async () => {
    await mount('owner');
    await fireEvent.press(screen.getByRole('button', { name: 'Home' }));
    expect(mockNavigate).toHaveBeenLastCalledWith('/overview');
  });

  test('the open page is highlighted, including a member’s own page under Members', async () => {
    mockPath = '/members/abc';
    await mount('trainer');
    expect(screen.getByRole('button', { name: 'Members' }).props.accessibilityState.selected).toBe(true);
    expect(screen.getByRole('button', { name: 'Today' }).props.accessibilityState.selected).toBe(false);
  });

  test('Password explains it is a preview in sample-data mode', async () => {
    await mount('trainer');
    await fireEvent.press(screen.getByRole('button', { name: 'Password' }));
    await waitFor(() => expect(screen.getByText('This is a preview with sample data')).toBeTruthy());
  });

  test('Sign out leaves the staff app', async () => {
    await mount('trainer');
    await act(async () => { await fireEvent.press(screen.getByRole('button', { name: 'Sign out' })); });
    await waitFor(() => expect(screen.queryByText('page body')).toBeNull());
  });
});

describe('phones', () => {
  test('the menu becomes a strip with the same items, but no gym and name block', async () => {
    await mount('trainer', 390);
    for (const n of NAV_TRAINER) expect(screen.getByRole('button', { name: n[1] })).toBeTruthy();
    expect(screen.queryByText('Priya Raman · Trainer')).toBeNull();
    expect(screen.getByRole('button', { name: 'Home' })).toBeTruthy();
  });

  test('tapping a menu item on a phone navigates too', async () => {
    await mount('owner', 390);
    await fireEvent.press(screen.getByRole('button', { name: 'Fee plans' }));
    expect(mockNavigate).toHaveBeenLastCalledWith('/fees');
  });

  test('the layout switches at 900 px: 900 is still a phone-style strip, 901 is the sidebar', async () => {
    await mount('trainer', 900);
    expect(screen.queryByText('Priya Raman · Trainer')).toBeNull();
    await act(async () => { size(901); });
    await waitFor(() => expect(screen.getByText('Priya Raman · Trainer')).toBeTruthy());
  });
});
