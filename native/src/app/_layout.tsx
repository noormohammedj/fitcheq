import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold, useFonts } from '@expo-google-fonts/inter';
import { SessionProvider, useSession } from '@/session/Session';
import { ToastProvider } from '@/ui/Toast';
import { PreviewBar } from '@/screens/PreviewBar';
import { colors } from '@/theme/tokens';

// Shows the right part of the app for whoever is signed in. Anything else redirects to the first allowed screen.
function Gate() {
  const { status, me, preview } = useSession();
  const role = me?.profile.role;
  if (status === 'loading') return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}><ActivityIndicator color={colors.muted} /></View>;
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {preview ? <PreviewBar /> : null}
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
        <Stack.Protected guard={status === 'out'}><Stack.Screen name="login" /></Stack.Protected>
        <Stack.Protected guard={status === 'in' && role === 'member'}><Stack.Screen name="(member)" /></Stack.Protected>
        <Stack.Protected guard={status === 'in' && role !== 'member'}><Stack.Screen name="(staff)" /></Stack.Protected>
      </Stack>
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold });
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: 1 } } }));
  if (!fontsLoaded) return null;
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={client}>
        <SessionProvider>
          <ToastProvider>
            <StatusBar style="dark" />
            <Gate />
          </ToastProvider>
        </SessionProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
