// HARGA & ATURAN MONETISASI — v7 (semua angka di satu tempat).
//
// v7 (harga baru):
//   Langganan Premium : 1 bulan Rp 45.000 · 3 bulan Rp 89.000 · 6 bulan Rp 159.000
//   Tiket simulasi    : 1 tiket Rp 15.000 · 3 tiket Rp 39.000
//   Ganti angka di sini saja; layar Premium, Tiket, Simulasi Tes, dan Pengaturan otomatis ikut.
//
// PURCHASE_MODE:
//   'simulasi' = tombol beli langsung mengaktifkan premium/tiket di HP ini, TANPA uang sungguhan
//                (backend belum punya endpoint pembayaran). Ditandai "SIMULASI" di layar.
//   'server'   = nanti, setelah pembayaran Google Play Billing + verifikasi backend siap (Paket 4).
//
// Catatan v6.1 yang masih berlaku:
//   - ENERGI DI-HOLD: ENERGY_ENABLED = false.
//   - 1 tiket = 1 kali Simulasi lengkap JFT-Basic.

export type PlanCode = 'premium_1m' | 'premium_3m' | 'premium_6m';

export type PremiumPlan = {
  code: PlanCode;
  title: string;
  price: number; // rupiah
  months: number;
  note: string;
  badge?: string;
};

export const PREMIUM_PLANS: PremiumPlan[] = [
  { code: 'premium_1m', title: '1 bulan', price: 45_000, months: 1, note: 'Bisa berhenti kapan saja' },
  { code: 'premium_3m', title: '3 bulan', price: 89_000, months: 3, note: 'Pas untuk persiapan 1 kali ujian', badge: 'Paling laku' },
  { code: 'premium_6m', title: '6 bulan', price: 159_000, months: 6, note: 'Untuk persiapan panjang', badge: 'Paling hemat' },
];

/** Paket yang terpilih saat layar Premium dibuka. */
export const DEFAULT_PLAN: PlanCode = 'premium_3m';

/** Harga per bulan, dibulatkan ke ratusan. Contoh 3 bulan Rp 89.000 → Rp 29.700. */
export function pricePerMonth(p: PremiumPlan): number {
  return Math.round(p.price / p.months / 100) * 100;
}

/** Persen hemat dibanding membayar paket 1 bulan berulang kali. Contoh 3 bulan → 34. */
export function savingPercent(p: PremiumPlan): number {
  const monthly = PREMIUM_PLANS[0].price;
  if (p.months <= 1) return 0;
  return Math.round((1 - p.price / (monthly * p.months)) * 100);
}

/** Free trial premium setelah membuat akun. */
export const TRIAL_DAYS = 7;

/** Harga 1 tiket (dipakai chip tiket di tab Simulasi Tes). 1 tiket = 1 kali Simulasi lengkap JFT-Basic. */
export const TICKET_PRICE = 15_000;

export type TicketPack = { count: number; price: number; badge?: string };

/** Pilihan paket tiket di layar beli tiket. */
export const TICKET_PACKS: TicketPack[] = [
  { count: 1, price: 15_000 },
  { count: 3, price: 39_000, badge: 'Hemat' },
];

/** Simulasi lengkap gratis untuk setiap pengguna (sebelum butuh tiket / Premium). */
export const FREE_SIMULATIONS = 1;

/**
 * Batas simulasi lengkap per hari (reset 00.00).
 * Angka ini sudah ditampilkan di layar Premium & Tiket; penegakan batasnya dibuat di Paket 3.
 */
export const SIM_DAILY_LIMIT_PREMIUM = 3;
export const SIM_DAILY_LIMIT_TICKET = 2;

/** Energi: false = di-hold (tidak dipakai). */
export const ENERGY_ENABLED = false;

/** Energi pengguna gratis per hari (1 pertemuan baru = 1 energi). Premium: tanpa batas. */
export const FREE_ENERGY_PER_DAY = 2;

export const PURCHASE_MODE: 'simulasi' | 'server' = 'simulasi';

export const rupiah = (n: number) => `Rp ${n.toLocaleString('id-ID')}`;