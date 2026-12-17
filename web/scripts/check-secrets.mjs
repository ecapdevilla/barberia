#!/usr/bin/env node
// Escaneo básico de secretos en el repositorio Barbería El Corte (sin dependencias).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(SCRIPT_DIR, "..", "..");
const SKIP_DIRS = new Set([".git", "node_modules", ".next", ".vercel", "playwright-report", "test-results", "coverage", "out"]);
const MAX_BYTES = 1024 * 1024;
const SELF = path.resolve(fileURLToPath(import.meta.url));

const RULES = [
  { id: "private-key", label: "Clave privada", re: /-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----/ },
  { id: "aws-key", label: "AWS Access Key ID", re: /\bAKIA[0-9A-Z]{16}\b/ },
  { id: "github-token", label: "Token de GitHub", re: /\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/ },
  { id: "openai-key", label: "Clave tipo OpenAI", re: /\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}\b/ },
  { id: "google-api-key", label: "Clave API de Google", re: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { id: "supabase-service-jwt", label: "JWT con rol service_role", re: /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/ },
  { id: "generic-assignment", label: "Asignación de secreto", re: /\b(?:password|passwd|secret|api[_-]?key|access[_-]?token|auth[_-]?token)\b\s*[:=]\s*["'][^"'\s]{8,}["']/i }
];

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      walk(path.join(dir, entry.name), out);
    } else if (entry.isFile()) out.push(path.join(dir, entry.name));
  }
  return out;
}

const files = walk(ROOT);
const findings = [];
let scanned = 0;
for (const file of files) {
  if (path.resolve(file) === SELF) continue;
  const rel = path.relative(ROOT, file).replace(/\\/g, "/");
  if (/package-lock\.json$/.test(rel)) continue;
  if (rel.endsWith(".env.local") || rel.endsWith(".env")) continue; // local, ignorado por Git; nunca se commitea
  const stat = fs.statSync(file);
  if (stat.size > MAX_BYTES) continue;
  const buf = fs.readFileSync(file);
  if (buf.includes(0)) continue;
  const text = buf.toString("utf8");
  scanned++;
  const lines = text.split(/\r?\n/);
  for (const rule of RULES) {
    lines.forEach((line, idx) => {
      if (!rule.re.test(line)) return;
      if (/example|placeholder|tu[-_]|your[-_]|dummy|xxx|\[REDACTED\]|process\.env|eyJ\.\.\./i.test(line)) return;
      findings.push({ file: rel, line: idx + 1, rule: rule.id, label: rule.label });
    });
  }
}

console.log(`\n=== Escaneo de secretos (${scanned} archivos de texto revisados) ===`);
if (findings.length) {
  for (const f of findings) console.error(`POSIBLE SECRETO [${f.label}] ${f.file}:${f.line}`);
  console.error(`Se encontraron ${findings.length} coincidencias.`);
  process.exit(1);
}
console.log("OK: sin secretos detectados.");
