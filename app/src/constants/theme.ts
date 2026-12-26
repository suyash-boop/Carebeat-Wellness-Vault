/**
 * CareBeat design tokens — light, pastel theme.
 *
 * Direction: soft grey canvas, white rounded cards, near-black text and a
 * pastel red primary that echoes the maroon CareBeat heart. No dark fills. The audience is older,
 * post-discharge cardiac patients, so the type scale is larger than typical
 * defaults (18pt body) and touch targets are at least 56pt.
 *
 * All text sits on light surfaces in `text`/`textMuted`, so contrast never
 * depends on an accent colour. Accent "strong" shades are for icons and
 * selection outlines only.
 *
 * Emergency actions are the one solid fill (a clear red with white text) so
 * they never blend into the pastel red UI, and are always identified by the
 * emergency icon, an explicit label and a fixed position, never colour alone.
 */

import { Platform } from 'react-native';

export const Colors = {
  background: '#EEF0F3',
  surface: '#FFFFFF',
  surfaceMuted: '#F4F5F7',
  border: '#E6E8EC',

  text: '#17181C',
  textMuted: '#6B6F77',
  /** Inline validation text only (meets 4.5:1 on white). */
  errorText: '#B3324A',

  /** Pastel red: primary actions, selection and the voice button. */
  primary: '#FFD5D1',
  primaryPressed: '#FFC2BC',
  primarySoft: '#FFEEEC',
  primaryStrong: '#D4534B',
  onPrimary: '#17181C',

  /** Emergency (Get Help, Call 112): solid red; white text meets 4.5:1. */
  danger: '#D93035',
  dangerPressed: '#BF272C',
  dangerSoft: '#FFE7E6',
  dangerStrong: '#C42B2F',
  onDanger: '#FFFFFF',

  limeSoft: '#EEF8D3',
  limeStrong: '#6A9A10',
  skySoft: '#E6EFFB',
  skyStrong: '#4A80C2',
  peachSoft: '#FFEEDF',
  peachStrong: '#E5772E',
} as const;

export type ThemeColor = keyof typeof Colors;

/** Pastel pairings for icon badges, chips and feature accents. */
export const Accents = {
  primary: { background: Colors.primarySoft, foreground: Colors.primaryStrong },
  rose: { background: Colors.dangerSoft, foreground: Colors.dangerStrong },
  lime: { background: Colors.limeSoft, foreground: Colors.limeStrong },
  sky: { background: Colors.skySoft, foreground: Colors.skyStrong },
  peach: { background: Colors.peachSoft, foreground: Colors.peachStrong },
  neutral: { background: Colors.surfaceMuted, foreground: Colors.text },
} as const;

export type Accent = keyof typeof Accents;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const Radius = {
  sm: 10,
  md: 16,
  lg: 24,
  xl: 32,
  pill: 999,
} as const;

export const Typography = {
  display: { fontSize: 34, lineHeight: 42, fontWeight: '500' },
  title: { fontSize: 26, lineHeight: 34, fontWeight: '600' },
  heading: { fontSize: 20, lineHeight: 28, fontWeight: '600' },
  /** Large figures on stat cards (e.g. "112", "6h 42m"). */
  metric: { fontSize: 34, lineHeight: 42, fontWeight: '400' },
  body: { fontSize: 18, lineHeight: 27, fontWeight: '400' },
  bodyStrong: { fontSize: 18, lineHeight: 27, fontWeight: '600' },
  caption: { fontSize: 15, lineHeight: 22, fontWeight: '400' },
  // Generous line height: Devanagari vowel marks clip at tighter values.
  label: { fontSize: 13, lineHeight: 20, fontWeight: '600' },
} as const;

export type TypographyVariant = keyof typeof Typography;

/** Platform guidance is 44–48pt; larger for older users. */
export const MinTouchTarget = 56;

/** Keeps content readable on tablets and wide web windows. */
export const MaxContentWidth = 640;

/** Subtle lift for floating surfaces (tab bar). */
export const Elevation = Platform.select({
  web: { boxShadow: '0 6px 24px rgba(23, 24, 28, 0.06)' },
  default: {
    shadowColor: '#17181C',
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
});

/** Native uses the platform system font (which covers Devanagari); web needs an explicit stack. */
export const Fonts = Platform.select({
  web: {
    sans: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Noto Sans', 'Noto Sans Devanagari', sans-serif",
  },
  default: { sans: undefined },
});
