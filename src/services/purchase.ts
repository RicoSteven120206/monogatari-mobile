// PEMBELIAN (v6) — premium & tiket simulasi tes.
// PURCHASE_MODE 'simulasi' (sekarang): tampil konfirmasi "SIMULASI", lalu hak akses diaktifkan
// di HP ini TANPA uang sungguhan, karena backend belum punya endpoint pembayaran.
// Nanti (PURCHASE_MODE 'server'): ganti isi confirmPurchase dengan checkout ke backend /
// Google Play Billing, dan aktifkan hak akses hanya setelah server mengonfirmasi.

import { PURCHASE_MODE, rupiah } from '@/config/pricing';
import { Alert, Platform } from 'react-native';

export type PurchaseResult = { ok: true } | { ok: false; message: string | null };

/** Tampilkan konfirmasi pembelian. ok=true → pemanggil mengaktifkan premium / tiket. */
export function confirmPurchase(title: string, price: number): Promise<PurchaseResult> {
  if (PURCHASE_MODE !== 'simulasi') {
    return Promise.resolve({ ok: false, message: 'Pembayaran belum tersedia. Coba lagi setelah aplikasi diperbarui.' });
  }
  const msg = `${title} · ${rupiah(price)}\n\nSIMULASI PEMBAYARAN: tidak ada uang yang ditagih. Akses langsung aktif di HP ini.`;
  return new Promise((resolve) => {
    if (Platform.OS === 'web') {
      resolve(window.confirm(msg) ? { ok: true } : { ok: false, message: null });
      return;
    }
    Alert.alert('Konfirmasi pembelian', msg, [
      { text: 'Batal', style: 'cancel', onPress: () => resolve({ ok: false, message: null }) },
      { text: `Bayar ${rupiah(price)}`, onPress: () => resolve({ ok: true }) },
    ]);
  });
}

export const purchaseIsSimulated = PURCHASE_MODE === 'simulasi';