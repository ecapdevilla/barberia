import { test, expect, type Page, type Route } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

/**
 * E2E autenticado del panel: login (Supabase Auth simulado), carga de estado,
 * navegación a vistas dinámicas y venta de producto con RPC `crear_venta`.
 * No toca Supabase real: todas las llamadas a /auth/v1 y /rest/v1 se interceptan.
 */

const ORG_ID = "00000000-0000-4000-8000-0000000000aa";
const USER_ID = "00000000-0000-4000-8000-0000000000u1".replace("u", "a");
const TODAY = new Date().toISOString().slice(0, 10);

function fakeJwt(payload: Record<string, unknown>) {
  const enc = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
  return `${enc({ alg: "HS256", typ: "JWT" })}.${enc(payload)}.firma-demo`;
}

const session = {
  access_token: fakeJwt({ sub: USER_ID, role: "authenticated", exp: Math.floor(Date.now() / 1000) + 3600 }),
  token_type: "bearer",
  expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  refresh_token: "refresh-demo",
  user: {
    id: USER_ID,
    aud: "authenticated",
    role: "authenticated",
    email: "admin@demo.test",
    email_confirmed_at: "2026-01-01T00:00:00.000Z",
    phone: "",
    confirmed_at: "2026-01-01T00:00:00.000Z",
    last_sign_in_at: "2026-01-01T00:00:00.000Z",
    app_metadata: { provider: "email", providers: ["email"] },
    user_metadata: { nombre: "Admin Demo" },
    identities: [],
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
    is_anonymous: false,
  },
};

type MockState = {
  profile: Record<string, unknown>;
  org: Record<string, unknown>;
  barberos: Record<string, unknown>[];
  servicios: Record<string, unknown>[];
  productos: Record<string, unknown>[];
  clientes: Record<string, unknown>[];
  citas: Record<string, unknown>[];
  pagos: Record<string, unknown>[];
  ventas: Record<string, unknown>[];
  cierres_caja: Record<string, unknown>[];
  gastos: Record<string, unknown>[];
  membresias: Record<string, unknown>[];
};

function makeState(): MockState {
  return {
    profile: {
      id: USER_ID,
      nombre: "Admin Demo",
      rol: "admin",
      barbero_id: "b0000000-0000-4000-8000-000000000001",
      organizacion_id: ORG_ID,
      activo: true,
      master: true,
    },
    org: { id: ORG_ID, nombre: "Barbería Demo", slug: "demo", telefono: "3000000000", direccion: "Calle 1 # 2-3", activo: true },
    barberos: [{ id: "b0000000-0000-4000-8000-000000000001", nombre: "Ana Barbera", color: "#8b5cf6", telefono: "3001112233", activo: true, comision_pct: 50, organizacion_id: ORG_ID }],
    servicios: [{ id: "s0000000-0000-4000-8000-000000000001", nombre: "Corte clásico", precio: 20000, duracion: 30, activo: true, organizacion_id: ORG_ID }],
    productos: [{ id: "p0000000-0000-4000-8000-000000000001", nombre: "Cera capilar", precio: 15000, stock: 5, activo: true, categoria: "Cuidado", organizacion_id: ORG_ID }],
    clientes: [{ id: "c0000000-0000-4000-8000-000000000001", nombre: "Cliente Demo", telefono: "3001234567", notas: "", organizacion_id: ORG_ID }],
    citas: [{
      id: "k0000000-0000-4000-8000-000000000001",
      cliente_id: "c0000000-0000-4000-8000-000000000001",
      barbero_id: "b0000000-0000-4000-8000-000000000001",
      servicio_id: "s0000000-0000-4000-8000-000000000001",
      fecha: TODAY,
      hora: "10:00",
      hora_fin: "10:30",
      estado: "atendida",
      origen: "manual",
      organizacion_id: ORG_ID,
    }],
    pagos: [],
    ventas: [],
    cierres_caja: [],
    gastos: [],
    membresias: [{ user_id: USER_ID, organizacion_id: ORG_ID, rol: "admin", organizaciones: [{ id: ORG_ID, nombre: "Barbería Demo", slug: "demo" }] }],
  };
}

function corsHeaders() {
  return {
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET,POST,PATCH,DELETE,OPTIONS",
    "access-control-allow-headers": "*",
    "access-control-max-age": "600",
  };
}

async function mockSupabase(page: Page) {
  const state = makeState();
  const calls: { method: string; path: string; body: unknown }[] = [];

  const fulfill = (route: Route, body: unknown, status = 200) =>
    route.fulfill({
      status,
      headers: { ...corsHeaders(), "content-type": "application/json" },
      body: status === 204 ? "" : JSON.stringify(body),
    });

  const single = (route: Route) => (route.request().headers()["accept"] || "").includes("vnd.pgrst.object+json");

  await page.route("**/auth/v1/**", async (route) => {
    const req = route.request();
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: corsHeaders() });
    const url = new URL(req.url());
    if (url.pathname.endsWith("/token")) return fulfill(route, session);
    if (url.pathname.endsWith("/logout")) return route.fulfill({ status: 204, headers: corsHeaders() });
    if (url.pathname.endsWith("/user")) return fulfill(route, session.user);
    return fulfill(route, {});
  });

  await page.route("**/rest/v1/**", async (route) => {
    const req = route.request();
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: corsHeaders() });
    const url = new URL(req.url());
    const rest = url.pathname.split("/rest/v1/")[1] || "";
    const table = rest.startsWith("rpc/") ? rest : rest.split("/")[0];
    const method = req.method();
    let body: unknown = null;
    if (method !== "GET" && method !== "HEAD") {
      try { body = req.postDataJSON(); } catch { body = null; }
    }
    calls.push({ method, path: table, body });

    if (table === "rpc/crear_venta") {
      const payload = (body || {}) as { p_items?: { producto_id: string; cantidad: number }[]; p_metodo?: string };
      for (const item of payload.p_items || []) {
        const prod = state.productos.find((p) => p.id === item.producto_id);
        if (prod) prod.stock = Math.max(0, Number(prod.stock) - item.cantidad);
      }
      const total = (payload.p_items || []).reduce((acc, item) => {
        const prod = state.productos.find((p) => p.id === item.producto_id);
        return acc + Number(prod?.precio || 0) * item.cantidad;
      }, 0);
      const ventaId = "v0000000-0000-4000-8000-000000000099";
      state.ventas.push({
        id: ventaId,
        fecha: new Date().toISOString(),
        total,
        metodo: payload.p_metodo || "efectivo",
        cliente_id: null,
        barbero_id: null,
        cita_id: null,
        organizacion_id: ORG_ID,
        venta_items: (payload.p_items || []).map((item) => ({
          producto_id: item.producto_id,
          cantidad: item.cantidad,
          precio_unitario: Number(state.productos.find((p) => p.id === item.producto_id)?.precio || 0),
        })),
      });
      return fulfill(route, ventaId);
    }

    if (method === "POST" || method === "PATCH" || method === "DELETE") return fulfill(route, null, 201);

    const rows: Record<string, unknown>[] =
      table === "profiles" ? [state.profile] :
      table === "organizaciones" ? [state.org] :
      (state as unknown as Record<string, Record<string, unknown>[]>)[table] || [];

    // Filtro básico por id/user_id para maybeSingle de perfil/organización/membresías
    const idEq = url.searchParams.get("id")?.replace(/^eq\./, "");
    const userEq = url.searchParams.get("user_id")?.replace(/^eq\./, "");
    let filtered = rows;
    if (idEq) filtered = filtered.filter((r) => r.id === idEq);
    if (userEq) filtered = filtered.filter((r) => r.user_id === userEq);

    if (single(route) || table === "profiles" || table === "organizaciones") {
      return fulfill(route, filtered[0] ?? null);
    }
    return fulfill(route, filtered);
  });

  return { state, calls };
}

test.describe("Panel autenticado (Supabase simulado)", () => {
  test("login, dashboard, vista dinámica y venta de producto", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    const { calls } = await mockSupabase(page);

    await page.goto("/");
    await page.getByLabel("Correo").fill("admin@demo.test");
    await page.getByLabel("Contraseña").fill("demo-password-123");
    await page.getByRole("button", { name: /^entrar$/i }).click();

    await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
    await expect(page.getByText("Barbería Demo").first()).toBeVisible();
    await expect(page.getByText("Citas hoy", { exact: true })).toBeVisible();
    await expect(page.locator(".stat-card", { hasText: "Citas hoy" })).toContainText("1");
    await expect(page.getByRole("heading", { name: "Próxima cita" })).toBeVisible();
    await expect(page.getByText("Ana Barbera").first()).toBeVisible();

    // Esperar a que termine la animación fadeIn de la vista antes de medir contraste
    await page.waitForTimeout(450);
    const axeDash = await new AxeBuilder({ page }).analyze();
    expect(axeDash.violations).toEqual([]);

    // Navegación a vista cargada con next/dynamic (Reportes)
    await page.getByRole("button", { name: "Reportes" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Reportes" })).toBeVisible();
    await expect(page.getByText("Ingresos del periodo")).toBeVisible();
    await page.waitForTimeout(450);
    const axeReportes = await new AxeBuilder({ page }).analyze();
    expect(axeReportes.violations).toEqual([]);

    // Venta de producto por RPC crear_venta
    await page.getByRole("button", { name: "Ventas" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Ventas" })).toBeVisible();
    await page.getByRole("button", { name: /Nueva venta/i }).click();

    const modal = page.locator(".modal");
    await expect(modal.getByText("Nueva venta de producto")).toBeVisible();
    await modal.getByRole("button", { name: "Agregar" }).click();
    await expect(modal.getByText("Cera capilar").first()).toBeVisible();
    await modal.locator("select").nth(2).selectOption("nequi");
    await expect(modal.getByText("$15.000").first()).toBeVisible();
    await page.waitForTimeout(350);
    const axeModal = await new AxeBuilder({ page }).analyze();
    expect(axeModal.violations).toEqual([]);
    await modal.getByRole("button", { name: /Cobrar/i }).click();

    await expect(modal).toBeHidden();
    await expect(page.getByText(/Venta registrada/)).toBeVisible();
    await expect(page.getByRole("cell", { name: /Cera capilar ×1/ })).toBeVisible();
    await expect(page.getByRole("cell", { name: "nequi" })).toBeVisible();

    const rpcCall = calls.find((c) => c.path === "rpc/crear_venta");
    expect(rpcCall?.method).toBe("POST");
    expect(rpcCall?.body).toMatchObject({
      p_items: [{ producto_id: "p0000000-0000-4000-8000-000000000001", cantidad: 1 }],
      p_metodo: "nequi",
      p_cliente_id: null,
      p_barbero_id: null,
      p_cita_id: null,
    });
    expect(errors).toEqual([]);
  });

  test("recorrido de todas las vistas del panel sin violaciones axe", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await mockSupabase(page);

    await page.goto("/");
    await page.getByLabel("Correo").fill("admin@demo.test");
    await page.getByLabel("Contraseña").fill("demo-password-123");
    await page.getByRole("button", { name: /^entrar$/i }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();

    const vistas: [string, string][] = [
      ["Agenda", "Agenda"],
      ["Clientes", "Clientes"],
      ["Ventas", "Ventas"],
      ["Caja", "Caja"],
      ["Gastos", "Gastos"],
      ["Barberos", "Barberos"],
      ["Liquidación", "Liquidación"],
      ["Servicios", "Servicios"],
      ["Productos", "Productos"],
      ["Reportes", "Reportes"],
      ["Análisis", "Análisis"],
      ["Configuración", "Configuración"],
    ];

    for (const [nav, titulo] of vistas) {
      await page.getByRole("button", { name: nav, exact: true }).click();
      await expect(page.getByRole("heading", { level: 1, name: titulo, exact: true })).toBeVisible();
      // Esperar carga de vistas dinámicas y fin de la animación fadeIn (0.3 s) antes de medir contraste
      await page.waitForTimeout(750);
      const res = await new AxeBuilder({ page }).analyze();
      const resumen = res.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        nodes: v.nodes.slice(0, 4).map((n) => `${n.target.join(" ")} :: ${n.failureSummary?.replace(/\n/g, " ")}`),
      }));
      expect(resumen, `Vista ${titulo}: ${JSON.stringify(resumen)}`).toEqual([]);
    }
    expect(errors).toEqual([]);
  });

  test("todos los modales del panel sin violaciones axe", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await mockSupabase(page);

    await page.goto("/");
    await page.getByLabel("Correo").fill("admin@demo.test");
    await page.getByLabel("Contraseña").fill("demo-password-123");
    await page.getByRole("button", { name: /^entrar$/i }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();

    const modal = page.locator(".modal");
    const revisarModal = async (titulo: string) => {
      await expect(page.locator("#modal-title")).toHaveText(titulo);
      await page.waitForTimeout(350);
      const res = await new AxeBuilder({ page }).analyze();
      const resumen = res.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.slice(0, 3).map((n) => n.target.join(" ")) }));
      expect(resumen, `Modal ${titulo}: ${JSON.stringify(resumen)}`).toEqual([]);
    };
    const cerrarModal = async () => {
      await modal.locator(".modal-close").click();
      await expect(modal).toHaveCount(0);
    };
    const irA = async (nav: string, titulo = nav) => {
      await page.getByRole("button", { name: nav, exact: true }).click();
      await expect(page.getByRole("heading", { level: 1, name: titulo, exact: true })).toBeVisible();
    };

    // Dashboard: nueva cita y atención directa
    await page.getByRole("button", { name: /Nueva cita/i }).click();
    await revisarModal("Nueva cita");
    await cerrarModal();
    await page.getByRole("button", { name: /Atención directa/i }).click();
    await revisarModal("Atención directa (sin cita)");
    await cerrarModal();

    // Agenda: detalle de cita
    await irA("Agenda");
    await page.locator(".appointment-block").first().click();
    await revisarModal("Cliente Demo");
    await cerrarModal();

    // CRUD: cliente, servicio, producto, barbero, gasto
    await irA("Clientes");
    await page.getByRole("button", { name: /Nuevo cliente/i }).click();
    await revisarModal("Nuevo cliente");
    await cerrarModal();

    await irA("Servicios");
    await page.getByRole("button", { name: /Nuevo servicio/i }).click();
    await revisarModal("Nuevo servicio");
    await cerrarModal();

    await irA("Productos");
    await page.getByRole("button", { name: /Nuevo producto/i }).click();
    await revisarModal("Nuevo producto");
    await cerrarModal();

    await irA("Barberos");
    await page.getByRole("button", { name: /Nuevo barbero/i }).click();
    await revisarModal("Nuevo barbero");
    await cerrarModal();

    await irA("Gastos");
    await page.getByRole("button", { name: /Nuevo gasto/i }).click();
    await revisarModal("Nuevo gasto / compra");
    await cerrarModal();

    // Caja: registrar pago (cita atendida sin pago)
    await irA("Caja");
    await page.locator(".view").getByRole("button", { name: /Cobrar/i }).click();
    await revisarModal("Registrar pago");
    await cerrarModal();

    // Venta + cierre de caja
    await irA("Ventas");
    await page.getByRole("button", { name: /Nueva venta/i }).click();
    await revisarModal("Nueva venta de producto");
    await modal.getByRole("button", { name: "Agregar" }).click();
    await modal.getByRole("button", { name: /Cobrar/i }).click();
    await expect(modal).toHaveCount(0);
    await irA("Caja");
    await page.getByRole("button", { name: /Cerrar caja/i }).click();
    await revisarModal("Cerrar caja");
    await cerrarModal();

    // Configuración: editar barbería y crear usuario (master)
    await irA("Configuración");
    await page.getByRole("button", { name: /Editar datos/i }).click();
    await revisarModal("Editar barbería");
    await cerrarModal();
    await page.getByRole("button", { name: /Nuevo usuario/i }).click();
    await revisarModal("Crear usuario");
    await cerrarModal();

    expect(errors).toEqual([]);
  });

  test("los modales atrapan el foco, cierran con Escape y restauran el foco", async ({ page }) => {
    await mockSupabase(page);
    await page.goto("/");
    await page.getByLabel("Correo").fill("admin@demo.test");
    await page.getByLabel("Contraseña").fill("demo-password-123");
    await page.getByRole("button", { name: /^entrar$/i }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();

    const trigger = page.getByRole("button", { name: /Nueva cita/i });
    await trigger.click();
    const modal = page.locator(".modal");
    await expect(modal).toBeVisible();
    await expect(page.locator("#modal-title")).toHaveText("Nueva cita");
    const focusInside = () => page.evaluate(() => Boolean(document.querySelector(".modal")?.contains(document.activeElement)));
    expect(await focusInside()).toBe(true);

    for (let i = 0; i < 12; i++) {
      await page.keyboard.press("Tab");
      expect(await focusInside(), `foco escapó del modal tras Tab #${i + 1}`).toBe(true);
    }
    await page.keyboard.press("Escape");
    await expect(modal).toHaveCount(0);
    const focusedText = await page.evaluate(() => (document.activeElement as HTMLElement | null)?.textContent ?? "");
    expect(focusedText).toMatch(/Nueva cita/i);
  });
});
