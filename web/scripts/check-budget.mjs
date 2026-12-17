#!/usr/bin/env node
// Presupuesto de rendimiento (JS cliente por ruta) usando las estadísticas del build de Next.js.
// Uso: npm run build && npm run check:budget
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const STATS = path.join(ROOT, ".next", "diagnostics", "route-bundle-stats.json");

const KB = 1024;
const BUDGETS = {
  "/": { raw: 850 * KB, gzip: 240 * KB },
  "/reservar/[slug]": { raw: 500 * KB, gzip: 150 * KB },
  "/privacidad": { raw: 500 * KB, gzip: 150 * KB },
  "/_not-found": { raw: 500 * KB, gzip: 150 * KB },
};

if (!fs.existsSync(STATS)) {
  console.error("No existe .next/diagnostics/route-bundle-stats.json. Ejecuta `npm run build` antes.");
  process.exit(1);
}

const stats = JSON.parse(fs.readFileSync(STATS, "utf8"));
let failed = false;
console.log("Presupuesto de JS cliente (primer render)");
console.log("Ruta                    Raw        Gzip       Límite raw / gzip");
for (const entry of stats) {
  const budget = BUDGETS[entry.route];
  if (!budget) continue;
  let raw = 0;
  let gzip = 0;
  for (const rel of entry.firstLoadChunkPaths || []) {
    const file = path.join(ROOT, rel);
    if (!fs.existsSync(file)) continue;
    const bytes = fs.readFileSync(file);
    raw += bytes.length;
    gzip += zlib.gzipSync(bytes, { level: 9 }).length;
  }
  const ok = raw <= budget.raw && gzip <= budget.gzip;
  if (!ok) failed = true;
  console.log(
    `${entry.route.padEnd(23)} ${String(Math.round(raw / KB) + " KB").padEnd(10)} ${String(Math.round(gzip / KB) + " KB").padEnd(10)} ${Math.round(budget.raw / KB)} KB / ${Math.round(budget.gzip / KB)} KB ${ok ? "OK" : "EXCEDIDO"}`
  );
}

if (failed) {
  console.error("\nPresupuesto excedido. Revisa los cambios de bundle o justifica y actualiza docs/RENDIMIENTO.md + scripts/check-budget.mjs.");
  process.exit(1);
}
console.log("\nPresupuesto de bundle OK.");
