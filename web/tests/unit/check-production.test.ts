// @vitest-environment node
import { describe, it, expect } from "vitest";
import {
  runChecks,
  validateCsp,
  validateHealthPayload,
  validateHtml,
  validateSecurityHeaders,
} from "../../scripts/check-production.mjs";

const CSP_OK = [
  "default-src 'self'",
  "script-src 'self' 'nonce-abc123' 'strict-dynamic'",
  "style-src 'self'",
  "img-src 'self' data: blob: https://*.supabase.co",
  "font-src 'self' data:",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

const HEADERS_OK = new Headers({
  "x-content-type-options": "nosniff",
  "x-frame-options": "SAMEORIGIN",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=()",
  "cross-origin-opener-policy": "same-origin",
  "cross-origin-resource-policy": "same-origin",
  "x-permitted-cross-domain-policies": "none",
  "strict-transport-security": "max-age=63072000; includeSubDomains; preload",
});

function pageResponse(html: string, headers: Record<string, string> = {}) {
  return new Response(html, {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "content-security-policy": CSP_OK,
      ...Object.fromEntries(HEADERS_OK.entries()),
      ...headers,
    },
  });
}

function healthResponse() {
  return new Response(JSON.stringify({ status: "ok", service: "barberia", commit: "abc1234" }), {
    status: 200,
    headers: {
      "content-type": "application/json",
      "cache-control": "no-store",
      "content-security-policy": CSP_OK,
      ...Object.fromEntries(HEADERS_OK.entries()),
    },
  });
}

describe("verificación de producción (check-production)", () => {
  it("acepta la CSP estricta y rechaza unsafe-inline, style-src-attr o directivas ausentes", () => {
    expect(validateCsp(CSP_OK)).toEqual([]);
    expect(validateCsp("")).toContain("CSP ausente");

    const debil = CSP_OK.replace("style-src 'self'", "style-src 'self' 'unsafe-inline'").replace(
      "'strict-dynamic'",
      "'unsafe-inline'"
    );
    const problems = validateCsp(debil);
    expect(problems).toContain("CSP script-src sin nonce/strict-dynamic");
    expect(problems).toContain("CSP script-src con unsafe-inline");
    expect(problems).toContain("CSP style-src no es 'self' estricto");
    expect(problems).toContain("CSP style-src con unsafe-inline");

    expect(validateCsp(CSP_OK + "; style-src-attr 'unsafe-inline'")).toContain("CSP conserva style-src-attr");
    expect(validateCsp(CSP_OK.replace("object-src 'none'", ""))).toContain("CSP sin object-src 'none'");
    expect(validateCsp(CSP_OK.replace("frame-ancestors 'self'", ""))).toContain("CSP sin frame-ancestors");
    expect(validateCsp(CSP_OK.replace("; upgrade-insecure-requests", ""))).toContain("CSP sin upgrade-insecure-requests");
  });

  it("exige las cabeceras de seguridad y rechaza X-Powered-By o HSTS débil", () => {
    expect(validateSecurityHeaders(HEADERS_OK)).toEqual([]);

    const sinCoop = new Headers(HEADERS_OK);
    sinCoop.delete("cross-origin-opener-policy");
    sinCoop.delete("cross-origin-resource-policy");
    sinCoop.delete("x-permitted-cross-domain-policies");
    sinCoop.set("x-powered-by", "Next.js");
    sinCoop.set("strict-transport-security", "max-age=60");
    const problems = validateSecurityHeaders(sinCoop);
    expect(problems).toContain("Cross-Origin-Opener-Policy ausente");
    expect(problems).toContain("Cross-Origin-Resource-Policy ausente");
    expect(problems).toContain("X-Permitted-Cross-Domain-Policies ausente");
    expect(problems).toContain("X-Powered-By expuesto");
    expect(problems).toContain("HSTS ausente o max-age insuficiente");
    expect(problems).toContain("HSTS sin includeSubDomains");

    const sinNosniff = new Headers(HEADERS_OK);
    sinNosniff.delete("x-content-type-options");
    sinNosniff.set("permissions-policy", "camera=()");
    expect(validateSecurityHeaders(sinNosniff)).toContain("X-Content-Type-Options ausente");
    expect(validateSecurityHeaders(sinNosniff)).toContain("Permissions-Policy incompleta");
  });

  it("detecta estilos inline en HTML y valida el payload de health", () => {
    expect(validateHtml("<h1>Barbería El Corte</h1>", "Barbería El Corte")).toEqual([]);
    expect(validateHtml("<h1>Otra</h1>", "Barbería El Corte")).toContain('texto esperado no encontrado: "Barbería El Corte"');
    expect(validateHtml('<div style="color:red">x</div>')).toContain("HTML con atributos style inline");
    expect(validateHtml("<style>body{}</style>")).toContain("HTML con etiquetas <style> inline");

    expect(validateHealthPayload({ status: "ok", service: "barberia", commit: "abc1234" })).toEqual([]);
    expect(validateHealthPayload({ status: "ok", service: "barberia", commit: null })).toEqual([]);
    expect(validateHealthPayload(null)).toContain("respuesta de health inválida");
    expect(validateHealthPayload({ status: "error", service: "otra", commit: "zzz" })).toEqual([
      "health.status inválido",
      "health.service inválido",
      "health.commit inválido",
    ]);
  });

  it("runChecks pasa con 4 respuestas válidas y falla si una página tiene estilos inline o cabecera ausente", async () => {
    const fetchOk = async (url: string) => {
      if (url.endsWith("/api/health")) return healthResponse();
      if (url.endsWith("/privacidad")) return pageResponse("<h1>Política de privacidad</h1>");
      if (url.endsWith("/reservar/default")) return pageResponse("<h1>Reserva</h1>");
      return pageResponse("<h1>Barbería El Corte</h1>");
    };
    const logs: string[] = [];
    const failures = await runChecks({
      base: "https://barberia.example/",
      fetchImpl: fetchOk,
      log: (line: string) => logs.push(line),
      errorLog: (line: string) => logs.push(line),
    });
    expect(failures).toBe(0);
    expect(logs.filter((line) => line.startsWith("OK"))).toHaveLength(4);

    const fetchBad = async (url: string) => {
      if (url.endsWith("/api/health")) return healthResponse();
      if (url.endsWith("/privacidad")) return pageResponse('<h1>Política de privacidad</h1><p style="color:red">x</p>');
      if (url.endsWith("/reservar/default")) return pageResponse("<h1>Reserva</h1>", { "content-security-policy": "" });
      return pageResponse("<h1>Barbería El Corte</h1>");
    };
    const errors: string[] = [];
    const badFailures = await runChecks({
      base: "https://barberia.example",
      fetchImpl: fetchBad,
      log: () => {},
      errorLog: (line: string) => errors.push(line),
    });
    expect(badFailures).toBe(2);
    expect(errors.join("\n")).toContain("HTML con atributos style inline");
    expect(errors.join("\n")).toContain("CSP ausente");
  });
});
