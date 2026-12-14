// Test helper for FIT-146 (not a test itself): the real router with the app's real staff layout, the real redirect pages (`/`, `/staff`, `/member`,
// unknown addresses, the site map) and the same role split as the root layout (src/app/_layout.tsx). The pages themselves are stubs that print their name. renderRouter works once per test file, so each file types one address.
import { screen, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Slot, Stack, usePathname } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useEffect, useRef } from 'react';
import { Text } from 'react-native';
import type { PreviewRole } from '@/lib/mockClient';
import { SessionProvider, useSession } from '@/session/Session';
import { ToastProvider } from '@/ui/Toast';
import StaffLayout from '@/app/staff/_layout';
import StaffIndex from '@/app/staff/index';
import MemberIndex from '@/app/member/index';
import { GoHome } from '@/screens/GoHome';

export const TRAINER_PAGES = ['today', 'members', 'client-performance', 'diets', 'workouts', 'gym'];
export const OWNER_PAGES = ['business', 'trainer-performance', 'trainers', 'fee-plans', 'gym-profile', 'facilities', 'events', 'messages'];
export const MEMBER_PAGES = ['today', 'diet', 'workouts', 'progress', 'gym'];

export function visit(role: PreviewRole, typed: string) {
  function Root() {
    const { status, me, startPreview } = useSession(), started = useRef(false);
    useEffect(() => { if (status === 'out' && !started.current) { started.current = true; void startPreview(role); } }, [status, startPreview]);
    const r = me?.profile.role;
    if (status !== 'in') return null;
    return (
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={r === 'member'}><Stack.Screen name="member" /></Stack.Protected>
        <Stack.Protected guard={r !== 'member'}><Stack.Screen name="staff" /></Stack.Protected>
      </Stack>
    );
  }
  const Providers = () => (
    <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 1280, height: 900 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}>
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><SessionProvider><ToastProvider><Root /></ToastProvider></SessionProvider></QueryClientProvider>
    </SafeAreaProvider>
  );
  const page = (name: string) => function Page() { return <Text testID="page">{name + ' page [' + usePathname() + ']'}</Text>; };
  const staff = [...TRAINER_PAGES, ...OWNER_PAGES];
  renderRouter({
    _layout: Providers,
    index: GoHome, '+not-found': GoHome, _sitemap: GoHome,
    'staff/_layout': StaffLayout,
    'staff/index': StaffIndex,
    ...Object.fromEntries(staff.map((n) => ['staff/' + n, page(n)])),
    'member/_layout': () => <Slot />,
    'member/index': MemberIndex,
    ...Object.fromEntries(MEMBER_PAGES.map((n) => ['member/' + n, page(n)])),
  } as never, { initialUrl: typed });
}

// what the person sees now, e.g. "daily page [/daily]"
export const shown = async (): Promise<string> => {
  await waitFor(() => expect(screen.queryByTestId('page')).not.toBeNull(), { timeout: 4000 }).catch(() => undefined);
  const el = screen.queryByTestId('page');
  return el ? String(el.props.children) : '(nothing)';
};
export const opens = (path: string) => path.split('/').pop() + ' page [' + path + ']';
