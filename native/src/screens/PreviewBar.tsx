// The black strip shown in sample-data mode (.pbar in style.css).
import { Linking, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CONFIG } from '@/config';
import { fw } from '@/theme/tokens';

export function PreviewBar() {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: '#161616', paddingTop: insets.top, paddingHorizontal: 14, height: 32 + insets.top, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
      <Text style={{ color: '#fff', fontFamily: fw[400], fontSize: 12.5 }}>Sample data · nothing is saved</Text>
      <Text accessibilityRole="link" onPress={() => Linking.openURL(CONFIG.appUrl + '/start/').catch(() => {})} style={{ color: '#fff', fontFamily: fw[600], fontSize: 12.5, textDecorationLine: 'underline' }}>Walkthrough</Text>
    </View>
  );
}
