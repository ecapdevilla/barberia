// @vitest-environment node
import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";

describe("proxy CSP con nonce", () => {
  it("emite CSP con nonce único por petición y sin unsafe-inline en script-src", () => {
    const a = proxy(new NextRequest("https://barberia.example/"));
    const b = proxy(new NextRequest("https://barberia.example/"));
    const cspA = a.headers.get("content-security-policy") || "";
    const cspB = b.headers.get("content-security-policy") || "";
    const nonceA = cspA.match(/'nonce-([^']+)'/)?.[1];
    const nonceB = cspB.match(/'nonce-([^']+)'/)?.[1];

    expect(nonceA).toBeTruthy();
    expect(nonceB).toBeTruthy();
    expect(nonceA).not.toBe(nonceB);
    expect(cspA).toContain("default-src 'self'");
    expect(cspA).toMatch(/script-src 'self' 'nonce-[^']+' 'strict-dynamic'/);
    expect(cspA).not.toMatch(/script-src[^;]*'unsafe-inline'/);
    expect(cspA).toMatch(/style-src 'self'(;|$)/);
    expect(cspA).not.toContain("style-src-attr");
    expect(cspA).not.toMatch(/style-src[^;]*'unsafe-inline'/);
    expect(cspA).toContain("frame-ancestors 'self'");
    expect(cspA).toContain("object-src 'none'");
    expect(cspA).toContain("worker-src 'self'");
    expect(cspA).toContain("manifest-src 'self'");
    expect(cspA).toContain("connect-src 'self' https://*.supabase.co wss://*.supabase.co");
  });

  it("mantiene la cookie org_slug para subdominios y no la toca en /api", () => {
    const sub = proxy(new NextRequest("https://acme.barberia.example/", { headers: { host: "acme.barberia.example" } }));
    expect(sub.headers.get("set-cookie") || "").toContain("org_slug=acme");
    const api = proxy(new NextRequest("https://acme.barberia.example/api/health", { headers: { host: "acme.barberia.example" } }));
    expect(api.headers.get("set-cookie") || "").not.toContain("org_slug");
  });
});
