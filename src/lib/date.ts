const DAY_MS = 24 * 60 * 60 * 1000;

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const HARI_PANJANG = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN_PANJANG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

/** Kunci tanggal lokal "YYYY-MM-DD", contoh "2026-12-05". */
export function dayKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Ubah "YYYY-MM-DD" menjadi Date lokal jam 00:00. */
export function parseDayKey(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** true jika teks berformat "YYYY-MM-DD" dan tanggalnya benar-benar ada. */
export function isValidDayKey(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = parseDayKey(s);
  return dayKey(d) === s; // menolak tanggal seperti 2027-02-31
}

export function startOfDay(d: Date = new Date()): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Selisih hari kalender dari a ke b (b - a). */
export function daysBetween(a: Date, b: Date): number {
  return Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / DAY_MS);
}

/** Tambah n hari (boleh negatif). */
export function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

/** "2027-03-14" → "14 Mar 2027" */
export function formatTanggal(key: string): string {
  const d = parseDayKey(key);
  return `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
}

/** Date → "14 Mar 2027" */
export function formatDate(d: Date): string {
  return formatTanggal(dayKey(d));
}

/** Date → "Senin, 7 Desember" (judul kecil di Beranda) */
export function tanggalPanjang(d: Date = new Date()): string {
  return `${HARI_PANJANG[d.getDay()]}, ${d.getDate()} ${BULAN_PANJANG[d.getMonth()]}`;
}

/** Nama hari singkat, contoh "Sen". */
export function dayName(key: string): string {
  return HARI[parseDayKey(key).getDay()];
}

/** n kunci tanggal terakhir, dari yang paling lama sampai hari ini. */
export function lastDays(n: number, today: Date = new Date()): string[] {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push(dayKey(addDays(today, -i)));
  return out;
}

/** Sapaan sesuai jam lokal. */
export function sapaan(d: Date = new Date()): string {
  const h = d.getHours();
  if (h < 11) return 'Selamat pagi';
  if (h < 15) return 'Selamat siang';
  if (h < 18) return 'Selamat sore';
  return 'Selamat malam';
}

export { DAY_MS };
