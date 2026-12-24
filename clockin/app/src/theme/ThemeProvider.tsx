import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SystemUI from 'expo-system-ui';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { Appearance, useColorScheme } from 'react-native';
import { darkColors, lightColors, tintOn, type Colors } from './tokens';

export type ThemeMode = 'light' | 'dark' | 'system';

type Theme = {
  c: Colors;
  dark: boolean;
  mode: ThemeMode;
  /** Changes this device only. Use `useSession().updateUser({ theme })` too, to save it on the account. */
  setMode: (mode: ThemeMode) => void;
  tint: (index: number) => string;
  /** Icon and text color on top of a tint. */
  onTint: (index: number) => string;
  /** The tint as text or an icon on a panel. */
  tintText: (index: number) => string;
};

const KEY = 'theme_mode';
const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider({ children }: PropsWithChildren) {
  const system = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('system');

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((saved) => {
      if (saved === 'light' || saved === 'dark' || saved === 'system') setModeState(saved);
    });
  }, []);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    AsyncStorage.setItem(KEY, next).catch(() => {});
  }, []);

  // System dialogs and keyboards follow the app's theme too
  useEffect(() => {
    Appearance.setColorScheme(mode === 'system' ? 'unspecified' : mode);
  }, [mode]);

  const dark = mode === 'system' ? system === 'dark' : mode === 'dark';
  const theme = useMemo<Theme>(() => {
    const c = dark ? darkColors : lightColors;
    return {
      c,
      dark,
      mode,
      setMode,
      tint: (i) => tintOn(dark, i).fill,
      onTint: (i) => tintOn(dark, i).on,
      tintText: (i) => c.tintText[Math.abs(i) % c.tintText.length],
    };
  }, [dark, mode, setMode]);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(theme.c.bg).catch(() => {});
  }, [theme]);

  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('useTheme needs ThemeProvider');
  return theme;
}
