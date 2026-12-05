const TOKEN_KEY = 'monogatari.auth_token';

function storage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null; // misalnya mode privat yang memblokir storage
  }
}

export async function getToken(): Promise<string | null> {
  return storage()?.getItem(TOKEN_KEY) ?? null;
}

export async function setToken(token: string): Promise<void> {
  storage()?.setItem(TOKEN_KEY, token);
}

export async function clearToken(): Promise<void> {
  storage()?.removeItem(TOKEN_KEY);
}