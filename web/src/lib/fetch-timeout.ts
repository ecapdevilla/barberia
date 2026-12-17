export const SUPABASE_TIMEOUT_MS = Number(process.env.SUPABASE_TIMEOUT_MS ?? 8000);
export const SUPABASE_RETRIES = Number(process.env.SUPABASE_RETRIES ?? 1);

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Envuelve fetch con un timeout explícito (AbortController) para llamadas a Supabase.
 * Evita peticiones colgadas en API routes cuando el proveedor tarda o no responde.
 */
export function fetchWithTimeout(timeoutMs: number = SUPABASE_TIMEOUT_MS): typeof fetch {
  return (input, init) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const external = init?.signal;
    const onAbort = () => controller.abort();
    if (external) {
      if (external.aborted) controller.abort();
      else external.addEventListener("abort", onAbort, { once: true });
    }
    return fetch(input, { ...init, signal: controller.signal }).finally(() => {
      clearTimeout(timer);
      external?.removeEventListener("abort", onAbort);
    });
  };
}

/**
 * Fetch para Supabase con timeout y reintento acotado.
 * Solo reintenta métodos idempotentes (GET/HEAD) y respuestas 429/5xx; las mutaciones
 * (POST/PATCH/DELETE) nunca se reintentan para evitar citas, pagos o ventas duplicadas.
 */
export function supabaseFetch(opts?: { timeoutMs?: number; retries?: number }): typeof fetch {
  const timeoutMs = opts?.timeoutMs ?? SUPABASE_TIMEOUT_MS;
  const retries = Math.max(0, opts?.retries ?? SUPABASE_RETRIES);
  const base = fetchWithTimeout(timeoutMs);
  return async (input, init) => {
    const method = (init?.method ?? "GET").toUpperCase();
    const attempts = method === "GET" || method === "HEAD" ? retries + 1 : 1;
    let lastError: unknown;
    for (let attempt = 0; attempt < attempts; attempt++) {
      try {
        if (init?.signal?.aborted) throw new DOMException("Aborted", "AbortError");
        const res = await base(input, init);
        const retriable = res.status === 429 || res.status >= 500;
        if (retriable && attempt < attempts - 1) {
          await sleep(150 * (attempt + 1));
          continue;
        }
        return res;
      } catch (error) {
        lastError = error;
        if (attempt >= attempts - 1) throw error;
        await sleep(150 * (attempt + 1));
      }
    }
    throw lastError;
  };
}
