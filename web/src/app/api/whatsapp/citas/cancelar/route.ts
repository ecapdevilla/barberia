import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { requireBridgeAuth } from "@/lib/whatsapp-auth";
import {
  createBarberiaAdmin,
  isValidUuid,
  jsonError,
  normalizeDigits,
  rpcErrorResponse,
  slugParam,
  validationError,
} from "@/lib/whatsapp-barberia";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Cancela una cita existente del mismo teléfono (idempotente). */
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
  const citaId = String(body.cita_id ?? "");
  const idempotencyKey = typeof body.idempotency_key === "string" && body.idempotency_key.trim()
    ? body.idempotency_key.trim().slice(0, 128)
    : randomUUID();

  if (!slug) return validationError("Slug requerido.");
  if (telefono.length < 7 || telefono.length > 15) return validationError("Teléfono inválido.");
  if (!isValidUuid(citaId)) return validationError("Cita inválida.");

  const limit = await checkRateLimit(`wa:cancelar:${telefono}`, { limit: 10, windowSec: 600 });
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, code: "RATE_LIMITED", error: "Demasiadas solicitudes. Intenta de nuevo en unos minutos." },
      { status: 429, headers: limit.retryAfterSec ? { "Retry-After": String(limit.retryAfterSec) } : undefined }
    );
  }

  const admin = createBarberiaAdmin();
  if (!admin) return jsonError(503, "NO_CONFIG", "Servicio no disponible.");

  const { data, error } = await admin.schema("barberia").rpc("whatsapp_cancelar_cita", {
    p_slug: slug,
    p_telefono: telefono,
    p_cita_id: citaId,
    p_idempotency_key: idempotencyKey,
  });
  if (error) return rpcErrorResponse(error, "cancelar_cita");

  return NextResponse.json(data ?? { ok: true });
}
