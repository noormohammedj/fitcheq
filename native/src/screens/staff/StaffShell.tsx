// The staff app's frame (the .staff grid in style.css): a left sidebar on wide screens, and on phones a strip across the top
// that scrolls sideways with the logo pinned on the left.
import { useEffect, useRef, type ReactNode } from 'react';
import { BackHandler, Platform, ScrollView, StyleSheet, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { breakpoints, colors } from '@/theme/tokens';
import { useChangePassword } from '@/sheets/useChangePassword';
import { useSession } from '@/session/Session';
import { Brand, NavButton, SideNav } from '@/ui/SideNav';
import { useStaff } from './StaffContext';
import { homeFor, navFor } from './nav';

const isOn = (pathname: string, name: string) => pathname === '/' + name || pathname.startsWith('/' + name + '/');

export function StaffShell({ children }: { children: ReactNode }) {
  const { me, isAdmin } = useStaff();
  const { signOut } = useSession();
  const pw = useChangePassword();
  const router = useRouter();
  const pathname = usePathname();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const wide = width > breakpoints.wide;
  const nav = navFor(isAdmin), home = homeFor(isAdmin);
  const go = (name: string) => router.navigate(('/' + name) as never);

  // Android's back button: a member's page goes back to Members, any other page goes back Home, and on Home it leaves the app.
  // (The menu pages are not stacked on top of each other, so the system's own back would otherwise leave the app from any page.)
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (pathname === home) return false;
      router.navigate((pathname.startsWith('/members/') ? '/members' : home) as never);
      return true;
    });
    return () => sub.remove();
  }, [pathname, home, router]);

  // on phones keep the open menu item in view, as the web app does (also when it is measured: a fresh page load scrolls to it)
  const strip = useRef<ScrollViewInstance>(null), xs = useRef<Record<string, number>>({});
  useEffect(() => {
    const on = nav.find((n) => isOn(pathname, n[0]));
    if (!wide && on && xs.current[on[0]] != null) strip.current?.scrollTo({ x: Math.max(0, xs.current[on[0]] - width / 3), animated: false });
  }, [pathname, wide, nav, width]);

  const role = isAdmin ? 'Owner' : 'Trainer';
  return (
    <View style={{ flex: 1, flexDirection: wide ? 'row' : 'column', backgroundColor: colors.bg }}>
      {wide ? (
        <SideNav gym={me.gym.name} who={me.profile.full_name + ' · ' + role} items={nav} isOn={(n) => isOn(pathname, n)} onGo={go} onHome={() => router.navigate(home as never)} onPassword={pw.start} onSignOut={() => { void signOut(); }} />
      ) : (
        <View style={[s.strip, { paddingTop: Math.max(8, insets.top) }]}>
          <Brand size={18} onPress={() => router.navigate(home as never)} />
          <ScrollView ref={strip} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ alignItems: 'center', gap: 4, paddingRight: 10 }}>
            {nav.map((n) => (
              <View key={n[0]} onLayout={(e) => { const x = e.nativeEvent.layout.x; xs.current[n[0]] = x; if (isOn(pathname, n[0])) strip.current?.scrollTo({ x: Math.max(0, x - width / 3), animated: false }); }}>
                <NavButton item={n} wide={false} on={isOn(pathname, n[0])} onPress={() => go(n[0])} />
              </View>
            ))}
            <NavButton item={['pw', 'Password', 'settings']} wide={false} on={false} onPress={pw.start} />
            <NavButton item={['out', 'Sign out', 'back']} wide={false} on={false} onPress={() => { void signOut(); }} />
          </ScrollView>
        </View>
      )}
      <View style={{ flex: 1, minWidth: 0 }}>{children}</View>
      {pw.sheet}
    </View>
  );
}

const s = StyleSheet.create({
  strip: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.line, paddingBottom: 8, paddingLeft: 0 },
});
