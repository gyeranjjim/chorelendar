import { createContext, createElement, useContext, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { DEFAULT_SETTINGS, TAG_COLORS, UNTAGGED_COLOR, type Settings, type Tag } from './model';
import { makeTheme, type Theme } from './themes';

export type { Theme } from './themes';

const ThemeContext = createContext<Theme>(makeTheme(DEFAULT_SETTINGS, false));
const SettingsContext = createContext<Settings>(DEFAULT_SETTINGS);
const TagsContext = createContext<Tag[]>([]);

/** Gives every screen the theme, settings and tags. */
export function ThemeProvider({ settings, tags, children }: { settings: Settings; tags: Tag[]; children: ReactNode }) {
  const systemDark = useColorScheme() === 'dark';
  return createElement(SettingsContext.Provider, { value: settings },
    createElement(TagsContext.Provider, { value: tags },
      createElement(ThemeContext.Provider, { value: makeTheme(settings, systemDark) }, children)));
}

export const useTheme = () => useContext(ThemeContext);
export const useSettings = () => useContext(SettingsContext);
export const useTags = () => useContext(TagsContext);
/** The color of a chore's tag, or grey for untagged chores. */
export function useTagColor(id: string | null) {
  const tag = useTags().find(x => x.id === id);
  return tag ? TAG_COLORS[tag.color].color : UNTAGGED_COLOR;
}
