import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function expectNoAxeViolations(page: import("@playwright/test").Page) {
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
}

test.describe("Páginas públicas de Barbería El Corte", () => {
  test("login accesible con formulario etiquetado", async ({ page }) => {
    const response = await page.goto("/");
    const csp = response?.headers()["content-security-policy"] || "";
    expect(csp).toMatch(/script-src 'self' 'nonce-[^']+' 'strict-dynamic'/);
    expect(csp).not.toMatch(/script-src[^;]*'unsafe-inline'/);
    expect(csp).toMatch(/style-src 'self'(;|$)/);
    expect(csp).not.toContain("style-src-attr");
    expect(csp).not.toMatch(/style-src[^;]*'unsafe-inline'/);
    expect(csp).toContain("frame-ancestors 'self'");
    expect(response?.headers()["x-content-type-options"]).toBe("nosniff");
    expect(response?.headers()["x-frame-options"]).toBe("SAMEORIGIN");
    expect(response?.headers()["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(response?.headers()["cross-origin-opener-policy"]).toBe("same-origin");
    expect(response?.headers()["cross-origin-resource-policy"]).toBe("same-origin");
    expect(response?.headers()["x-permitted-cross-domain-policies"]).toBe("none");
    await expect(page.getByRole("heading", { level: 1, name: /Barbería El Corte/i })).toBeVisible();
    await expect(page.getByLabel("Correo")).toBeVisible();
    await expect(page.getByLabel("Contraseña")).toBeVisible();
    await expect(page.getByRole("link", { name: /política de privacidad/i })).toHaveAttribute("href", "/privacidad");
    await expectNoAxeViolations(page);
  });

  test("login valida campos vacíos", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /^entrar$/i }).click();
    await expect(page.locator(".auth-error")).toContainText("Ingresa tu correo y contraseña.");
  });

  test("política de privacidad pública y accesible", async ({ page }) => {
    await page.goto("/privacidad");
    await expect(page.getByRole("heading", { level: 1, name: "Política de privacidad" })).toBeVisible();
    await expect(page.getByRole("link", { name: /volver al inicio/i })).toBeVisible();
    await expectNoAxeViolations(page);
  });

  test("la CSP de la app bloquea scripts y manejadores inline no autorizados", async ({ page }) => {
    const response = await page.goto("/");
    const csp = response?.headers()["content-security-policy"] || "";
    expect(csp).toContain("script-src 'self' 'nonce-");
    const body = `<!doctype html><html lang="es"><body>
      <h1>Prueba CSP</h1>
      <script>window.__xss = 1;</script>
      <img src="/imagen-que-no-existe.png" onerror="window.__xss = 2" alt="">
      <p id="inline-style" style="color: rgb(1, 2, 3)">texto</p>
    </body></html>`;
    await page.route("**/csp-test.html", (route) =>
      route.fulfill({ status: 200, contentType: "text/html; charset=utf-8", headers: { "Content-Security-Policy": csp }, body })
    );
    await page.goto("/csp-test.html");
    await page.waitForTimeout(400);
    const result = await page.evaluate(() => ({
      xss: (window as unknown as { __xss?: number }).__xss,
      inlineStyleColor: getComputedStyle(document.getElementById("inline-style") as HTMLElement).color,
    }));
    expect(result.xss).toBeUndefined();
    expect(result.inlineStyleColor).not.toBe("rgb(1, 2, 3)");
  });

  test("PWA: manifest, íconos y service worker disponibles", async ({ page, request }) => {
    await page.goto("/");
    const href = await page.locator('link[rel="manifest"]').getAttribute("href");
    expect(href).toBeTruthy();
    const manifestRes = await request.get(href!);
    expect(manifestRes.status()).toBe(200);
    const manifest = await manifestRes.json();
    expect(manifest.name).toMatch(/Barbería El Corte/);
    expect(manifest.display).toBe("standalone");
    expect(manifest.start_url).toBe("/");
    for (const src of ["/icons/icon-192.png", "/icons/icon-512.png", "/icons/icon-maskable-512.png", "/icons/apple-touch-icon.png", "/offline.html"]) {
      const res = await request.get(src);
      expect(res.status(), src).toBe(200);
    }
    const sw = await request.get("/sw.js");
    expect(sw.status()).toBe(200);
    expect(sw.headers()["content-type"] || "").toContain("javascript");
    const theme = await page.locator('meta[name="theme-color"]').getAttribute("content");
    expect(theme).toBe("#050816");
    await expect(page.locator('meta[name="apple-mobile-web-app-capable"]')).toHaveAttribute("content", "yes");
  });

  test("reserva pública: flujo completo con API simulada", async ({ page }) => {
    const future = new Date();
    future.setDate(future.getDate() + 2);
    const fecha = future.toISOString().slice(0, 10);
    let posted: Record<string, unknown> | null = null;

    await page.route("**/api/reservar/info**", route =>
      route.fulfill({
        json: {
          org: { id: "o1", nombre: "Barbería Demo", slug: "demo", direccion: "Calle 1 # 2-3" },
          barberos: [{ id: "11111111-1111-4111-8111-111111111111", nombre: "Ana", color: "#8b5cf6", activo: true }],
          servicios: [{ id: "22222222-2222-4222-8222-222222222222", nombre: "Corte clásico", precio: 20000, duracion: 30, activo: true }],
        },
      })
    );
    await page.route("**/api/reservar/slots**", route => route.fulfill({ json: { ocupados: [] } }));
    await page.route(/\/api\/reservar$/, async route => {
      if (route.request().method() !== "POST") return route.continue();
      posted = route.request().postDataJSON();
      await route.fulfill({
        json: { ok: true, barbero: "Ana", servicio: "Corte clásico", fecha, hora: "09:00", hora_fin: "09:30" },
      });
    });

    await page.goto("/reservar/demo");
    await expect(page.getByRole("heading", { level: 1, name: "Barbería Demo" })).toBeVisible();
    await page.getByLabel("Servicio").selectOption("22222222-2222-4222-8222-222222222222");
    await page.getByLabel("Barbero").selectOption("11111111-1111-4111-8111-111111111111");
    await page.getByLabel("Fecha").fill(fecha);
    await page.getByRole("button", { name: "09:00", exact: true }).click();
    await page.getByLabel("Tu nombre").fill("Cliente Prueba");
    await page.getByLabel("Tu teléfono").fill("3001234567");
    await expect(page.getByRole("link", { name: /política de privacidad/i })).toHaveAttribute("href", "/privacidad");
    await expectNoAxeViolations(page);
    await page.getByRole("button", { name: "Reservar cita" }).click();

    await expect(page.getByRole("heading", { name: /Cita agendada/i })).toBeVisible();
    expect(posted).toMatchObject({
      slug: "demo",
      barbero_id: "11111111-1111-4111-8111-111111111111",
      servicio_id: "22222222-2222-4222-8222-222222222222",
      fecha,
      hora: "09:00",
      nombre: "Cliente Prueba",
      telefono: "3001234567",
    });
    await expectNoAxeViolations(page);
  });
});
