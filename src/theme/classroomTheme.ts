export const COLORS = {
  // Core surfaces
  background: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceVariant: '#F8F9FA',
  surfaceSubtle: '#F1F3F4',
  scrim: 'rgba(0, 0, 0, 0.45)',

  // Borders & Dividers
  border: '#DADCE0',
  borderLight: '#E8EAED',
  divider: '#E0E0E0',

  // Text
  textPrimary: '#202124',
  textSecondary: '#5F6368',
  textTertiary: '#80868B',
  textOnColor: '#FFFFFF',

  // Google Brand & Semantic Colors
  googleBlue: '#1A73E8',
  googleBlueDark: '#174EA6',
  googleBlueLight: '#E8F0FE',
  googleRed: '#D93025',
  googleRedLight: '#FCE8E6',
  googleYellow: '#F9AB00',
  googleGreen: '#137333',
  googleGreenBright: '#1E8E3E',
  googleGreenLight: '#E6F4EA',
  googleOrange: '#E37400',

  // Status badges
  statusAssigned: '#137333',
  statusTurnedIn: '#3C4043',
  statusMissing: '#D93025',
  statusGraded: '#137333',
  statusLate: '#D93025',
} as const;

export type CourseThemeKey =
  | 'blue'
  | 'teal'
  | 'green'
  | 'purple'
  | 'orange'
  | 'pink'
  | 'slate';

export interface CourseTheme {
  key: CourseThemeKey;
  label: string;
  primary: string;
  secondary: string;
  accent: string;
  light: string;
  pattern: 'code' | 'books' | 'geometry' | 'chemistry' | 'notebook' | 'art' | 'graduation';
}

export const COURSE_THEMES: Record<CourseThemeKey, CourseTheme> = {
  blue: {
    key: 'blue',
    label: 'Cobalt Blue',
    primary: '#1967D2',
    secondary: '#174EA6',
    accent: '#4285F4',
    light: '#E8F0FE',
    pattern: 'code',
  },
  teal: {
    key: 'teal',
    label: 'Teal',
    primary: '#007B83',
    secondary: '#00575E',
    accent: '#12B5CB',
    light: '#E4F7FB',
    pattern: 'chemistry',
  },
  green: {
    key: 'green',
    label: 'Forest Green',
    primary: '#137333',
    secondary: '#0D652D',
    accent: '#34A853',
    light: '#E6F4EA',
    pattern: 'geometry',
  },
  purple: {
    key: 'purple',
    label: 'Royal Purple',
    primary: '#7627BB',
    secondary: '#5B1A96',
    accent: '#A142F4',
    light: '#F3E8FD',
    pattern: 'books',
  },
  orange: {
    key: 'orange',
    label: 'Warm Orange',
    primary: '#C26401',
    secondary: '#9E4F00',
    accent: '#FA903E',
    light: '#FEF7E0',
    pattern: 'notebook',
  },
  pink: {
    key: 'pink',
    label: 'Berry Pink',
    primary: '#B80672',
    secondary: '#8C0055',
    accent: '#F439A0',
    light: '#FDE7F3',
    pattern: 'art',
  },
  slate: {
    key: 'slate',
    label: 'Graphite',
    primary: '#3C4043',
    secondary: '#202124',
    accent: '#5F6368',
    light: '#F1F3F4',
    pattern: 'graduation',
  },
};

export const AVATAR_COLORS = [
  '#1A73E8',
  '#007B83',
  '#137333',
  '#7627BB',
  '#C26401',
  '#B80672',
  '#D93025',
  '#3C4043',
];

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}
