import { Fustat_400Regular } from '@expo-google-fonts/fustat/400Regular';
import { Fustat_500Medium } from '@expo-google-fonts/fustat/500Medium';
import { Fustat_600SemiBold } from '@expo-google-fonts/fustat/600SemiBold';
import { Fustat_700Bold } from '@expo-google-fonts/fustat/700Bold';
import { Fustat_800ExtraBold } from '@expo-google-fonts/fustat/800ExtraBold';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { ToastHost } from '@/components/feedback';
import { NAV_SPACE } from '@/components/Screen';
import { SessionProvider, useSession } from '@/state/session';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';

SplashScreen.preventAutoHideAsync();

/** Opening a profile from a widget still leaves the tabs to go back to. */
export const unstable_settings = { anchor: '(tabs)' };

export default function RootLayout() {
  const [queries] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 15000 } } })
  );
  // Refetch when the app comes back to the front
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => focusManager.setFocused(s === 'active'));
    return () => sub.remove();
  }, []);
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider>
        <QueryClientProvider client={queries}>
          <ThemeProvider>
            <SessionProvider>
              <Navigator />
            </SessionProvider>
          </ThemeProvider>
        </QueryClientProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}

function Navigator() {
  const { c, dark } = useTheme();
  const { user, loading } = useSession();
  const [fontsLoaded, fontError] = useFonts({
    Fustat_400Regular, Fustat_500Medium, Fustat_600SemiBold, Fustat_700Bold, Fustat_800ExtraBold, ...MaterialIcons.font,
  });
  const ready = !loading && (fontsLoaded || !!fontError);

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);
  if (!ready) return null;

  return (
    <>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
        <Stack.Protected guard={user?.onboarded === false}>
          <Stack.Screen name="welcome" />
        </Stack.Protected>
        <Stack.Protected guard={!!user && user.onboarded !== false}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="settings" />
          <Stack.Screen name="categories" />
          <Stack.Screen name="missed" />
          <Stack.Screen name="insights" />
          <Stack.Screen name="post/[id]" />
          <Stack.Screen name="people" />
          <Stack.Screen name="notifications" />
          <Stack.Screen name="chat/[id]" />
          <Stack.Screen name="blocked" />
          <Stack.Screen name="user/[id]" />
          <Stack.Screen name="connections/[id]" />
        </Stack.Protected>
        <Stack.Protected guard={!user}>
          <Stack.Screen name="login" />
          <Stack.Screen name="register" />
        </Stack.Protected>
      </Stack>
      <ToastHost bottom={user ? NAV_SPACE - 12 : 0} />
    </>
  );
}
