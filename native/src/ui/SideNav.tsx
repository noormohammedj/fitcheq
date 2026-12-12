// The left sidebar of the web app (.snav in style.css): logo, gym and person, the menu, and Password / Sign out at the bottom.
// The staff app and, on wide screens, the member app both use it, so all three roles share one frame.
import { Pressable, ScrollView, StyleSheet, Text, View, type PressableStateCallbackType } from 'react-native';
import { colors, fw } from '@/theme/tokens';
import { Icon, type IconName } from './Icon';

export type NavItem = readonly [name: string, label: string, icon: IconName];

export function Brand({ onPress, size }: { onPress: () => void; size: number }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Home" onPress={onPress} style={{ paddingHorizontal: 10 }}>
      <Text style={{ fontFamily: fw[800], fontSize: size, lineHeight: Math.round(size * 1.4), letterSpacing: -size * 0.03, color: colors.fg }}>fitcheq<Text style={{ color: colors.ok }}>.</Text></Text>
    </Pressable>
  );
}

export function NavButton({ item, on, wide, onPress }: { item: NavItem; on: boolean; wide: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={item[1]} accessibilityState={{ selected: on }} onPress={onPress}
      style={({ hovered }: PressableStateCallbackType & { hovered?: boolean }) => [s.nav, wide ? { width: '100%' } : { paddingVertical: 8 }, hovered && !on && { backgroundColor: colors.surface2 }, on && s.navOn]}>
      {wide ? <Icon name={item[2]} size={20} color={on ? colors.fg : colors.muted} /> : null}
      <Text style={{ fontFamily: on ? fw[600] : fw[500], fontSize: 15, lineHeight: 21, color: on ? colors.fg : colors.muted }}>{item[1]}</Text>
    </Pressable>
  );
}

export function SideNav({ gym, who, items, isOn, onGo, onHome, onPassword, onSignOut, width = 228 }: {
  width?: number; gym: string; who: string; items: readonly NavItem[]; isOn: (name: string) => boolean;
  onGo: (name: string) => void; onHome: () => void; onPassword: () => void; onSignOut: () => void;
}) {
  return (
    <View style={[s.side, { width }]}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 12, paddingTop: 18, gap: 2 }}>
        <Brand size={22} onPress={onHome} />
        <View style={{ paddingTop: 6, paddingBottom: 16, paddingHorizontal: 10 }}>
          <Text style={{ fontFamily: fw[600], fontSize: 14, lineHeight: 20, color: colors.fg }}>{gym}</Text>
          <Text style={{ fontFamily: fw[400], fontSize: 12.5, lineHeight: 18, color: colors.muted }}>{who}</Text>
        </View>
        {items.map((n) => <NavButton key={n[0]} item={n} wide on={isOn(n[0])} onPress={() => onGo(n[0])} />)}
        <View style={{ marginTop: 'auto', paddingTop: 14, gap: 2 }}>
          <NavButton item={['pw', 'Password', 'settings']} wide on={false} onPress={onPassword} />
          <NavButton item={['out', 'Sign out', 'back']} wide on={false} onPress={onSignOut} />
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  side: { width: 228, backgroundColor: colors.surface, borderRightWidth: 1, borderRightColor: colors.line },
  nav: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, paddingHorizontal: 10, borderRadius: 9 },
  navOn: { backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
});
