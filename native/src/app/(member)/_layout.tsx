// The member app's bottom tab bar: Today, Diet, Workouts, Progress, Gym.
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fw } from '@/theme/tokens';
import { Icon, type IconName } from '@/ui/Icon';
import { MemberProvider } from '@/screens/member/MemberContext';

const TABS: [string, string, IconName][] = [['today', 'Today', 'today'], ['diet', 'Diet', 'diet'], ['workouts', 'Workouts', 'workout'], ['progress', 'Progress', 'progress'], ['gym', 'Gym', 'gym']];

// open on Today, whatever order the files are found in
export const unstable_settings = { initialRouteName: 'today' };

export default function MemberLayout() {
  const insets = useSafeAreaInsets();
  return (
    <MemberProvider>
      <Tabs screenOptions={{
        headerShown: false, tabBarLabelPosition: 'below-icon', sceneStyle: { backgroundColor: colors.bg }, tabBarActiveTintColor: colors.fg, tabBarInactiveTintColor: '#9a9a9f',
        tabBarLabelStyle: { fontFamily: fw[500], fontSize: 11, lineHeight: 14 },
        tabBarIconStyle: { height: 25 }, // with the heights below, leaves the name under each icon its full line (.mtabs in style.css)
        tabBarStyle: { width: '100%', maxWidth: 560, alignSelf: 'center', backgroundColor: 'rgba(250,250,250,0.97)', borderTopColor: colors.line, borderTopWidth: 1, height: 56 + Math.max(insets.bottom, 10), paddingTop: 6, paddingBottom: Math.max(insets.bottom, 10) },
      }}>
        {TABS.map(([name, title, icon]) => (
          <Tabs.Screen key={name} name={name} options={{ title, tabBarIcon: ({ color }) => <Icon name={icon} size={23} color={String(color)} /> }} />
        ))}
      </Tabs>
    </MemberProvider>
  );
}
