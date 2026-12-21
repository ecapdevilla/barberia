import type { AppState, Profile } from "./types";

const CACHE_KEY = "barberia_app_cache_v1";
const MAX_CACHE_LENGTH = 1_500_000;

export type AppCache = {
  userId: string;
  orgId: string | null;
  profile: Profile;
  state: AppState;
  savedAt: number;
};

function storageAvailable() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function readAppCache(): AppCache | null {
  if (!storageAvailable()) return null;
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as AppCache;
    if (!data || typeof data !== "object" || !data.profile || !data.state || !data.userId) return null;
    if (!Array.isArray(data.state.clientes) || !Array.isArray(data.state.citas)) return null;
    return data;
  } catch {
    return null;
  }
}

export function writeAppCache(profile: Profile, state: AppState) {
  if (!storageAvailable() || !profile?.id) return;
  try {
    const data: AppCache = {
      userId: profile.id,
      orgId: profile.organizacion_id,
      profile,
      state,
      savedAt: Date.now(),
    };
    const raw = JSON.stringify(data);
    // Si el estado crece demasiado, no llenamos el almacenamiento del navegador.
    if (raw.length > MAX_CACHE_LENGTH) return;
    window.localStorage.setItem(CACHE_KEY, raw);
  } catch {
    // Sin espacio o almacenamiento bloqueado: la app sigue funcionando normal.
  }
}

export function clearAppCache() {
  if (!storageAvailable()) return;
  try {
    window.localStorage.removeItem(CACHE_KEY);
  } catch {
    // nada
  }
}

/**
 * Pista síncrona de sesión de Supabase Auth (solo para mostrar la caché al instante).
 * La validación real siempre la hace supabase.auth.getSession().
 */
export function readSessionHint(): { id: string; email?: string } | null {
  if (!storageAvailable()) return null;
  try {
    const keys = Object.keys(window.localStorage).filter((key) => /^sb-.*-auth-token(\.\d+)?$/.test(key));
    if (!keys.length) return null;
    let raw = "";
    const mainKey = keys.find((key) => key.endsWith("-auth-token"));
    if (mainKey) {
      raw = window.localStorage.getItem(mainKey) || "";
    } else {
      raw = keys
        .filter((key) => /-auth-token\.\d+$/.test(key))
        .sort((a, b) => Number(a.split(".").pop()) - Number(b.split(".").pop()))
        .map((key) => window.localStorage.getItem(key) || "")
        .join("");
    }
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      user?: { id?: string; email?: string };
      expires_at?: number;
      refresh_token?: string;
    };
    const user = parsed?.user;
    if (!user?.id) return null;
    if (parsed.expires_at && parsed.expires_at * 1000 < Date.now() && !parsed.refresh_token) return null;
    return { id: user.id, email: user.email };
  } catch {
    return null;
  }
}
