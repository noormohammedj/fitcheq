// FIT-132: a phone number that calls when tapped, and a WhatsApp icon that opens a chat. Used wherever a person's number is shown.
import { Linking, Pressable } from 'react-native';
import { phoneDisplay, telLink, waLink } from '@/lib/format';
import { colors } from '@/theme/tokens';
import { Icon } from './Icon';
import { T } from './primitives';

const open = (url: string) => { Linking.openURL(url).catch(() => {}); };

// the number as an underlined link: tapping it calls
export function PhoneNumber({ phone, size = 14 }: { phone: string; size?: number }) {
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={'Call ' + phoneDisplay(phone)} onPress={() => open(telLink(phone))}>
      <T color={colors.ok} style={{ fontSize: size, textDecorationLine: 'underline' }}>{phoneDisplay(phone)}</T>
    </Pressable>
  );
}

// the WhatsApp icon in a soft green circle: tapping it opens a chat with the number, with no message written
export function WhatsAppButton({ phone, size = 36, style }: { phone: string; size?: number; style?: { marginLeft?: number; marginRight?: number } }) {
  return (
    <Pressable accessibilityRole="link" accessibilityLabel="WhatsApp" onPress={() => open(waLink(phone, ''))}
      style={({ pressed }) => ({ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.okSoft, opacity: pressed ? 0.7 : 1, ...style })}>
      <Icon name="wa" size={Math.round(size * 0.55)} color={colors.ok} />
    </Pressable>
  );
}
