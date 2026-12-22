import { NextRequest, NextResponse } from "next/server";
import { requireBridgeAuth } from "@/lib/whatsapp-auth";
import { createBarberiaAdmin, jsonError, slugParam } from "@/lib/whatsapp-barberia";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Catálogo interno para WABridge: organización, barberos activos, servicios y teléfono admin. */
export async function GET(req: NextRequest) {
  const denied = requireBridgeAuth(req);
  if (denied) return denied;

  const slug = slugParam(req.nextUrl.searchParams.get("slug"));
  if (!slug) return jsonError(400, "DATOS_INVALIDOS", "Slug requerido.");

  const admin = createBarberiaAdmin();
  if (!admin) return jsonError(503, "NO_CONFIG", "Servicio no disponible.");

  const { data: org, error: orgError } = await admin
    .schema("barberia")
    .from("organizaciones")
    .select("id, nombre, slug, telefono, direccion, whatsapp_admin_phone, activo")
    .eq("slug", slug)
    .eq("activo", true)
    .maybeSingle();

  if (orgError) return jsonError(500, "ERROR_INTERNO", "No se pudo consultar la barbería.");
  if (!org) return jsonError(404, "ORG_NO_ENCONTRADA", "Barbería no encontrada.");

  const [barberosRes, serviciosRes] = await Promise.all([
    admin
      .schema("barberia")
      .from("barberos")
      .select("id, nombre, color, activo")
      .eq("organizacion_id", org.id)
      .eq("activo", true)
      .order("nombre"),
    admin
      .schema("barberia")
      .from("servicios")
      .select("id, nombre, precio, duracion, activo")
      .eq("organizacion_id", org.id)
      .eq("activo", true)
      .order("nombre"),
  ]);

  if (barberosRes.error || serviciosRes.error) {
    return jsonError(500, "ERROR_INTERNO", "No se pudo consultar el catálogo.");
  }

  return NextResponse.json({
    ok: true,
    org: {
      id: org.id,
      nombre: org.nombre,
      slug: org.slug,
      telefono: org.telefono ?? null,
      direccion: org.direccion ?? null,
      admin_phone: org.whatsapp_admin_phone ?? null,
    },
    barberos: barberosRes.data ?? [],
    servicios: serviciosRes.data ?? [],
  });
}
