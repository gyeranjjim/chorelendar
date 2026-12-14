import { createContext, createElement, useContext, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { DEFAULT_SETTINGS, type Settings } from './model';
import { makeTheme, type Theme } from './themes';

export type { Theme } from './themes';

const ThemeContext = createContext<Theme>(makeTheme(DEFAULT_SETTINGS, false));
const SettingsContext = createContext<Settings>(DEFAULT_SETTINGS);

/** Gives every screen the theme and settings chosen in Settings. */
export function ThemeProvider({ settings, children }: { settings: Settings; children: ReactNode }) {
  const systemDark = useColorScheme() === 'dark';
  return createElement(SettingsContext.Provider, { value: settings },
    createElement(ThemeContext.Provider, { value: makeTheme(settings, systemDark) }, children));
}

export const useTheme = () => useContext(ThemeContext);
export const useSettings = () => useContext(SettingsContext);
