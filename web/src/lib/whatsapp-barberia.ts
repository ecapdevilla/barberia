import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { supabaseFetch } from "./fetch-timeout";
import { logServer } from "./logger";

export const BARBERIA_START_MIN = 9 * 60;
export const BARBERIA_END_MIN = 20 * 60;
export const BARBERIA_SLOT_MIN = 30;

export type BarberiaAdmin = ReturnType<typeof createBarberiaAdmin>;

export function createBarberiaAdmin() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  if (!supabaseUrl || !serviceRoleKey) return null;
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { fetch: supabaseFetch() },
  });
}

export function normalizeDigits(raw: unknown): string {
  return String(raw ?? "").replace(/[^\d]/g, "");
}

export function isValidUuid(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

export function isValidDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function isValidTime(value: unknown): value is string {
  return typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function toHHMM(min: number): string {
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}

export function slugParam(value: unknown): string {
  return String(value ?? "").trim().toLowerCase();
}

export function jsonError(status: number, code: string, error: string) {
  return NextResponse.json({ ok: false, code, error }, { status });
}

const RPC_ERROR_MAP: Record<string, { status: number; error: string }> = {
  ORG_NO_ENCONTRADA: { status: 404, error: "Barbería no encontrada." },
  BARBERO_INVALIDO: { status: 400, error: "Barbero no disponible." },
  SERVICIO_INVALIDO: { status: 400, error: "Servicio no disponible." },
  FECHA_PASADA: { status: 400, error: "No se puede agendar en el pasado." },
  HORA_PASADA: { status: 400, error: "La hora seleccionada ya pasó. Elige un horario posterior." },
  HORA_INVALIDA: { status: 400, error: "Hora inválida." },
  FUERA_DE_HORARIO: { status: 400, error: "Horario fuera de atención (09:00 a 20:00, bloques de 30 min)." },
  SLOT_OCUPADO: { status: 409, error: "Ese horario ya está ocupado. Elige otro." },
  CITA_NO_ENCONTRADA: { status: 404, error: "Cita no encontrada para este número." },
  CITA_NO_EDITABLE: { status: 409, error: "La cita ya no se puede modificar." },
  TELEFONO_INVALIDO: { status: 400, error: "Teléfono inválido." },
  NOMBRE_INVALIDO: { status: 400, error: "El nombre debe tener entre 2 y 100 caracteres." },
};

/** Traduce errores de los RPC de WhatsApp a respuestas HTTP sin filtrar detalles internos. */
export function rpcErrorResponse(error: { message?: string } | null, context: string) {
  const message = String(error?.message ?? "");
  const code = Object.keys(RPC_ERROR_MAP).find((k) => message.includes(k));
  if (code) {
    logServer("warn", "whatsapp.rpc_error", { context, code });
    return jsonError(RPC_ERROR_MAP[code].status, code, RPC_ERROR_MAP[code].error);
  }
  logServer("error", "whatsapp.rpc_error_desconocido", { context });
  return jsonError(500, "ERROR_INTERNO", "No se pudo completar la operación.");
}

export function validationError(error: string) {
  return jsonError(400, "DATOS_INVALIDOS", error);
}

export function getBogotaTodayAndMinutes(now: Date = new Date()): { fecha: string; minutos: number } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  return {
    fecha: `${part("year")}-${part("month")}-${part("day")}`,
    minutos: Number(part("hour")) * 60 + Number(part("minute")),
  };
}
