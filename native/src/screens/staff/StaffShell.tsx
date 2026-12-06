// The staff app's frame (the .staff grid in style.css): a left sidebar on wide screens, and on phones a strip across the top
// that scrolls sideways with the logo pinned on the left.
import { useEffect, useRef, type ReactNode } from 'react';
import { BackHandler, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, type PressableStateCallbackType, type ScrollViewInstance } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { breakpoints, colors, fw } from '@/theme/tokens';
import { useChangePassword } from '@/sheets/useChangePassword';
import { useSession } from '@/session/Session';
import { Icon } from '@/ui/Icon';
import { useStaff } from './StaffContext';
import { homeFor, navFor, type NavItem } from './nav';

const isOn = (pathname: string, name: string) => pathname === '/' + name || pathname.startsWith('/' + name + '/');

function Brand({ onPress, size }: { onPress: () => void; size: number }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Home" onPress={onPress} style={{ paddingHorizontal: 10 }}>
      <Text style={{ fontFamily: fw[800], fontSize: size, lineHeight: Math.round(size * 1.4), letterSpacing: -size * 0.03, color: colors.fg }}>fitcheq<Text style={{ color: colors.ok }}>.</Text></Text>
    </Pressable>
  );
}

function NavButton({ item, on, wide, onPress }: { item: NavItem; on: boolean; wide: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={item[1]} accessibilityState={{ selected: on }} onPress={onPress}
      style={({ hovered }: PressableStateCallbackType & { hovered?: boolean }) => [s.nav, wide ? { width: '100%' } : { paddingVertical: 8 }, hovered && !on && { backgroundColor: colors.surface2 }, on && s.navOn]}>
      {wide ? <Icon name={item[2]} size={20} color={on ? colors.fg : colors.muted} /> : null}
      <Text style={{ fontFamily: on ? fw[600] : fw[500], fontSize: 15, lineHeight: 21, color: on ? colors.fg : colors.muted }}>{item[1]}</Text>
    </Pressable>
  );
}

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
        <View style={s.side}>
          <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 12, paddingTop: 18, gap: 2 }}>
            <Brand size={22} onPress={() => router.navigate(home as never)} />
            <View style={{ paddingTop: 6, paddingBottom: 16, paddingHorizontal: 10 }}>
              <Text style={{ fontFamily: fw[600], fontSize: 14, lineHeight: 20, color: colors.fg }}>{me.gym.name}</Text>
              <Text style={{ fontFamily: fw[400], fontSize: 12.5, lineHeight: 18, color: colors.muted }}>{me.profile.full_name} · {role}</Text>
            </View>
            {nav.map((n) => <NavButton key={n[0]} item={n} wide on={isOn(pathname, n[0])} onPress={() => go(n[0])} />)}
            <View style={{ marginTop: 'auto', paddingTop: 14, gap: 2 }}>
              <NavButton item={['pw', 'Password', 'settings']} wide on={false} onPress={pw.start} />
              <NavButton item={['out', 'Sign out', 'back']} wide on={false} onPress={() => { void signOut(); }} />
            </View>
          </ScrollView>
        </View>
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
  side: { width: 228, backgroundColor: colors.surface, borderRightWidth: 1, borderRightColor: colors.line },
  strip: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.line, paddingBottom: 8, paddingLeft: 0 },
  nav: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, paddingHorizontal: 10, borderRadius: 9 },
  navOn: { backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
});
