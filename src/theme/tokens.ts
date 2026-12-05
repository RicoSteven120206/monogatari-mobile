export const colors = {
  // dasar
  paper: '#FBF7F0',      // latar layar
  surface: '#FFFFFF',    // latar kartu
  ink: '#1F1B2E',        // teks utama
  ink2: '#5B566B',       // teks sekunder
  line: '#E7E0D3',       // garis tepi
  muted: '#EFE9DD',      // latar netral (bar kosong, chip)
  disabled: '#D8D1C4',
  placeholder: '#A79E8C',
  overlay: 'rgba(31,27,46,0.35)',

  // aksi utama & huruf baru di cerita
  red: '#C8412D',
  redSoft: '#FBE6E1',

  // token cerita
  kotoba: '#F2B926',     // kosakata
  kotobaSoft: '#FFF3CF',
  kotobaText: '#8A6500',
  bunpo: '#2F6FDB',      // tata bahasa
  bunpoSoft: '#E2ECFC',

  // status
  green: '#2E8B57',
  greenSoft: '#DFF2E7',
  orange: '#E0812A',
  warningSoft: '#FFF3CF',
  warningText: '#6B5200',

  // premium
  premium: '#2A2438',
  premiumText: '#E7E2F3',
  premiumMuted: '#CFC9DE',
  gold: '#F6D77A',
} as const;

/** Warna tombol penilaian FSRS. */
export const gradeColors = {
  again: '#B33A2A', // Lupa
  hard: colors.orange, // Sulit
  good: colors.green, // Bisa
  easy: colors.bunpo, // Mudah
} as const;

/** Nama font dari @expo-google-fonts/plus-jakarta-sans. Teks Jepang memakai font sistem. */
export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
} as const;

export const fontSize = {
  label: 11,
  small: 12.5,
  body: 14,
  h3: 15,
  h2: 18,
  h1: 24,
} as const;

/** Jarak dasar 4/8 px. */
export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 14,
  xl: 20,
  pill: 999,
} as const;

/** Ukuran tetap lain. */
export const size = {
  touch: 44,        // area sentuh minimal
  button: 48,
  contentMax: 640,  // lebar maksimal isi di web/desktop
} as const;