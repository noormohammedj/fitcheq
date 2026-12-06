import { Text, View } from 'react-native';
import { colors } from '@/theme/tokens';
import { CONFIG } from '@/config';

// Placeholder until the real sign-in screen is ported (Phase 1).
export default function Index() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
      <Text style={{ fontSize: 26, fontWeight: '800', color: colors.fg }}>fitcheq<Text style={{ color: colors.ok }}>.</Text></Text>
      <Text style={{ marginTop: 8, color: colors.muted }}>{CONFIG.gymLabel}</Text>
    </View>
  );
}
