#!/usr/bin/env node
// Respaldo lógico (JSON) del esquema barberia usando la API REST de Supabase (service_role, solo lectura).
// Uso: npm run backup   (lee web/.env.local o variables de entorno; salida por defecto ../backups)
// No imprime datos de filas; solo conteos y checksum. El archivo resultante contiene datos personales:
// guárdalo cifrado/controlado y no lo subas al repositorio.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PAGE = 1000;
const TABLES = [
  "organizaciones",
  "barberos",
  "servicios",
  "productos",
  "clientes",
  "citas",
  "pagos",
  "ventas",
  "venta_items",
  "cierres_caja",
  "gastos",
  "profiles",
  "membresias",
  "invitaciones",
];

function loadEnvFile(file) {
  if (!fs.existsSync(file)) return;
  for (const raw of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    const value = line.slice(eq + 1).trim().replace(/^['"]|['"]$/g, "");
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

loadEnvFile(path.join(ROOT, ".env.local"));
const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
if (!supabaseUrl || !serviceKey) {
  console.error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY (web/.env.local o entorno).");
  process.exit(1);
}

const timeoutMs = Number(process.env.BACKUP_TIMEOUT_MS || 30000);
const headers = {
  apikey: serviceKey,
  Authorization: `Bearer ${serviceKey}`,
  Accept: "application/json",
  "Accept-Profile": "barberia",
};

async function fetchTable(table) {
  const rows = [];
  let offset = 0;
  for (;;) {
    const url = new URL(`${supabaseUrl}/rest/v1/${table}`);
    url.searchParams.set("select", "*");
    url.searchParams.set("limit", String(PAGE));
    url.searchParams.set("offset", String(offset));
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) {
      const body = (await res.text()).slice(0, 200).replace(/\s+/g, " ");
      throw new Error(`${table}: HTTP ${res.status} ${body}`);
    }
    const batch = await res.json();
    if (!Array.isArray(batch)) throw new Error(`${table}: respuesta inesperada`);
    rows.push(...batch);
    if (batch.length < PAGE) break;
    offset += PAGE;
  }
  return rows;
}

const data = {};
const counts = {};
let total = 0;
console.log(`Respaldo lógico de barberia (${TABLES.length} tablas) — ${supabaseUrl}`);
try {
  for (const table of TABLES) {
    const rows = await fetchTable(table);
    data[table] = rows;
    counts[table] = rows.length;
    total += rows.length;
    console.log(`  ${table.padEnd(15)} ${String(rows.length).padStart(5)} filas`);
  }
} catch (error) {
  console.error(`Respaldo falló: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}

const checksum = crypto.createHash("sha256").update(JSON.stringify(data)).digest("hex");
const payload = {
  meta: {
    schema: "barberia",
    exported_at: new Date().toISOString(),
    tables: counts,
    total_rows: total,
    checksum_sha256: checksum,
    format: "json-v1",
  },
  data,
};

const outDir = process.env.BACKUP_DIR ? path.resolve(process.env.BACKUP_DIR) : path.resolve(ROOT, "..", "backups");
fs.mkdirSync(outDir, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const outFile = path.join(outDir, `barberia-backup-${stamp}.json`);
fs.writeFileSync(outFile, JSON.stringify(payload, null, 2), { encoding: "utf8", mode: 0o600 });

// Verificación de integridad inmediata del archivo escrito.
const reread = JSON.parse(fs.readFileSync(outFile, "utf8"));
const recalculated = crypto.createHash("sha256").update(JSON.stringify(reread.data)).digest("hex");
if (recalculated !== checksum || reread.meta.total_rows !== total) {
  console.error("El archivo de respaldo no superó la verificación de integridad.");
  process.exit(1);
}
const stat = fs.statSync(outFile);
console.log(`\nRespaldo OK: ${path.relative(process.cwd(), outFile)} (${Math.round(stat.size / 1024)} KB, ${total} filas)`);
console.log(`checksum_sha256=${checksum}`);
