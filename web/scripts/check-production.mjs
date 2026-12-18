#!/usr/bin/env node
// Verificación de disponibilidad, CSP estricta y cabeceras de producción para Barbería El Corte.
// Uso local: node scripts/check-production.mjs (o PROD_URL=https://... node scripts/check-production.mjs)
import path from "node:path";
import { pathToFileURL } from "node:url";

export const DEFAULT_BASE_URL = "https://barberia-three-sigma.vercel.app";
const timeoutMs = Number(process.env.CHECK_TIMEOUT_MS || 15000);
const attempts = Math.max(1, Number(process.env.CHECK_ATTEMPTS || 3));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchWithRetry(url) {
  let lastError;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url, {
        redirect: "follow",
        headers: { "Cache-Control": "no-cache", "User-Agent": "barberia-monitor/1.0" },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if ((res.status === 429 || res.status >= 500) && i < attempts - 1) {
        await sleep(800 * (i + 1));
        continue;
      }
      return res;
    } catch (error) {
      lastError = error;
      if (i < attempts - 1) await sleep(800 * (i + 1));
    }
  }
  throw lastError;
}

export function validateCsp(csp) {
  const value = csp || "";
  if (!value) return ["CSP ausente"];
  const problems = [];
  if (!value.includes("default-src 'self'")) problems.push("CSP sin default-src 'self'");
  if (!/script-src 'self' 'nonce-[^']+' 'strict-dynamic'/.test(value)) problems.push("CSP script-src sin nonce/strict-dynamic");
  if (/script-src[^;]*'unsafe-inline'/.test(value)) problems.push("CSP script-src con unsafe-inline");
  if (!/(?:^|;)\s*style-src 'self'(?:;|$)/.test(value)) problems.push("CSP style-src no es 'self' estricto");
  if (value.includes("style-src-attr")) problems.push("CSP conserva style-src-attr");
  if (/style-src[^;]*'unsafe-inline'/.test(value)) problems.push("CSP style-src con unsafe-inline");
  if (!value.includes("frame-ancestors 'self'")) problems.push("CSP sin frame-ancestors");
  if (!value.includes("object-src 'none'")) problems.push("CSP sin object-src 'none'");
  if (!value.includes("base-uri 'self'")) problems.push("CSP sin base-uri 'self'");
  if (!value.includes("form-action 'self'")) problems.push("CSP sin form-action 'self'");
  if (!value.includes("upgrade-insecure-requests")) problems.push("CSP sin upgrade-insecure-requests");
  return problems;
}

function header(headers, name) {
  if (!headers) return "";
  if (typeof headers.get === "function") return headers.get(name) || "";
  return headers[name] ?? headers[name.toLowerCase()] ?? "";
}

export function validateSecurityHeaders(headers) {
  const problems = [];
  if (header(headers, "x-content-type-options").toLowerCase() !== "nosniff") problems.push("X-Content-Type-Options ausente");
  if (header(headers, "x-frame-options").toUpperCase() !== "SAMEORIGIN") problems.push("X-Frame-Options ausente");
  if (header(headers, "referrer-policy") !== "strict-origin-when-cross-origin") problems.push("Referrer-Policy ausente");
  const permissions = header(headers, "permissions-policy").replace(/\s+/g, " ").toLowerCase();
  if (!permissions.includes("camera=()") || !permissions.includes("microphone=()") || !permissions.includes("geolocation=()")) {
    problems.push("Permissions-Policy incompleta");
  }
  if (header(headers, "cross-origin-opener-policy") !== "same-origin") problems.push("Cross-Origin-Opener-Policy ausente");
  if (header(headers, "cross-origin-resource-policy") !== "same-origin") problems.push("Cross-Origin-Resource-Policy ausente");
  if (header(headers, "x-permitted-cross-domain-policies").toLowerCase() !== "none") {
    problems.push("X-Permitted-Cross-Domain-Policies ausente");
  }
  if (header(headers, "x-powered-by")) problems.push("X-Powered-By expuesto");
  const hsts = header(headers, "strict-transport-security").toLowerCase();
  const maxAge = Number(hsts.match(/max-age=(\d+)/)?.[1] || 0);
  if (maxAge < 31536000) problems.push("HSTS ausente o max-age insuficiente");
  if (!hsts.includes("includesubdomains")) problems.push("HSTS sin includeSubDomains");
  return problems;
}

export function validateHtml(html, expectText) {
  const problems = [];
  if (expectText && !html.includes(expectText)) problems.push(`texto esperado no encontrado: "${expectText}"`);
  if (/\sstyle\s*=/i.test(html)) problems.push("HTML con atributos style inline");
  if (/<style[\s>]/i.test(html)) problems.push("HTML con etiquetas <style> inline");
  return problems;
}

export function validateHealthPayload(data) {
  if (!data || typeof data !== "object") return ["respuesta de health inválida"];
  const problems = [];
  if (data.status !== "ok") problems.push("health.status inválido");
  if (data.service !== "barberia") problems.push("health.service inválido");
  if (data.commit !== null && !/^[0-9a-f]{7}$/i.test(String(data.commit))) problems.push("health.commit inválido");
  return problems;
}

const checks = [
  { name: "health", path: "/api/health", kind: "health" },
  { name: "login", path: "/", kind: "html", expectText: "Barbería El Corte" },
  { name: "privacidad", path: "/privacidad", kind: "html", expectText: "Política de privacidad" },
  { name: "reservas", path: "/reservar/default", kind: "html" },
];

export async function runChecks({ base = DEFAULT_BASE_URL, fetchImpl, log = console.log, errorLog = console.error } = {}) {
  const normalizedBase = base.replace(/\/$/, "");
  log(`Verificando producción: ${normalizedBase}`);
  let failures = 0;
  for (const check of checks) {
    const url = normalizedBase + check.path;
    try {
      const res = fetchImpl ? await fetchImpl(url) : await fetchWithRetry(url);
      const problems = [];
      if (res.status !== 200) problems.push(`HTTP ${res.status}`);
      problems.push(...validateCsp(res.headers.get("content-security-policy") || ""));
      problems.push(...validateSecurityHeaders(res.headers));
      if (check.kind === "health") {
        if ((res.headers.get("cache-control") || "").toLowerCase() !== "no-store") problems.push("health sin Cache-Control: no-store");
        let data = null;
        try {
          data = await res.json();
        } catch {
          problems.push("health no devuelve JSON válido");
        }
        if (data !== null) problems.push(...validateHealthPayload(data));
      } else {
        const html = await res.text();
        problems.push(...validateHtml(html, check.expectText));
      }
      if (problems.length) {
        failures++;
        errorLog(`FALLO ${check.name} (${check.path}): ${problems.join("; ")}`);
      } else {
        log(`OK    ${check.name} (${check.path})`);
      }
    } catch (error) {
      failures++;
      errorLog(`FALLO ${check.name} (${check.path}): ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  if (failures > 0) {
    errorLog(`\n${failures} verificación(es) fallaron.`);
    return failures;
  }
  log("\nProducción OK: disponibilidad, health, CSP estricta y cabeceras verificadas.");
  return 0;
}

const isMain = Boolean(process.argv[1]) && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  const failures = await runChecks({ base: process.env.PROD_URL || DEFAULT_BASE_URL });
  if (failures > 0) process.exit(1);
}
