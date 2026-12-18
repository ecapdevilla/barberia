#!/usr/bin/env node
// Ejecuta la suite E2E (Playwright + axe) contra producción.
// Los tests mockean Supabase y /api/reservar en el navegador: no escriben datos reales.
import { spawnSync } from "node:child_process";

const baseUrl = (process.env.PROD_URL || "https://barberia-three-sigma.vercel.app").replace(/\/$/, "");
console.log(`Ejecutando E2E contra producción: ${baseUrl} (backend simulado, sin escrituras reales)`);
const npx = process.platform === "win32" ? "npx.cmd" : "npx";
const result = spawnSync(npx, ["playwright", "test"], {
  stdio: "inherit",
  shell: process.platform === "win32",
  env: { ...process.env, E2E_BASE_URL: baseUrl },
});
process.exit(result.status ?? 1);
