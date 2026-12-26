import React, { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Appearance, StyleSheet, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { API_CONFIG } from '@/services/config/api.config';
import { Scheme, Theme, themes } from './index';

export const THEME_MODES = ['light', 'dark', 'system'] as const;
export type ThemeMode = (typeof THEME_MODES)[number];

const KEY = API_CONFIG.STORAGE_KEYS.THEME_MODE;
const isMode = (v: unknown): v is ThemeMode => THEME_MODES.includes(v as ThemeMode);

type Setting = { mode: ThemeMode; setMode: (mode: ThemeMode) => void };

// Defaults, so a component rendered without the provider (a unit test) is simply light.
const ThemeContext = createContext<Theme>(themes.light);
const SettingContext = createContext<Setting>({ mode: 'system', setMode: () => {} });

/** The colours in use now. */
export const useTheme = () => useContext(ThemeContext);

/** The person's choice, for the Theme row on Profile. */
export const useThemeMode = () => useContext(SettingContext);

/**
 * Resolves the saved choice (Light, Dark or System) to a colour set. Renders nothing until the choice has been read:
 * the splash screen is still up then, so the app never flashes in the wrong colours.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .catch(() => null)
      .then((saved) => setModeState((now) => now ?? (isMode(saved) ? saved : 'system')));
  }, []);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    AsyncStorage.setItem(KEY, next).catch(() => {}); // not saved: the choice still holds until the app closes
  }, []);

  // Native parts (alerts, keyboard, pickers) follow the choice too. 'auto' hands it back to the phone.
  useEffect(() => {
    if (mode) Appearance.setColorScheme(mode === 'system' ? 'auto' : mode);
  }, [mode]);

  const scheme: Scheme = (mode === 'system' ? system : mode) === 'dark' ? 'dark' : 'light';
  const theme = themes[scheme];

  // The window behind the app, seen while the keyboard or a screen slides
  useEffect(() => {
    if (mode) SystemUI.setBackgroundColorAsync(theme.color.bg).catch(() => {});
  }, [mode, theme]);

  const setting = useMemo(() => ({ mode: mode ?? 'system', setMode }), [mode, setMode]);

  if (!mode) return null;
  return (
    <SettingContext.Provider value={setting}>
      <ThemeContext.Provider value={theme}>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        {children}
      </ThemeContext.Provider>
    </SettingContext.Provider>
  );
}

/** StyleSheet.create for styles that read colours: returns a hook, and each scheme's sheet is built once. */
export function makeStyles<const T extends Parameters<typeof StyleSheet.create>[0]>(build: (theme: Theme) => T) {
  const sheets: Partial<Record<Scheme, Readonly<T>>> = {};
  return function useStyles(): Readonly<T> {
    const theme = useTheme();
    return (sheets[theme.scheme] ??= StyleSheet.create(build(theme)));
  };
}
