#!/usr/bin/env node
// Restaura un respaldo lógico JSON (generado por scripts/backup-supabase.mjs) en PostgreSQL.
// Uso:
//   node scripts/restore-supabase.mjs <archivo-backup.json> --database-url "postgresql://..."          (dry-run)
//   node scripts/restore-supabase.mjs <archivo-backup.json> --database-url "postgresql://..." --apply
//   Opción solo para drills locales: --local-auth-stub (crea filas mínimas en auth.users para los profiles)
//
// Seguridad: por defecto es dry-run; exige --apply para escribir. Se niega a apuntar al proyecto
// Supabase de producción compartida salvo RESTORE_ALLOW_PRODUCTION=YES explícito.
import crypto from "node:crypto";
import fs from "node:fs";
import { spawnSync } from "node:child_process";

const ORDER = [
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
const PROD_REF = "uprtvwsmxtrdjnwimiux";
const IDENT = /^[a-z_][a-z0-9_]*$/;

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith("--"));
const apply = args.includes("--apply");
const localAuthStub = args.includes("--local-auth-stub");
const urlIdx = args.indexOf("--database-url");
const databaseUrl = (urlIdx >= 0 ? args[urlIdx + 1] : process.env.RESTORE_DATABASE_URL) || "";

if (!file || !databaseUrl) {
  console.error("Uso: node scripts/restore-supabase.mjs <backup.json> --database-url <postgresql://...> [--apply] [--local-auth-stub]");
  process.exit(1);
}
if (!fs.existsSync(file)) {
  console.error(`No existe el archivo: ${file}`);
  process.exit(1);
}

let targetHost = "";
try {
  const parsed = new URL(databaseUrl);
  targetHost = parsed.hostname;
  const masked = `${parsed.protocol}//${parsed.username ? parsed.username + ":***@" : ""}${parsed.host}${parsed.pathname}`;
  console.log(`Destino: ${masked}`);
} catch {
  console.error("URL de base de datos inválida. Usa formato postgresql://usuario:clave@host:puerto/db");
  process.exit(1);
}

if (databaseUrl.includes(PROD_REF) && process.env.RESTORE_ALLOW_PRODUCTION !== "YES") {
  console.error("Bloqueado: el destino apunta al proyecto Supabase de producción compartida.");
  console.error("Para un drill usa una base local o un proyecto de pruebas; si de verdad necesitas restaurar producción, ejecuta con RESTORE_ALLOW_PRODUCTION=YES y aprobación humana.");
  process.exit(1);
}
const isLocal = ["localhost", "127.0.0.1", "::1"].includes(targetHost);
if (localAuthStub && !isLocal) {
  console.error("--local-auth-stub solo está permitido contra localhost/127.0.0.1.");
  process.exit(1);
}

const payload = JSON.parse(fs.readFileSync(file, "utf8"));
if (!payload?.meta || !payload?.data || payload.meta.schema !== "barberia") {
  console.error("El archivo no tiene el formato de respaldo esperado (meta.schema = barberia).");
  process.exit(1);
}
const checksum = crypto.createHash("sha256").update(JSON.stringify(payload.data)).digest("hex");
if (checksum !== payload.meta.checksum_sha256) {
  console.error("Checksum inválido: el respaldo está corrupto o fue modificado.");
  process.exit(1);
}
const planned = ORDER.map((table) => ({ table, rows: Array.isArray(payload.data[table]) ? payload.data[table] : [] }));
const total = planned.reduce((acc, p) => acc + p.rows.length, 0);
if (total !== payload.meta.total_rows) {
  console.error(`Conteo inconsistente: archivo=${total}, meta.total_rows=${payload.meta.total_rows}`);
  process.exit(1);
}

console.log(`Respaldo verificado: ${payload.meta.exported_at}, ${planned.length} tablas, ${total} filas, checksum OK.`);
for (const { table, rows } of planned) console.log(`  ${table.padEnd(15)} ${String(rows.length).padStart(5)} filas`);

if (!apply) {
  console.log("\nDRY-RUN: no se escribió nada. Agrega --apply para restaurar.");
  process.exit(0);
}

function sqlValue(value) {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "NULL";
  if (typeof value === "string") return "'" + value.replace(/'/g, "''") + "'";
  return "'" + JSON.stringify(value).replace(/'/g, "''") + "'";
}

const sql = ["BEGIN;"];
if (localAuthStub) {
  const profiles = payload.data.profiles || [];
  for (const profile of profiles) {
    if (!profile?.id) continue;
    const meta = JSON.stringify({ nombre: profile.nombre ?? "Usuario drill" });
    sql.push(
      `INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES (${sqlValue(profile.id)}, NULL, ${sqlValue(meta)}::jsonb) ON CONFLICT (id) DO NOTHING;`
    );
  }
}
for (const { table, rows } of planned) {
  if (!rows.length) continue;
  if (!IDENT.test(table)) throw new Error(`Tabla inválida: ${table}`);
  const columns = [];
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      if (!IDENT.test(key)) throw new Error(`Columna inválida en ${table}: ${key}`);
      if (!columns.includes(key)) columns.push(key);
    }
  }
  const colList = columns.map((c) => `"${c}"`).join(", ");
  for (let i = 0; i < rows.length; i += 200) {
    const batch = rows.slice(i, i + 200);
    const values = batch.map((row) => `(${columns.map((c) => sqlValue(row[c])).join(", ")})`).join(",\n  ");
    sql.push(`INSERT INTO barberia."${table}" (${colList}) VALUES\n  ${values}\nON CONFLICT DO NOTHING;`);
  }
}
sql.push("COMMIT;");

const psql = process.env.PSQL_BIN || "psql";
const result = spawnSync(psql, [databaseUrl, "-X", "-q", "-v", "ON_ERROR_STOP=1"], {
  input: sql.join("\n") + "\n",
  encoding: "utf8",
  env: { ...process.env, PGCLIENTENCODING: "UTF8" },
  maxBuffer: 20 * 1024 * 1024,
});
if (result.error) {
  console.error(`No se pudo ejecutar psql (${psql}): ${result.error.message}`);
  process.exit(1);
}
if (result.status !== 0) {
  console.error("La restauración falló; la transacción fue revertida.");
  console.error((result.stderr || "").slice(0, 1200));
  process.exit(1);
}
console.log(`\nRestauración aplicada en ${targetHost}: ${total} filas insertadas/omitidas por conflicto (ON CONFLICT DO NOTHING).`);
console.log("Siguiente paso: validar conteos por tabla y RLS antes de abrir el entorno.");
