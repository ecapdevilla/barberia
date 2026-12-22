import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Autorización servidor-a-servidor para los endpoints de WhatsApp de Barbería.
 * WABridge envía `Authorization: Bearer <BARBERIA_WHATSAPP_TOKEN>`.
 * Devuelve una respuesta de error si falla, o null si la petición está autorizada.
 */
export function requireBridgeAuth(req: NextRequest): NextResponse | null {
  const expected = process.env.BARBERIA_WHATSAPP_TOKEN ?? "";
  if (!expected) {
    return NextResponse.json(
      { ok: false, code: "NO_CONFIG", error: "Integración de WhatsApp no configurada." },
      { status: 503 }
    );
  }
  const header = req.headers.get("authorization") ?? "";
  const token = header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : "";
  const a = Buffer.from(token, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return NextResponse.json(
      { ok: false, code: "UNAUTHORIZED", error: "No autorizado." },
      { status: 401 }
    );
  }
  return null;
}
