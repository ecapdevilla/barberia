// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@supabase/supabase-js", () => ({
  createClient: vi.fn(() => {
    throw new Error("Supabase no debe invocarse en validaciones de entrada");
  }),
}));

async function loadPost() {
  vi.resetModules();
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "dummy-service-key";
  const mod = await import("@/app/api/reservar/route");
  return mod.POST;
}

function req(body: unknown, raw = false) {
  return new NextRequest("http://localhost/api/reservar", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": `10.0.0.${Math.floor(Math.random() * 250)}` },
    body: raw ? String(body) : JSON.stringify(body),
  });
}

const valid = {
  slug: "demo",
  barbero_id: "11111111-1111-4111-8111-111111111111",
  servicio_id: "22222222-2222-4222-8222-222222222222",
  fecha: "2099-01-15",
  hora: "10:00",
  nombre: "Cliente Prueba",
  telefono: "3001234567",
};

describe("POST /api/reservar (validación de entrada)", () => {
  let POST: Awaited<ReturnType<typeof loadPost>>;
  beforeEach(async () => {
    POST = await loadPost();
  });

  it("rechaza JSON inválido con 400", async () => {
    const res = await POST(req("{no-json", true));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/inválido/i);
  });

  it("rechaza campos obligatorios faltantes con 400", async () => {
    const res = await POST(req({ slug: "demo" }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/faltan datos/i);
  });

  it("rechaza identificadores que no son UUID con 400", async () => {
    const res = await POST(req({ ...valid, barbero_id: "no-uuid" }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/inválido/i);
  });

  it("rechaza teléfono con formato inválido con 400", async () => {
    const res = await POST(req({ ...valid, telefono: "abc" }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/teléfono/i);
  });

  it("rechaza fechas del pasado con 400", async () => {
    const res = await POST(req({ ...valid, fecha: "2020-01-01" }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/pasado/i);
  });

  it("rechaza una hora ya pasada del día actual (hora Colombia)", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-19T14:52:00.000Z")); // 09:52 en Bogotá
    try {
      const res = await POST(req({ ...valid, fecha: "2026-12-19", hora: "09:00" }));
      expect(res.status).toBe(400);
      expect((await res.json()).error).toMatch(/ya pasó/i);
    } finally {
      vi.useRealTimers();
    }
  });

  it("rechaza fechas imposibles con 400", async () => {
    const res = await POST(req({ ...valid, fecha: "2026-02-31" }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/fecha inválida/i);
  });
});
