// The scrolling page every member tab sits in: a centred column (max 560 wide, like .member in style.css) with the big header.
import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fw } from '@/theme/tokens';
import { T } from '@/ui/primitives';

export function Page({ eyebrow, title, eyebrowColor, sectionFirst, children }: { eyebrow?: string; title: string; eyebrowColor?: string; sectionFirst?: boolean; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, width: '100%', maxWidth: 560, alignSelf: 'center', backgroundColor: colors.bg }}>
      <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={{ paddingHorizontal: 16, paddingTop: Math.max(14, insets.top), paddingBottom: 28 }}>
        <View style={{ marginTop: 6, marginBottom: sectionFirst ? 10 : 14 }}>
          {eyebrow ? <T muted color={eyebrowColor}>{eyebrow}</T> : null}
          <T size={30} weight={700} style={{ marginTop: 2, letterSpacing: -0.6, fontFamily: fw[700] }}>{title}</T>
        </View>
        {children}
      </ScrollView>
    </View>
  );
}
