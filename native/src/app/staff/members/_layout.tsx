// Members is one tab with two screens inside it (the list and one member's page), so the Members tab stays selected on a member's page.
import { Stack } from 'expo-router';
import { colors } from '@/theme/tokens';

export default function MembersLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'none' }} />;
}
