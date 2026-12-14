import { useColorScheme } from 'react-native';

const light = {
  bg: '#ffffff', side: '#f5f5f6', text: '#1d1d1f', muted: '#6b6b70', line: '#e2e2e5',
  hover: '#ebebee', off: '#fafafa', accent: '#d93025', danger: '#c5281d', tint: '2b', dark: false,
};
export type Theme = typeof light;
const dark: Theme = {
  bg: '#1c1c1e', side: '#252527', text: '#f2f2f4', muted: '#a0a0a7', line: '#38383b',
  hover: '#343437', off: '#19191b', accent: '#d93a30', danger: '#ff8078', tint: '33', dark: true,
};
export const useTheme = (): Theme => (useColorScheme() === 'dark' ? dark : light);
