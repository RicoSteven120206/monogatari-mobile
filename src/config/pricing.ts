// HARGA & ATURAN MONETISASI — v6.1 (semua angka di satu tempat).
//
// ⚠ HARGA PREMIUM MASIH ASUMSI: file PPT belum diterima, jadi angka di bawah memakai harga
//   dari desain sebelumnya (Bulanan Rp 29.000 · 3 Bulan Rp 99.000). Ganti angka di sini saja;
//   semua layar (Premium, Simulasi Tes, Pengaturan) otomatis ikut.
//
// PURCHASE_MODE:
//   'simulasi' = tombol beli langsung mengaktifkan premium/tiket di HP ini, TANPA uang sungguhan
//                (backend belum punya endpoint pembayaran). Ditandai "SIMULASI" di layar.
//   'server'   = nanti, setelah backend punya endpoint checkout (lihat services/purchase.ts).
//
// v6.1:
//   - ENERGI DI-HOLD: ENERGY_ENABLED = false → semua pertemuan terbuka tanpa energi dan chip ⚡
//     tidak tampil. Kode energi tetap ada; ubah ke true untuk menyalakannya lagi.
//   - TIKET untuk SIMULASI LENGKAP: 1 tiket = 1 kali Simulasi lengkap JFT-Basic.
//     Tryout per jenis (mendengarkan / kosakata / menyusun kata) dihapus.

export type PlanCode = 'premium_1m' | 'premium_3m';

export type PremiumPlan = {
  code: PlanCode;
  title: string;
  price: number; // rupiah
  months: number;
  note: string;
  badge?: string;
};

export const PREMIUM_PLANS: PremiumPlan[] = [
  { code: 'premium_1m', title: 'Bulanan', price: 29_000, months: 1, note: 'Bisa berhenti kapan saja' },
  { code: 'premium_3m', title: 'Persiapan Ujian 3 Bulan', price: 99_000, months: 3, note: 'Paling hemat untuk persiapan ujian', badge: 'Hemat' },
];

/** Free trial premium setelah membuat akun. */
export const TRIAL_DAYS = 7;

/** Harga 1 tiket = 1 kali Simulasi lengkap JFT-Basic. */
export const TICKET_PRICE = 10_000;

/** Pilihan jumlah tiket di layar beli tiket. */
export const TICKET_PACKS = [1, 3, 5];

/** Simulasi lengkap gratis untuk setiap pengguna (sebelum butuh tiket / Premium). */
export const FREE_SIMULATIONS = 1;

/** Energi: false = di-hold (tidak dipakai). */
export const ENERGY_ENABLED = false;

/** Energi pengguna gratis per hari (1 pertemuan baru = 1 energi). Premium: tanpa batas. */
export const FREE_ENERGY_PER_DAY = 2;

export const PURCHASE_MODE: 'simulasi' | 'server' = 'simulasi';

export const rupiah = (n: number) => `Rp ${n.toLocaleString('id-ID')}`; 