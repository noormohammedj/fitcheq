// A staff page that crashes while drawing must not take the menu with it: the old web app kept its menu and said "Something went wrong".
// expo-router draws this inside the route, so here it is shown inside the staff frame, the way the app does.
import * as Sentry from '@sentry/react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useEffect, useRef, type ReactNode } from 'react';
import { Dimensions } from 'react-native';
import type { PreviewRole } from '@/lib/mockClient';
import { setClient } from '@/lib/supabase';
import { SessionProvider, useSession } from '@/session/Session';
import { ToastProvider } from '@/ui/Toast';
import { StaffRouteError } from './RouteError';
import { StaffProvider } from './StaffContext';
import { StaffShell } from './StaffShell';

const mockNavigate = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ navigate: mockNavigate }), usePathname: () => '/staff/fee-plans' }));
const frame = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };

function Boot({ role, children }: { role: PreviewRole; children: ReactNode }) {
  const { status, startPreview } = useSession(), started = useRef(false);
  useEffect(() => { if (status === 'out' && !started.current) { started.current = true; void startPreview(role); } }, [status, startPreview, role]);
  return status === 'in' ? <>{children}</> : null;
}
const err = new Error('page exploded'), retry = jest.fn().mockResolvedValue(undefined);
const mount = (role: PreviewRole) => render(
  <SafeAreaProvider initialMetrics={frame}><QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <SessionProvider><ToastProvider><Boot role={role}><StaffProvider><StaffShell><StaffRouteError error={err} retry={retry} /></StaffShell></StaffProvider></Boot></ToastProvider></SessionProvider>
  </QueryClientProvider></SafeAreaProvider>,
);
let spy: jest.SpyInstance;
beforeEach(() => { mockNavigate.mockClear(); retry.mockClear(); spy = jest.spyOn(console, 'error').mockImplementation(() => undefined); Dimensions.set({ window: { width: 1280, height: 900, scale: 1, fontScale: 1 }, screen: { width: 1280, height: 900, scale: 1, fontScale: 1 } }); });
afterEach(() => { spy.mockRestore(); setClient(null); });

test('the page says something went wrong, logs the error, and the whole menu is still there', async () => {
  await mount('owner');
  await screen.findByText('Please refresh the page.');
  expect(screen.getByText('Something went wrong')).toBeTruthy(); expect((Sentry as unknown as { addBreadcrumb: jest.Mock }).addBreadcrumb).toHaveBeenCalledWith(expect.objectContaining({ message: 'ui.screen_crashed', level: 'error', data: expect.objectContaining({ area: 'staff' }) }));
  for (const label of ['Business', 'Members', 'Fee plans', 'Gym profile', 'Workouts']) expect(screen.getByRole('button', { name: label })).toBeTruthy();
});
test('the menu still works: choosing an item navigates', async () => {
  await mount('trainer');
  await screen.findByText('Please refresh the page.');
  await fireEvent.press(screen.getByRole('button', { name: 'Diets' }));
  expect(mockNavigate).toHaveBeenLastCalledWith('/staff/diets');
});
test('Try again calls retry', async () => {
  await mount('owner');
  await screen.findByText('Please refresh the page.');
  await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
  expect(retry).toHaveBeenCalledTimes(1);
});
