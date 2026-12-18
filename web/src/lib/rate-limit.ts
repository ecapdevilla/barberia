import { fetchWithTimeout } from "./fetch-timeout";

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  backend: "upstash" | "memory";
  retryAfterSec?: number;
};

const memory = new Map<string, { count: number; reset: number }>();

/** Solo para pruebas unitarias. */
export function resetMemoryRateLimit() {
  memory.clear();
}

function upstashConfig() {
  // Acepta nombres propios y los que inyecta la integración de Upstash en Vercel Marketplace.
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ""), token } : null;
}

/**
 * Rate limit con almacén compartido opcional (Upstash Redis REST) y fallback en memoria.
 * En producción multi-instancia se recomienda configurar UPSTASH_REDIS_REST_URL y
 * UPSTASH_REDIS_REST_TOKEN; si no están definidas o el almacén falla, usa memoria local
 * (por instancia) para no dejar el portal sin protección básica.
 */
export async function checkRateLimit(
  key: string,
  opts: { limit: number; windowSec: number; now?: number }
): Promise<RateLimitResult> {
  const { limit, windowSec, now = Date.now() } = opts;
  const cfg = upstashConfig();
  if (cfg) {
    try {
      const res = await fetchWithTimeout(3000)(`${cfg.url}/pipeline`, {
        method: "POST",
        headers: { Authorization: `Bearer ${cfg.token}`, "Content-Type": "application/json" },
        body: JSON.stringify([
          // Crea la clave con TTL solo si no existe; el INCR siguiente cuenta el intento actual.
          ["SET", `rl:${key}`, 0, "EX", windowSec, "NX"],
          ["INCR", `rl:${key}`],
        ]),
      });
      if (!res.ok) throw new Error(`Upstash ${res.status}`);
      const data = (await res.json()) as Array<{ result?: number | string }>;
      const count = Number(data?.[1]?.result ?? 0);
      if (count > 0) {
        return { allowed: count <= limit, remaining: Math.max(0, limit - count), backend: "upstash" };
      }
    } catch {
      // Fallback a memoria local si el almacén compartido falla o no responde.
    }
  }

  const entry = memory.get(key);
  if (!entry || now > entry.reset) {
    memory.set(key, { count: 1, reset: now + windowSec * 1000 });
    return { allowed: true, remaining: limit - 1, backend: "memory" };
  }
  if (entry.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      backend: "memory",
      retryAfterSec: Math.max(1, Math.ceil((entry.reset - now) / 1000)),
    };
  }
  entry.count++;
  return { allowed: true, remaining: Math.max(0, limit - entry.count), backend: "memory" };
}
