// Theme colors. No React code, so tests can check every combination.
import type { Settings } from './model';

/** The colors one theme preset sets. Every pair a screen shows text on is checked in themes.test.ts. */
export interface Palette {
  name: string;
  bg: string; // main background
  side: string; // sidebar
  off: string; // weekends and days outside the month
  line: string; // borders
  hover: string; // pressed buttons, drop targets, the view switch
  text: string;
  muted: string; // secondary text
  danger: string; // overdue and delete
}
export interface Accent {
  name: string;
  color: string; // primary buttons and today's date
  onColor: string; // text on top of it
}

export const LIGHT_THEMES = {
  classic: { name: 'Classic', bg: '#ffffff', side: '#f5f5f6', off: '#fafafa', line: '#e2e2e5', hover: '#ebebee', text: '#1d1d1f', muted: '#66666b', danger: '#a3443c' },
  pink: { name: 'Pink', bg: '#fff7fa', side: '#fde9f0', off: '#fdf0f5', line: '#f1d0dc', hover: '#f8dce7', text: '#2b1d22', muted: '#735c66', danger: '#a3443c' },
  yellow: { name: 'Yellow', bg: '#fffdf2', side: '#fdf5d3', off: '#fef9e3', line: '#ece0ae', hover: '#f6ebc2', text: '#2a2617', muted: '#6b634b', danger: '#a3443c' },
  green: { name: 'Green', bg: '#f6fcf8', side: '#e3f4e8', off: '#edf8f1', line: '#c9e4d1', hover: '#d7eedf', text: '#18261d', muted: '#566b5d', danger: '#a3443c' },
  blue: { name: 'Blue', bg: '#f6faff', side: '#e2edfc', off: '#ecf3fe', line: '#c9d9f0', hover: '#d6e4f7', text: '#18202b', muted: '#586273', danger: '#a3443c' },
  purple: { name: 'Purple', bg: '#faf7ff', side: '#eee6fc', off: '#f4eefe', line: '#dacef2', hover: '#e5dbf8', text: '#221c2b', muted: '#645b73', danger: '#a3443c' },
} satisfies Record<string, Palette>;

export const DARK_THEMES = {
  classic: { name: 'Classic', bg: '#1c1c1e', side: '#252527', off: '#19191b', line: '#38383b', hover: '#343437', text: '#f2f2f4', muted: '#a0a0a7', danger: '#e8958d' },
  pink: { name: 'Pink', bg: '#231a1f', side: '#2c2127', off: '#1f171b', line: '#45343c', hover: '#3b2d34', text: '#f7eef2', muted: '#bba7b0', danger: '#e8958d' },
  yellow: { name: 'Yellow', bg: '#211f17', side: '#2a271d', off: '#1d1b14', line: '#423d2c', hover: '#383424', text: '#f5f1e4', muted: '#b6ae97', danger: '#e8958d' },
  green: { name: 'Green', bg: '#18201b', side: '#1f2922', off: '#151c18', line: '#32413a', hover: '#2a362f', text: '#ecf4ef', muted: '#a3b5aa', danger: '#e8958d' },
  blue: { name: 'Blue', bg: '#181d24', side: '#1f252e', off: '#151a20', line: '#323b48', hover: '#2a313c', text: '#edf2f8', muted: '#a4aebb', danger: '#e8958d' },
  purple: { name: 'Purple', bg: '#1e1a24', side: '#26212e', off: '#1a1720', line: '#3b3348', hover: '#322b3c', text: '#f2eef8', muted: '#aea6bb', danger: '#e8958d' },
} satisfies Record<string, Palette>;

const INK = '#232129'; // dark text that reads on every pastel accent
export const ACCENTS = {
  red: { name: 'Red', color: '#a8504a', onColor: '#ffffff' },
  pink: { name: 'Pink', color: '#f4a3c4', onColor: INK },
  yellow: { name: 'Yellow', color: '#f6d670', onColor: INK },
  green: { name: 'Green', color: '#9fd9b2', onColor: INK },
  blue: { name: 'Blue', color: '#a5c5f5', onColor: INK },
  purple: { name: 'Purple', color: '#c6b2f2', onColor: INK },
} satisfies Record<string, Accent>;

export type Theme = Palette & { accent: string; onAccent: string; dark: boolean; tint: string };

const pick = <T>(table: Record<string, T>, id: string, fallback: T) => table[id] ?? fallback;

export function makeTheme(settings: Settings, systemDark: boolean): Theme {
  const dark = settings.appearance === 'system' ? systemDark : settings.appearance === 'dark';
  const palette = dark
    ? pick<Palette>(DARK_THEMES, settings.darkTheme, DARK_THEMES.classic)
    : pick<Palette>(LIGHT_THEMES, settings.lightTheme, LIGHT_THEMES.classic);
  const accent = pick<Accent>(ACCENTS, settings.accent, ACCENTS.red);
  return { ...palette, accent: accent.color, onAccent: accent.onColor, dark, tint: dark ? '33' : '2b' };
}
