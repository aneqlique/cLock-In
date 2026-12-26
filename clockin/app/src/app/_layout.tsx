import { Fustat_400Regular } from '@expo-google-fonts/fustat/400Regular';
import { Fustat_500Medium } from '@expo-google-fonts/fustat/500Medium';
import { Fustat_600SemiBold } from '@expo-google-fonts/fustat/600SemiBold';
import { Fustat_700Bold } from '@expo-google-fonts/fustat/700Bold';
import { Fustat_800ExtraBold } from '@expo-google-fonts/fustat/800ExtraBold';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { SplashScreen, Stack, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { AppState, Pressable, Text as RNText, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { ToastHost } from '@/components/feedback';
import { NAV_SPACE } from '@/components/Screen';
import { keepCrash, watchCrashes } from '@/lib/crashes';
import { SessionProvider, useSession } from '@/state/session';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';
import { palette } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync();
watchCrashes();

/** Opening a profile from a widget still leaves the tabs to go back to. */
export const unstable_settings = { anchor: '(tabs)' };

/** Shown when a page breaks, instead of an empty screen. Outside the theme, so it brings its own colors. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    SplashScreen.hide();
    void keepCrash(error);
  }, [error]);
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 32, backgroundColor: palette.cream }}>
      <RNText style={{ fontSize: 22, fontWeight: '700', color: palette.ink, textAlign: 'center' }}>Something went wrong</RNText>
      <RNText style={{ fontSize: 16, color: palette.ink, textAlign: 'center' }}>Your saved tasks and entries are safe.</RNText>
      <Pressable accessibilityRole="button" onPress={() => void retry()} style={{ minHeight: 52, justifyContent: 'center', paddingHorizontal: 28, borderRadius: 26, backgroundColor: palette.black }}>
        <RNText style={{ fontSize: 16, fontWeight: '600', color: palette.cream }}>Try again</RNText>
      </Pressable>
    </View>
  );
}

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
          <Stack.Screen name="forgot" />
        </Stack.Protected>
        <Stack.Screen name="privacy" />
      </Stack>
      <ToastHost bottom={user ? NAV_SPACE - 12 : 0} />
    </>
  );
}
