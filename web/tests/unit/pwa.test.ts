// @vitest-environment node
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const PUBLIC = path.resolve(process.cwd(), "public");

describe("PWA de Barbería El Corte", () => {
  it("tiene un manifest instalable con íconos existentes 192, 512 y maskable", () => {
    const manifest = JSON.parse(fs.readFileSync(path.join(PUBLIC, "manifest.webmanifest"), "utf8"));
    expect(manifest.name).toMatch(/Barbería El Corte/);
    expect(manifest.start_url).toBe("/");
    expect(manifest.scope).toBe("/");
    expect(manifest.display).toBe("standalone");
    expect(manifest.background_color).toBe("#050816");
    expect(manifest.theme_color).toBe("#050816");
    const sizes = manifest.icons.map((i: { sizes: string }) => i.sizes);
    expect(sizes).toContain("192x192");
    expect(sizes).toContain("512x512");
    expect(manifest.icons.some((i: { purpose?: string }) => i.purpose === "maskable")).toBe(true);
    for (const icon of manifest.icons) {
      const file = path.join(PUBLIC, icon.src.replace(/^\//, ""));
      expect(fs.existsSync(file), `Falta ${icon.src}`).toBe(true);
      expect(fs.statSync(file).size).toBeGreaterThan(1000);
    }
    expect(fs.existsSync(path.join(PUBLIC, "icons", "apple-touch-icon.png"))).toBe(true);
  });

  it("el service worker no cachea API, Supabase ni HTML dinámico y tiene fallback sin conexión", () => {
    const sw = fs.readFileSync(path.join(PUBLIC, "sw.js"), "utf8");
    expect(sw).toContain('request.method !== "GET"');
    expect(sw).toContain("url.origin !== self.location.origin");
    expect(sw).toContain('url.pathname.startsWith("/api/")');
    expect(sw).toContain("/offline.html");
    expect(sw).toContain("self.skipWaiting()");
    expect(sw).toContain("self.clients.claim()");
    // Las navegaciones se piden a la red (no se guarda HTML con nonce CSP en caché).
    expect(sw).toContain('request.mode === "navigate"');
    expect(sw).not.toMatch(/cache\.put\(request,\s*res\.clone\(\)\)[\s\S]*navigate/);
    // El fallback offline no usa scripts ni estilos inline (compatible con CSP estricta).
    const offline = fs.readFileSync(path.join(PUBLIC, "offline.html"), "utf8");
    expect(offline).not.toContain("<script");
    expect(offline).not.toMatch(/\sstyle="/);
    expect(offline).toContain('href="/offline.css"');
  });
});
