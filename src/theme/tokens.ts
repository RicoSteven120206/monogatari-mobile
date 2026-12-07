import { Platform, type ViewStyle } from 'react-native';

export const colors = {
  // dasar (APK: --bg, --card, --ink, --mut, --mut2, --line, --line2)
  paper: '#FBF8F3',
  surface: '#FFFFFF',
  ink: '#1C2136',
  ink2: '#6B7088',
  ink3: '#9A9EB2',
  line: '#EFEADF',
  line2: '#E3DDCF',
  muted: '#F2EEE5',      // latar tag / chip netral
  mutedIcon: '#F4F0E8',  // latar ikon langkah / tombol suara
  disabled: '#D8D1C4',
  placeholder: '#A79E8C',
  overlay: 'rgba(20,25,45,0.42)',

  // aksen (APK: --red, --red-d, --red2)
  red: '#D23B30',
  redTop: '#DE4438',     // bagian atas gradasi tombol
  redDark: '#A92A21',    // "bayangan 3D" tombol
  redSoft: '#FFF0EE',
  redLine: '#F2B8B3',

  // navy (APK: --navy, --navy2)
  navy: '#1C2136',
  navy2: '#2D3558',

  // token cerita (APK: --k, --g)
  kotoba: '#FFE680',
  kotobaSoft: '#FFF3CF',
  kotobaText: '#8A6500',
  bunpo: '#2D5BB8',
  bunpoSoft: '#D3E3FF',
  blue: '#2D5BB8',
  blueSoft: '#E6EEFC',
  blueSoft2: '#E8F0FD',

  // status
  green: '#22A061',
  greenSoft: '#E8F7EE',
  greenLine: '#B8E3CB',
  orange: '#B9770E',
  warningSoft: '#FFF6DF',
  warningLine: '#F8E7B8',
  warningText: '#5A4A00',
  hotBg: '#FFF4E0',
  hotLine: '#FFD8A8',
  hotText: '#A4520C',
  danger: '#B3261E',
  dangerSoft: '#FDECEB',

  // premium (APK: kartu promo merah muda-oranye)
  premium: '#1C2136',
  premiumText: '#FFFFFF',
  premiumMuted: 'rgba(255,255,255,0.7)',
  promo: '#FFEBE2',
  gold: '#F2B632',
} as const;

/** Warna tombol penilaian FSRS (APK: .rate.r0 – .r3). */
export const gradeColors = {
  again: '#C0392B', // Lupa
  hard: '#B9770E',  // Sulit
  good: '#22A061',  // Bisa
  easy: '#2D5BB8',  // Mudah
} as const;

export const gradeLines = {
  again: '#F3C0BA',
  hard: '#F6DCAE',
  good: '#B8E3CB',
  easy: '#C9D9F6',
} as const;

/** Nama font dari @expo-google-fonts/plus-jakarta-sans. Teks Jepang memakai font sistem (Noto Sans JP di Android). */
export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
  /** Jakarta tidak punya 900; angka besar memakai 800 */
  black: 'PlusJakartaSans_800ExtraBold',
} as const;

export const jpFont = Platform.select({
  web: '"Noto Sans JP","Noto Sans CJK JP","Hiragino Sans","Yu Gothic",sans-serif',
  default: undefined,
});

export const fontSize = {
  label: 11.5,  // .ch
  small: 13,    // small
  body: 15,
  h3: 16,
  h2: 21,
  h1: 24,       // .h
} as const;

/** Jarak dasar 4/8 px. */
export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  screen: 18, // padding kiri-kanan layar APK
} as const;

export const radius = {
  sm: 8,
  md: 14,
  lg: 18,   // --r (kartu)
  xl: 24,   // kartu "hari ini"
  btn: 16,
  pill: 999,
} as const;

/** Ukuran tetap lain. */
export const size = {
  touch: 44,
  button: 54,       // .btn min-height
  contentMax: 480,  // #app max-width
} as const;

/** Bayangan (APK: --sh1, --sh2). */
export const shadow: Record<'sh1' | 'sh2' | 'today', ViewStyle> = {
  sh1: {
    shadowColor: '#1C2136',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  sh2: {
    shadowColor: '#1C2136',
    shadowOpacity: 0.09,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  today: {
    shadowColor: '#1C2136',
    shadowOpacity: 0.25,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 14 },
    elevation: 8,
  },
};