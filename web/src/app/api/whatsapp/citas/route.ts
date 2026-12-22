import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { requireBridgeAuth } from "@/lib/whatsapp-auth";
import {
  createBarberiaAdmin,
  isValidDate,
  isValidTime,
  isValidUuid,
  jsonError,
  normalizeDigits,
  rpcErrorResponse,
  slugParam,
  validationError,
} from "@/lib/whatsapp-barberia";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Lista las citas próximas (pendientes/confirmadas) de un teléfono en una barbería. */
export async function GET(req: NextRequest) {
  const denied = requireBridgeAuth(req);
  if (denied) return denied;

  const slug = slugParam(req.nextUrl.searchParams.get("slug"));
  const telefono = normalizeDigits(req.nextUrl.searchParams.get("telefono"));
  if (!slug) return validationError("Slug requerido.");
  if (telefono.length < 7 || telefono.length > 15) return validationError("Teléfono inválido.");

  const limit = await checkRateLimit(`wa:listar:${telefono}`, { limit: 40, windowSec: 60 });
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, code: "RATE_LIMITED", error: "Demasiadas consultas. Intenta de nuevo en unos minutos." },
      { status: 429, headers: limit.retryAfterSec ? { "Retry-After": String(limit.retryAfterSec) } : undefined }
    );
  }

  const admin = createBarberiaAdmin();
  if (!admin) return jsonError(503, "NO_CONFIG", "Servicio no disponible.");

  const { data, error } = await admin
    .schema("barberia")
    .rpc("whatsapp_listar_citas", { p_slug: slug, p_telefono: telefono });
  if (error) return rpcErrorResponse(error, "listar_citas");

  return NextResponse.json(data ?? { ok: true, citas: [] });
}

/** Crea una cita desde WABridge (idempotente con idempotency_key). */
export async function POST(req: NextRequest) {
  const denied = requireBridgeAuth(req);
  if (denied) return denied;

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return validationError("Body inválido.");
  }

  const slug = slugParam(body.slug);
  const telefono = normalizeDigits(body.telefono);
  const nombre = String(body.nombre ?? "").trim();
  const servicioId = String(body.servicio_id ?? "");
  const barberoId = body.barbero_id ? String(body.barbero_id) : null;
  const fecha = String(body.fecha ?? "");
  const hora = String(body.hora ?? "");
  const idempotencyKey = typeof body.idempotency_key === "string" && body.idempotency_key.trim()
    ? body.idempotency_key.trim().slice(0, 128)
    : randomUUID();

  if (!slug) return validationError("Slug requerido.");
  if (telefono.length < 7 || telefono.length > 15) return validationError("Teléfono inválido.");
  if (nombre.length < 2 || nombre.length > 100) return validationError("El nombre debe tener entre 2 y 100 caracteres.");
  if (!isValidUuid(servicioId)) return validationError("Servicio inválido.");
  if (barberoId !== null && !isValidUuid(barberoId)) return validationError("Barbero inválido.");
  if (!isValidDate(fecha)) return validationError("Fecha inválida.");
  if (!isValidTime(hora)) return validationError("Hora inválida.");

  const limit = await checkRateLimit(`wa:crear:${telefono}`, { limit: 10, windowSec: 600 });
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, code: "RATE_LIMITED", error: "Demasiadas solicitudes. Intenta de nuevo en unos minutos." },
      { status: 429, headers: limit.retryAfterSec ? { "Retry-After": String(limit.retryAfterSec) } : undefined }
    );
  }

  const admin = createBarberiaAdmin();
  if (!admin) return jsonError(503, "NO_CONFIG", "Servicio no disponible.");

  const { data, error } = await admin.schema("barberia").rpc("whatsapp_crear_cita", {
    p_slug: slug,
    p_barbero_id: barberoId,
    p_servicio_id: servicioId,
    p_fecha: fecha,
    p_hora: hora,
    p_nombre: nombre,
    p_telefono: telefono,
    p_idempotency_key: idempotencyKey,
  });
  if (error) return rpcErrorResponse(error, "crear_cita");

  return NextResponse.json(data ?? { ok: true });
}
