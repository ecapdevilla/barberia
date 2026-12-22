// @vitest-environment node
import { describe, it, expect, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@supabase/supabase-js", () => ({
  createClient: vi.fn(() => {
    throw new Error("Supabase no debe invocarse en validaciones de entrada");
  }),
}));

const TOKEN = "bridge-test-token";

type Handler = (req: NextRequest) => Promise<Response>;

async function load(path: string): Promise<{ GET?: Handler; POST?: Handler }> {
  vi.resetModules();
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "dummy-service-key";
  process.env.BARBERIA_WHATSAPP_TOKEN = TOKEN;
  if (path === "catalogo") return (await import("@/app/api/whatsapp/catalogo/route")) as { GET: Handler };
  if (path === "disponibilidad") return (await import("@/app/api/whatsapp/disponibilidad/route")) as { GET: Handler };
  if (path === "citas") return (await import("@/app/api/whatsapp/citas/route")) as { GET: Handler; POST: Handler };
  if (path === "citas/reagendar") return (await import("@/app/api/whatsapp/citas/reagendar/route")) as { POST: Handler };
  if (path === "citas/cancelar") return (await import("@/app/api/whatsapp/citas/cancelar/route")) as { POST: Handler };
  throw new Error(`Ruta de prueba desconocida: ${path}`);
}

function req(url: string, init?: { method?: string; body?: unknown; token?: string | null; raw?: boolean }) {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (init?.token !== null) headers.Authorization = `Bearer ${init?.token ?? TOKEN}`;
  return new NextRequest(`http://localhost${url}`, {
    method: init?.method ?? "GET",
    headers,
    body: init?.body !== undefined ? (init.raw ? String(init.body) : JSON.stringify(init.body)) : undefined,
  });
}

describe("API WhatsApp de Barbería (auth y validación)", () => {
  it("rechaza peticiones sin token o con token incorrecto", async () => {
    const catalogo = await load("catalogo");
    expect((await catalogo.GET!(req("/api/whatsapp/catalogo?slug=demo", { token: null }))).status).toBe(401);
    expect((await catalogo.GET!(req("/api/whatsapp/catalogo?slug=demo", { token: "otro" }))).status).toBe(401);

    const citas = await load("citas");
    expect((await citas.GET!(req("/api/whatsapp/citas?slug=demo&telefono=3001234567", { token: null }))).status).toBe(401);
  });

  it("valida parámetros de catálogo y disponibilidad", async () => {
    const catalogo = await load("catalogo");
    const sinSlug = await catalogo.GET!(req("/api/whatsapp/catalogo"));
    expect(sinSlug.status).toBe(400);
    expect((await sinSlug.json()).ok).toBe(false);

    const disp = await load("disponibilidad");
    expect((await disp.GET!(req("/api/whatsapp/disponibilidad"))).status).toBe(400);
    expect(
      (await disp.GET!(req("/api/whatsapp/disponibilidad?slug=demo&servicio_id=no-uuid&fecha=2099-01-15"))).status
    ).toBe(400);
    expect(
      (await disp.GET!(req("/api/whatsapp/disponibilidad?slug=demo&servicio_id=22222222-2222-4222-8222-222222222222&fecha=2020-01-01"))).status
    ).toBe(400);
  });

  it("valida creación de cita", async () => {
    const mod = await load("citas");
    const post = (body: unknown, raw = false) => mod.POST!(req("/api/whatsapp/citas", { method: "POST", body, raw }));

    expect((await post("{no-json", true)).status).toBe(400);
    expect((await post({ slug: "demo" })).status).toBe(400);
    expect(
      (await post({
        slug: "demo",
        telefono: "abc",
        nombre: "Cliente Prueba",
        servicio_id: "22222222-2222-4222-8222-222222222222",
        fecha: "2099-01-15",
        hora: "10:00",
      })).status
    ).toBe(400);
    expect(
      (await post({
        slug: "demo",
        telefono: "3001234567",
        nombre: "Cliente Prueba",
        servicio_id: "22222222-2222-4222-8222-222222222222",
        fecha: "2099-02-31",
        hora: "10:00",
      })).status
    ).toBe(400);
    expect(
      (await post({
        slug: "demo",
        telefono: "3001234567",
        nombre: "Cliente Prueba",
        servicio_id: "22222222-2222-4222-8222-222222222222",
        fecha: "2099-01-15",
        hora: "25:99",
      })).status
    ).toBe(400);
  });

  it("valida reagendar y cancelar", async () => {
    const reagendar = await load("citas/reagendar");
    const r1 = await reagendar.POST!(
      req("/api/whatsapp/citas/reagendar", { method: "POST", body: { slug: "demo", telefono: "3001234567" } })
    );
    expect(r1.status).toBe(400);

    const cancelar = await load("citas/cancelar");
    const r2 = await cancelar.POST!(
      req("/api/whatsapp/citas/cancelar", { method: "POST", body: { slug: "demo", telefono: "3001234567", cita_id: "x" } })
    );
    expect(r2.status).toBe(400);
    const r3 = await cancelar.POST!(req("/api/whatsapp/citas/cancelar", { method: "POST", body: "{no", raw: true }));
    expect(r3.status).toBe(400);
  });
});
