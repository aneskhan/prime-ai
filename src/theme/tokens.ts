/**
 * Design tokens.
 *
 * Two complete palettes rather than a light one with dark overrides, so a
 * missing token is a type error instead of an unreadable screen at night.
 */

import { Platform } from 'react-native';

export const palette = {
  green50: '#E8F8EE',
  green100: '#C9EFD8',
  green300: '#5FD08A',
  green500: '#22B24C',
  green600: '#189A40',
  green700: '#0F7C31',

  ink900: '#0B1220',
  ink800: '#111A2B',
  ink700: '#1B2536',
  ink600: '#2A3547',
  ink400: '#6B7687',
  ink300: '#98A2B3',
  ink200: '#D0D5DD',
  ink100: '#E7EAEF',
  ink50: '#F4F6F8',
  white: '#FFFFFF',

  amber500: '#F59E0B',
  red500: '#E5484D',
  blue500: '#3B82F6',
} as const;

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceRaised: string;
  surfaceSunken: string;
  border: string;
  borderStrong: string;

  text: string;
  textSecondary: string;
  textTertiary: string;
  textInverse: string;

  accent: string;
  accentPressed: string;
  accentSoft: string;
  onAccent: string;

  warning: string;
  danger: string;
  info: string;

  /** Track colour behind progress bars and gauges. */
  track: string;
  /** Scrim behind modals and the camera guidance chrome. */
  scrim: string;
}

const lightColors: ThemeColors = {
  background: palette.ink50,
  surface: palette.white,
  surfaceRaised: palette.white,
  surfaceSunken: palette.ink50,
  border: palette.ink100,
  borderStrong: palette.ink200,

  text: palette.ink900,
  textSecondary: palette.ink400,
  textTertiary: palette.ink300,
  textInverse: palette.white,

  accent: palette.green500,
  accentPressed: palette.green600,
  accentSoft: palette.green50,
  onAccent: palette.white,

  warning: palette.amber500,
  danger: palette.red500,
  info: palette.blue500,

  track: palette.ink100,
  scrim: 'rgba(11, 18, 32, 0.55)',
};

const darkColors: ThemeColors = {
  background: palette.ink900,
  surface: palette.ink800,
  surfaceRaised: palette.ink700,
  surfaceSunken: '#080D18',
  border: '#22304A',
  borderStrong: '#33415C',

  text: '#F3F6FA',
  textSecondary: '#9AA7BC',
  textTertiary: '#6B7A93',
  textInverse: palette.ink900,

  accent: palette.green300,
  accentPressed: palette.green500,
  accentSoft: 'rgba(95, 208, 138, 0.14)',
  onAccent: palette.ink900,

  warning: palette.amber500,
  danger: '#FF6369',
  info: '#5B9DFF',

  track: '#22304A',
  scrim: 'rgba(0, 0, 0, 0.65)',
};

export const colorSchemes = { light: lightColors, dark: darkColors };

/** 4pt grid. Every gap in the app comes from here. */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 40,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  pill: 999,
} as const;

/**
 * iOS uses the system face; Android's Roboto reads too light at these sizes,
 * so headings there lean on the medium/bold weights rather than a custom font.
 */
const fontFamily = Platform.select({
  ios: { regular: 'System', medium: 'System', semibold: 'System', bold: 'System' },
  default: {
    regular: 'sans-serif',
    medium: 'sans-serif-medium',
    semibold: 'sans-serif-medium',
    bold: 'sans-serif',
  },
});

export const typography = {
  display: { fontSize: 40, lineHeight: 46, fontWeight: '700', fontFamily: fontFamily.bold },
  title1: { fontSize: 28, lineHeight: 34, fontWeight: '700', fontFamily: fontFamily.bold },
  title2: { fontSize: 22, lineHeight: 28, fontWeight: '700', fontFamily: fontFamily.bold },
  title3: { fontSize: 18, lineHeight: 24, fontWeight: '600', fontFamily: fontFamily.semibold },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400', fontFamily: fontFamily.regular },
  bodyMedium: { fontSize: 15, lineHeight: 22, fontWeight: '600', fontFamily: fontFamily.semibold },
  callout: { fontSize: 13, lineHeight: 18, fontWeight: '400', fontFamily: fontFamily.regular },
  calloutMedium: { fontSize: 13, lineHeight: 18, fontWeight: '600', fontFamily: fontFamily.semibold },
  caption: { fontSize: 11, lineHeight: 15, fontWeight: '500', fontFamily: fontFamily.medium },
} as const;

export type TypographyVariant = keyof typeof typography;

/**
 * Elevation. iOS gets a soft ambient shadow; Android gets a real elevation so
 * it composites correctly against the system surfaces.
 */
export function elevation(level: 0 | 1 | 2 | 3, shadowColor: string = palette.ink900) {
  if (level === 0) return {};
  return Platform.select({
    ios: {
      shadowColor,
      shadowOpacity: [0, 0.05, 0.08, 0.12][level],
      shadowRadius: [0, 6, 14, 24][level],
      shadowOffset: { width: 0, height: [0, 2, 6, 12][level] },
    },
    android: { elevation: [0, 1, 3, 8][level] },
    default: {},
  });
}

/** Minimum touch target — 44pt on iOS (HIG), 48dp on Android (Material). */
export const hitSlopSize = Platform.OS === 'ios' ? 44 : 48;
