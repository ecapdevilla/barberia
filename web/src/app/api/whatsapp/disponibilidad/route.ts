import { NextRequest, NextResponse } from "next/server";
import { requireBridgeAuth } from "@/lib/whatsapp-auth";
import {
  BARBERIA_END_MIN,
  BARBERIA_SLOT_MIN,
  BARBERIA_START_MIN,
  createBarberiaAdmin,
  getBogotaTodayAndMinutes,
  isValidDate,
  isValidUuid,
  jsonError,
  slugParam,
  toHHMM,
  toMinutes,
} from "@/lib/whatsapp-barberia";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Horarios disponibles (HH:MM) para un servicio, fecha y barbero opcional. */
export async function GET(req: NextRequest) {
  const denied = requireBridgeAuth(req);
  if (denied) return denied;

  const params = req.nextUrl.searchParams;
  const slug = slugParam(params.get("slug"));
  const servicioId = params.get("servicio_id") ?? "";
  const barberoId = params.get("barbero_id") ?? "";
  const fecha = params.get("fecha") ?? "";

  if (!slug || !isValidUuid(servicioId) || !isValidDate(fecha)) {
    return jsonError(400, "DATOS_INVALIDOS", "Parámetros inválidos.");
  }
  if (barberoId && !isValidUuid(barberoId)) {
    return jsonError(400, "DATOS_INVALIDOS", "Barbero inválido.");
  }

  const { fecha: hoy, minutos: ahoraMin } = getBogotaTodayAndMinutes();
  if (fecha < hoy) return jsonError(400, "FECHA_PASADA", "No se puede agendar en el pasado.");

  const admin = createBarberiaAdmin();
  if (!admin) return jsonError(503, "NO_CONFIG", "Servicio no disponible.");

  const { data: org, error: orgError } = await admin
    .schema("barberia")
    .from("organizaciones")
    .select("id")
    .eq("slug", slug)
    .eq("activo", true)
    .maybeSingle();
  if (orgError) return jsonError(500, "ERROR_INTERNO", "No se pudo consultar la barbería.");
  if (!org) return jsonError(404, "ORG_NO_ENCONTRADA", "Barbería no encontrada.");

  const { data: servicio, error: servicioError } = await admin
    .schema("barberia")
    .from("servicios")
    .select("id, duracion")
    .eq("id", servicioId)
    .eq("organizacion_id", org.id)
    .eq("activo", true)
    .maybeSingle();
  if (servicioError) return jsonError(500, "ERROR_INTERNO", "No se pudo consultar el servicio.");
  if (!servicio) return jsonError(400, "SERVICIO_INVALIDO", "Servicio no disponible.");

  const { data: barberos, error: barberosError } = await admin
    .schema("barberia")
    .from("barberos")
    .select("id")
    .eq("organizacion_id", org.id)
    .eq("activo", true);
  if (barberosError) return jsonError(500, "ERROR_INTERNO", "No se pudo consultar los barberos.");

  const idsBarberos = (barberos ?? []).map((b: { id: string }) => b.id);
  if (idsBarberos.length === 0) {
    return NextResponse.json({ ok: true, fecha, barbero_id: barberoId || null, servicio_id: servicioId, slots: [] });
  }
  if (barberoId && !idsBarberos.includes(barberoId)) {
    return jsonError(400, "BARBERO_INVALIDO", "Barbero no disponible.");
  }
  const candidatos = barberoId ? [barberoId] : idsBarberos;

  const { data: citas, error: citasError } = await admin
    .schema("barberia")
    .from("citas")
    .select("barbero_id, hora, hora_fin")
    .eq("organizacion_id", org.id)
    .eq("fecha", fecha)
    .in("barbero_id", candidatos)
    .not("estado", "in", "(cancelada,no_show)");
  if (citasError) return jsonError(500, "ERROR_INTERNO", "No se pudo consultar la agenda.");

  const ocupadosPorBarbero = new Map<string, Array<[number, number]>>();
  for (const c of (citas ?? []) as Array<{ barbero_id: string; hora: string; hora_fin: string }>) {
    const list = ocupadosPorBarbero.get(c.barbero_id) ?? [];
    list.push([toMinutes(c.hora), toMinutes(c.hora_fin)]);
    ocupadosPorBarbero.set(c.barbero_id, list);
  }

  const duracion = Number(servicio.duracion);
  const slots: string[] = [];
  for (let start = BARBERIA_START_MIN; start + duracion <= BARBERIA_END_MIN; start += BARBERIA_SLOT_MIN) {
    if (fecha === hoy && start <= ahoraMin) continue;
    const end = start + duracion;
    const hayLibre = candidatos.some((id) => {
      const ocupados = ocupadosPorBarbero.get(id) ?? [];
      return !ocupados.some(([s, e]) => start < e && end > s);
    });
    if (hayLibre) slots.push(toHHMM(start));
  }

  return NextResponse.json({ ok: true, fecha, barbero_id: barberoId || null, servicio_id: servicioId, slots });
}
