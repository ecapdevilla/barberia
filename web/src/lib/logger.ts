type LogLevel = "info" | "warn" | "error";
type LogFields = Record<string, unknown>;

const SENSITIVE_KEY = /(key|token|secret|password|passwd|authorization|apikey|cookie|email|phone|telefono|nombre|nombre_cliente)/i;

function sanitize(fields: LogFields): LogFields {
  const clean: LogFields = {};
  for (const [key, value] of Object.entries(fields)) {
    if (SENSITIVE_KEY.test(key)) continue;
    if (value === null || value === undefined) continue;
    if (typeof value === "string") clean[key] = value.slice(0, 300);
    else if (typeof value === "number" || typeof value === "boolean") clean[key] = value;
    else if (Array.isArray(value)) clean[key] = value.slice(0, 20).map((v) => (typeof v === "string" ? v.slice(0, 120) : typeof v === "number" || typeof v === "boolean" ? v : undefined)).filter((v) => v !== undefined);
    else clean[key] = "[object]";
  }
  return clean;
}

/**
 * Log estructurado en una línea JSON para los Runtime Logs de Vercel.
 * No registrar secretos, cuerpos de petición ni datos personales (email, teléfono, nombre).
 */
export function logServer(level: LogLevel, event: string, fields: LogFields = {}) {
  const line = JSON.stringify({
    ts: new Date().toISOString(),
    level,
    service: "barberia",
    event,
    ...sanitize(fields),
  });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}
