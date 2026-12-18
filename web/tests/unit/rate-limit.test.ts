// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { checkRateLimit, resetMemoryRateLimit } from "@/lib/rate-limit";
import { fetchWithTimeout, supabaseFetch } from "@/lib/fetch-timeout";

describe("checkRateLimit (fallback en memoria)", () => {
  beforeEach(() => {
    resetMemoryRateLimit();
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
    delete process.env.KV_REST_API_URL;
    delete process.env.KV_REST_API_TOKEN;
  });

  it("permite hasta el límite y luego bloquea con retryAfterSec", async () => {
    const opts = { limit: 2, windowSec: 60, now: 1_000_000 };
    expect((await checkRateLimit("ip-1", opts)).allowed).toBe(true);
    expect((await checkRateLimit("ip-1", opts)).allowed).toBe(true);
    const blocked = await checkRateLimit("ip-1", opts);
    expect(blocked.allowed).toBe(false);
    expect(blocked.backend).toBe("memory");
    expect(blocked.retryAfterSec).toBeGreaterThan(0);
  });

  it("separa claves distintas y reinicia al expirar la ventana", async () => {
    expect((await checkRateLimit("a", { limit: 1, windowSec: 60, now: 1000 })).allowed).toBe(true);
    expect((await checkRateLimit("a", { limit: 1, windowSec: 60, now: 1000 })).allowed).toBe(false);
    expect((await checkRateLimit("b", { limit: 1, windowSec: 60, now: 1000 })).allowed).toBe(true);
    expect((await checkRateLimit("a", { limit: 1, windowSec: 60, now: 1000 + 61_000 })).allowed).toBe(true);
  });

  it("usa Upstash cuando está configurado y hace fallback si falla", async () => {
    process.env.UPSTASH_REDIS_REST_URL = "https://redis.example.com";
    process.env.UPSTASH_REDIS_REST_TOKEN = "token-demo";
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify([{ result: "OK" }, { result: 3 }]), { status: 200 })
    );
    const ok = await checkRateLimit("ip-up", { limit: 5, windowSec: 60 });
    expect(ok.backend).toBe("upstash");
    expect(ok.allowed).toBe(true);
    expect(ok.remaining).toBe(2);
    const sent = JSON.parse(String((fetchSpy.mock.calls[0][1] as RequestInit).body));
    expect(sent[0]).toEqual(["SET", "rl:ip-up", 0, "EX", 60, "NX"]);
    expect(sent[1]).toEqual(["INCR", "rl:ip-up"]);

    fetchSpy.mockRejectedValueOnce(new Error("down"));
    const fb = await checkRateLimit("ip-fb", { limit: 5, windowSec: 60 });
    expect(fb.backend).toBe("memory");
    expect(fb.allowed).toBe(true);
    fetchSpy.mockRestore();
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
  });

  it("acepta las variables KV_REST_API_* de la integración Upstash de Vercel", async () => {
    process.env.KV_REST_API_URL = "https://kv.example.com";
    process.env.KV_REST_API_TOKEN = "token-vercel";
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify([{ result: "OK" }, { result: 2 }]), { status: 200 })
    );
    const ok = await checkRateLimit("ip-kv", { limit: 5, windowSec: 60 });
    expect(ok.backend).toBe("upstash");
    expect(ok.allowed).toBe(true);
    expect(ok.remaining).toBe(3);
    expect(fetchSpy.mock.calls[0][0]).toBe("https://kv.example.com/pipeline");
    expect((fetchSpy.mock.calls[0][1] as RequestInit).headers).toMatchObject({ Authorization: "Bearer token-vercel" });
    fetchSpy.mockRestore();
    delete process.env.KV_REST_API_URL;
    delete process.env.KV_REST_API_TOKEN;
  });
});

describe("fetchWithTimeout y supabaseFetch", () => {
  afterEach(() => vi.restoreAllMocks());

  it("aborta la petición al superar el timeout", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation((_input, init) => new Promise((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
    }));
    await expect(fetchWithTimeout(10)("https://example.com")).rejects.toThrow(/abort/i);
  });

  it("reintenta GET ante error de red y devuelve la respuesta del segundo intento", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch")
      .mockRejectedValueOnce(new TypeError("network down"))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    const res = await supabaseFetch({ retries: 1, timeoutMs: 100 })("https://example.com/rest/v1/x", { method: "GET" });
    expect(res.status).toBe(200);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it("reintenta GET ante 503 y respeta el máximo de intentos", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response("upstream", { status: 503 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    const res = await supabaseFetch({ retries: 1, timeoutMs: 100 })("https://example.com/rest/v1/x", { method: "GET" });
    expect(res.status).toBe(200);
    expect(fetchSpy).toHaveBeenCalledTimes(2);

    fetchSpy.mockClear();
    fetchSpy.mockResolvedValueOnce(new Response("upstream", { status: 503 }))
      .mockResolvedValueOnce(new Response("upstream", { status: 503 }));
    const failed = await supabaseFetch({ retries: 1, timeoutMs: 100 })("https://example.com/rest/v1/x", { method: "GET" });
    expect(failed.status).toBe(503);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it("nunca reintenta mutaciones (POST) para evitar efectos duplicados", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new TypeError("network down"));
    await expect(
      supabaseFetch({ retries: 2, timeoutMs: 100 })("https://example.com/rest/v1/citas", { method: "POST", body: "{}" })
    ).rejects.toThrow(/network down/);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });
});
