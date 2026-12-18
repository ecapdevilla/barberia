#!/usr/bin/env node
// Verificación de disponibilidad y cabeceras de producción para Barbería El Corte.
// Uso local: node scripts/check-production.mjs (o PROD_URL=https://... node scripts/check-production.mjs)
const base = (process.env.PROD_URL || "https://barberia-three-sigma.vercel.app").replace(/\/$/, "");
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

const checks = [
  {
    name: "health",
    path: "/api/health",
    validate: async (res) => {
      const data = await res.json();
      if (data?.status !== "ok" || data?.service !== "barberia") return "respuesta de health inválida";
      return null;
    },
  },
  {
    name: "login",
    path: "/",
    expectText: "Barbería El Corte",
    expectCsp: true,
  },
  {
    name: "privacidad",
    path: "/privacidad",
    expectText: "Política de privacidad",
    expectCsp: true,
  },
  {
    name: "reservas",
    path: "/reservar/default",
    expectCsp: true,
  },
];

let failures = 0;
console.log(`Verificando producción: ${base}`);
for (const check of checks) {
  const url = base + check.path;
  try {
    const res = await fetchWithRetry(url);
    const problems = [];
    if (res.status !== 200) problems.push(`HTTP ${res.status}`);
    const csp = res.headers.get("content-security-policy") || "";
    if (check.expectCsp) {
      if (!csp.includes("default-src 'self'")) problems.push("CSP ausente o débil");
      if (!csp.includes("frame-ancestors 'self'")) problems.push("CSP sin frame-ancestors");
    }
    const nosniff = res.headers.get("x-content-type-options") || "";
    if (nosniff.toLowerCase() !== "nosniff") problems.push("X-Content-Type-Options ausente");
    if (check.expectText) {
      const html = await res.text();
      if (!html.includes(check.expectText)) problems.push(`texto esperado no encontrado: "${check.expectText}"`);
    } else if (check.validate) {
      const problem = await check.validate(res);
      if (problem) problems.push(problem);
    }
    if (problems.length) {
      failures++;
      console.error(`FALLO ${check.name} (${check.path}): ${problems.join("; ")}`);
    } else {
      console.log(`OK    ${check.name} (${check.path})`);
    }
  } catch (error) {
    failures++;
    console.error(`FALLO ${check.name} (${check.path}): ${error instanceof Error ? error.message : String(error)}`);
  }
}

if (failures > 0) {
  console.error(`\n${failures} verificación(es) fallaron.`);
  process.exit(1);
}
console.log("\nProducción OK: disponibilidad, health y cabeceras verificadas.");
