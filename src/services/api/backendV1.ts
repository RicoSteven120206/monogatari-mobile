// KONTRAK BACKEND TIM (Node.js/Fastify, Swagger /api/v1) — OPSI B: SERVER MENJADI PENENTU.
//
// File ini satu-satunya tempat yang tahu:
//   1. alamat endpoint backend tim (V1)
//   2. fitur mana yang SUDAH ada di backend (BACKEND_FEATURES)
//   3. cara membaca JSON backend menjadi bentuk yang dipakai aplikasi (read*)
//
// v5.1: bentuk JSON pertemuan, konten, flashcard, dan profil sudah dikunci dari Swagger
// (lihat backendTypes.ts).
// v5.3: bentuk auth dari Swagger (video 17 Des 14:07):
//   POST /auth/register { name, email, password }  → 201 { token, user: { id, role, name, email, createdAt } }
//   POST /auth/login    { email, password }        → 200 { token, user: {...} }
//   GET  /auth/me                                  → { id, role, name, email, createdAt, premium: { active, planCode, endAt } }
// Pembaca di bawah tetap toleran terhadap nama field lain.
//
// Alamat dasar di .env: EXPO_PUBLIC_API_URL=http://<ip-laptop>:3000/api
// (tanpa /v1 — /v1 sudah ditulis di path di bawah).
// Bentuk JSON lengkap tiap endpoint: backendTypes.ts. Penerjemah ke model aplikasi:
// src/services/server/serverMappers.ts. Panggilan bertipe: src/services/server/serverApi.ts.

import type { MeResponse, ProfileDto, SubscriptionDto, UserDto } from './types';

/** Alamat endpoint backend tim. Ubah di sini jika backend mengganti path. */
export const V1 = {
  health: '/health/',
  register: '/v1/auth/register',
  login: '/v1/auth/login',
  me: '/v1/auth/me',
  profile: '/v1/users/profile',
  meeting: (id: string) => `/v1/meetings/${encodeURIComponent(id)}`,
  meetingNext: '/v1/meetings/next',
  meetingProgress: (id: string) => `/v1/meetings/progress/${encodeURIComponent(id)}`,
  meetingCompleteStep: (id: string) => `/v1/meetings/progress/${encodeURIComponent(id)}/complete-step`,
  flashcards: '/v1/flashcards/',
  flashcardsDue: '/v1/flashcards/due',
  kanaGroup: (key: string) => `/v1/kana-groups/${encodeURIComponent(key)}`,
  kanji: (char: string) => `/v1/kanji/${encodeURIComponent(char)}`,
  word: (id: string) => `/v1/words/${encodeURIComponent(id)}`,
  story: (id: string) => `/v1/stories/${encodeURIComponent(id)}`,
  storySimpler: (id: string) => `/v1/stories/${encodeURIComponent(id)}/simpler`,
  questionSet: (id: string) => `/v1/question-sets/${encodeURIComponent(id)}`,
} as const;

/**
 * Fitur yang sudah tersedia di backend tim. false = aplikasi TIDAK memanggil endpoint itu
 * (tidak ada error 404 berulang). Ubah ke true saat tim backend sudah membuatnya.
 */
export const BACKEND_FEATURES = {
  /** POST /auth/logout — belum ada; keluar cukup menghapus token di HP */
  logout: false,
  /** GET /content + /content/version (semua materi sekaligus) — belum ada */
  contentBundle: false,
  /** POST /sync + GET /me/progress (cadangan progres HP) — belum ada; di opsi B progres dikirim per aksi */
  sync: false,
  /** GET /plans + POST /checkout (pembayaran) — belum ada */
  payments: false,
  /** POST /flashcards/{id}/review (kirim nilai Lupa/Sulit/Bisa/Mudah) — belum ada, WAJIB untuk opsi B */
  flashcardReview: false,
} as const;

// ---------- pembaca JSON toleran ----------
type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);

/** Ambil nilai pertama yang ada dari beberapa kemungkinan nama field. */
export function pick(o: unknown, keys: string[]): unknown {
  if (!isObj(o)) return undefined;
  for (const k of keys) if (o[k] !== undefined && o[k] !== null) return o[k];
  return undefined;
}

const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v : typeof v === 'number' ? String(v) : null);

/** Banyak backend membungkus hasil dalam { data: ... }. Buka bungkusnya jika ada. */
export function unwrap(body: unknown): unknown {
  if (isObj(body) && isObj(body.data) && Object.keys(body).every((k) => ['data', 'message', 'success', 'status', 'meta'].includes(k))) {
    return body.data;
  }
  return body;
}

/** Token dari respons login/register. null jika tidak ada. */
export function readToken(body: unknown): string | null {
  const b = unwrap(body);
  const direct = str(pick(b, ['access_token', 'token', 'accessToken', 'jwt']));
  if (direct) return direct;
  const nested = pick(b, ['tokens', 'auth']);
  return str(pick(nested, ['access_token', 'access', 'token']));
}

/** Data pengguna dari respons login/register/me. */
export function readUser(body: unknown, fallbackEmail = ''): UserDto {
  const b = unwrap(body);
  const u = isObj(pick(b, ['user'])) ? (pick(b, ['user']) as Obj) : b;
  const email = str(pick(u, ['email'])) ?? fallbackEmail;
  const name = str(pick(u, ['name', 'full_name', 'fullName', 'display_name', 'username'])) ?? (email.split('@')[0] || 'Pelajar');
  const id = str(pick(u, ['id', 'user_id', 'uuid', '_id'])) ?? email;
  return { id, name, email };
}

/** Status premium. Backend tim (GET /auth/me): "premium": { active, planCode, endAt }.
 *  Bentuk lama ("subscription", "is_premium") tetap didukung. */
function readSubscription(b: unknown): SubscriptionDto {
  const prem = pick(b, ['premium']);
  const sub = isObj(prem) ? prem : pick(b, ['subscription']);
  const activeRaw = pick(sub, ['active', 'is_active']) ?? (isObj(prem) ? undefined : prem) ?? pick(b, ['is_premium', 'isPremium']);
  return {
    active: activeRaw === true || activeRaw === 'true' || activeRaw === 1,
    plan_code: str(pick(sub, ['planCode', 'plan_code', 'plan'])) ?? null,
    expires_at: str(pick(sub, ['endAt', 'expires_at', 'expired_at'])) ?? str(pick(b, ['premium_until', 'premium_expires_at'])) ?? null,
  };
}

/** Profil di respons /auth/me (jika ada). Mendukung camelCase backend tim
 *  (exam "JFT-Basic", examDate, helpStage) dan snake_case lama. */
function readProfile(b: unknown): ProfileDto | null {
  const p = isObj(pick(b, ['profile'])) ? pick(b, ['profile']) : b;
  const examRaw = str(pick(p, ['exam', 'target_exam', 'target']));
  if (!examRaw) return null; // profil belum diisi di server
  const exam = /n4/i.test(examRaw) ? 'N4' : 'JFT';
  const minutes = Number(pick(p, ['daily_minutes', 'dailyMinutes']));
  const help = Number(pick(p, ['helpStage', 'help_mode', 'helpMode']));
  return {
    exam,
    exam_date: str(pick(p, ['examDate', 'exam_date'])),
    daily_minutes: minutes === 10 || minutes === 20 ? minutes : 15,
    help_mode: help === 1 || help === 2 || help === 3 ? help : 'auto',
    started_at: str(pick(p, ['onboardedAt', 'started_at', 'created_at'])) ?? new Date().toISOString(),
  };
}

/** Respons GET /auth/me → bentuk MeResponse yang dipakai AppStore. */
export function readMe(body: unknown): MeResponse {
  const b = unwrap(body);
  return { user: readUser(b), profile: readProfile(b), subscription: readSubscription(b) };
}

/** Profil (bentuk lama ProfileDto) → body PATCH /users/profile backend tim (camelCase).
 *  Profil lengkap dari HP dikirim oleh useSync lewat serverMappers.profileToBe. */
export function profileBody(p: ProfileDto): Obj {
  return {
    exam: p.exam === 'N4' ? 'JLPT-N4' : 'JFT-Basic',
    examDate: p.exam_date,
    helpStage: p.help_mode === 'auto' ? null : p.help_mode,
  };
}