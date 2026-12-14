// The staff app (trainer and owner): the menu frame around the tabs. On phones the bottom tab bar is the same as the member app's, with the pages
// used most; every other page is in the slide-out menu (see StaffShell). On wide screens the sidebar lists everything and the tab bar is hidden.
import { Tabs } from 'expo-router';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { breakpoints, colors, fw } from '@/theme/tokens';
import { Icon } from '@/ui/Icon';
import { StaffProvider, useStaff } from '@/screens/staff/StaffContext';
import { StaffShell } from '@/screens/staff/StaffShell';
import { canOpen, STAFF_ROUTES, tabsFor } from '@/screens/staff/nav';

function StaffTabs() {
  const { isAdmin } = useStaff();
  const insets = useSafeAreaInsets();
  const wide = useWindowDimensions().width > breakpoints.wide;
  const tabs = tabsFor(isAdmin);
  // a page in the tab bar, or (not `href: null`: that marks a tab hidden and a link to it then redirects away, but these pages must still open from the menu) a hidden one
  const screenFor = (name: string) => {
    const tab = tabs.find((t) => t[0] === name);
    return tab
      ? <Tabs.Screen name={name} options={{ title: tab[1], tabBarIcon: ({ color }) => <Icon name={tab[2]} size={23} color={String(color)} /> }} />
      : <Tabs.Screen name={name} options={{ tabBarButton: () => null, tabBarItemStyle: { display: 'none' } }} />;
  };
  return (
    <Tabs screenOptions={{
      headerShown: false, tabBarLabelPosition: 'below-icon', sceneStyle: { backgroundColor: colors.bg }, tabBarActiveTintColor: colors.fg, tabBarInactiveTintColor: '#9a9a9f',
      tabBarLabelStyle: { fontFamily: fw[500], fontSize: 11, lineHeight: 14 },
      tabBarIconStyle: { height: 25 }, // the same sizes as the member app's bar, so the name under each icon has its full line
      tabBarStyle: wide ? { display: 'none' } : { width: '100%', maxWidth: 560, alignSelf: 'center', backgroundColor: 'rgba(250,250,250,0.97)', borderTopColor: colors.line, borderTopWidth: 1, height: 56 + Math.max(insets.bottom, 10), paddingTop: 6, paddingBottom: Math.max(insets.bottom, 10) },
    }}>
      <Tabs.Screen name="index" options={{ tabBarButton: () => null, tabBarItemStyle: { display: 'none' } }} />
      {/* tab bar order first, then the pages that are only in the menu; a page the person may not open (the owner's pages for a trainer, and the switched-off pages for everyone) is not in their navigator at all, so a typed address is sent to their first page (FIT-146) */}
      {[...tabs.map((t) => t[0]), ...STAFF_ROUTES.filter((n) => !tabs.some((t) => t[0] === n))].map((name) => (
        <Tabs.Protected key={name} guard={canOpen(name, isAdmin)}>{screenFor(name)}</Tabs.Protected>
      ))}
    </Tabs>
  );
}

export default function StaffLayout() {
  return (
    <StaffProvider>
      <StaffShell><StaffTabs /></StaffShell>
    </StaffProvider>
  );
}
