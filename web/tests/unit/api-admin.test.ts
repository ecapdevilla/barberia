// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@supabase/supabase-js", () => ({ createClient: vi.fn() }));

async function loadPOST(env: Record<string, string | undefined>) {
  vi.resetModules();
  for (const [k, v] of Object.entries(env)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  const mod = await import("@/app/api/admin/create-user/route");
  return mod.POST;
}

describe("POST /api/admin/create-user (control de acceso)", () => {
  beforeEach(() => vi.resetModules());

  it("responde 500 si falta configuración del servidor", async () => {
    const POST = await loadPOST({ NEXT_PUBLIC_SUPABASE_URL: undefined, NEXT_PUBLIC_SUPABASE_ANON_KEY: undefined, SUPABASE_SERVICE_ROLE_KEY: undefined });
    const res = await POST(new NextRequest("http://localhost/api/admin/create-user", { method: "POST" }));
    expect(res.status).toBe(500);
  });

  it("responde 401 sin token Bearer", async () => {
    const POST = await loadPOST({
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
      SUPABASE_SERVICE_ROLE_KEY: "service-key",
    });
    const res = await POST(new NextRequest("http://localhost/api/admin/create-user", { method: "POST" }));
    expect(res.status).toBe(401);
    expect((await res.json()).error).toMatch(/no autenticado/i);
  });
});
