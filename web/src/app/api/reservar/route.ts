import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { supabaseFetch } from "@/lib/fetch-timeout";
import { logServer } from "@/lib/logger";
import { bogotaNow } from "@/lib/utils";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

// Rate limit: almacén compartido Upstash si está configurado; fallback en memoria.
const RATE_LIMIT = 10; // reservas por ventana
const RATE_WINDOW_SEC = 60 * 60; // 1 hora

export async function POST(req: NextRequest) {
  if (!supabaseUrl || !serviceRoleKey) {
    return NextResponse.json({ error: "Servicio no disponible." }, { status: 503 });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const limit = await checkRateLimit(`reservar:${ip}`, { limit: RATE_LIMIT, windowSec: RATE_WINDOW_SEC });
  if (!limit.allowed) {
    logServer("warn", "reserva.rate_limited", { backend: limit.backend, retryAfterSec: limit.retryAfterSec });
    return NextResponse.json(
      { error: "Demasiadas reservas. Intenta más tarde." },
      { status: 429, headers: limit.retryAfterSec ? { "Retry-After": String(limit.retryAfterSec) } : undefined }
    );
  }

  let body: {
    slug?: string;
    barbero_id?: string;
    servicio_id?: string;
    fecha?: string;
    hora?: string;
    nombre?: string;
    telefono?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Body inválido." }, { status: 400 });
  }

  const slug = (body.slug ?? "").trim().toLowerCase();
  const barberoId = body.barbero_id ?? "";
  const servicioId = body.servicio_id ?? "";
  const fecha = body.fecha ?? "";
  const hora = body.hora ?? "";
  const nombre = (body.nombre ?? "").trim();
  const telefono = (body.telefono ?? "").trim();

  if (!slug || !barberoId || !servicioId || !fecha || !hora || !nombre || !telefono) {
    return NextResponse.json({ error: "Faltan datos obligatorios." }, { status: 400 });
  }

  const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRe.test(barberoId) || !uuidRe.test(servicioId)) {
    return NextResponse.json({ error: "Barbero o servicio inválido." }, { status: 400 });
  }
  if (nombre.length < 2 || nombre.length > 100) {
    return NextResponse.json({ error: "El nombre debe tener entre 2 y 100 caracteres." }, { status: 400 });
  }
  if (!/^[0-9+()\-\s]{7,25}$/.test(telefono)) {
    return NextResponse.json({ error: "Teléfono inválido." }, { status: 400 });
  }

  // Validar formato de fecha (YYYY-MM-DD) y hora (HH:MM)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(hora)) {
    return NextResponse.json({ error: "Formato de fecha/hora inválido." }, { status: 400 });
  }

  const [fy, fm, fd] = fecha.split("-").map(Number);
  const fechaDt = new Date(Date.UTC(fy, fm - 1, fd));
  if (
    fechaDt.getUTCFullYear() !== fy ||
    fechaDt.getUTCMonth() !== fm - 1 ||
    fechaDt.getUTCDate() !== fd
  ) {
    return NextResponse.json({ error: "Fecha inválida." }, { status: 400 });
  }

  // Fecha no en el pasado (fecha y hora actuales en Colombia)
  const { fecha: hoy, minutos: ahoraMin } = bogotaNow();
  if (fecha < hoy) {
    return NextResponse.json({ error: "No se puede reservar en el pasado." }, { status: 400 });
  }
  const startMin = Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3, 5));
  if (fecha === hoy && startMin <= ahoraMin) {
    return NextResponse.json(
      { error: "La hora seleccionada ya pasó. Elige un horario posterior." },
      { status: 400 }
    );
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { fetch: supabaseFetch() },
  });

  // 1. Resolver organización por slug
  const { data: org, error: orgError } = await admin
    .schema("barberia")
    .from("organizaciones")
    .select("id, nombre, activo")
    .eq("slug", slug)
    .eq("activo", true)
    .maybeSingle();

  if (orgError || !org) {
    if (orgError) logServer("error", "reserva.organizacion_fallida", { code: orgError.code, message: orgError.message });
    return NextResponse.json({ error: "Barbería no encontrada." }, { status: 404 });
  }

  const orgId = org.id;

  // 2. Validar barbero
  const { data: barbero } = await admin
    .schema("barberia")
    .from("barberos")
    .select("id, nombre, activo")
    .eq("id", barberoId)
    .eq("organizacion_id", orgId)
    .eq("activo", true)
    .maybeSingle();

  if (!barbero) {
    return NextResponse.json({ error: "Barbero no disponible." }, { status: 400 });
  }

  // 3. Validar servicio
  const { data: servicio } = await admin
    .schema("barberia")
    .from("servicios")
    .select("id, nombre, precio, duracion, activo")
    .eq("id", servicioId)
    .eq("organizacion_id", orgId)
    .eq("activo", true)
    .maybeSingle();

  if (!servicio) {
    return NextResponse.json({ error: "Servicio no disponible." }, { status: 400 });
  }

  // 4. Verificar disponibilidad (sin overlap)
  const { data: citasExistentes } = await admin
    .schema("barberia")
    .from("citas")
    .select("hora, hora_fin, estado")
    .eq("barbero_id", barberoId)
    .eq("fecha", fecha)
    .eq("organizacion_id", orgId)
    .not("estado", "in", "(cancelada,no_show)");

  const toMin = (hhmm: string) => {
    const [h, m] = hhmm.split(":").map(Number);
    return h * 60 + m;
  };
  const toHHMM = (min: number) =>
    `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

  const endMin = startMin + servicio.duracion;
  if (startMin < 9 * 60 || endMin > 20 * 60 || startMin % 30 !== 0) {
    return NextResponse.json(
      { error: "Horario fuera de atención (09:00 a 20:00, bloques de 30 min)." },
      { status: 400 }
    );
  }
  const horaFin = toHHMM(endMin);

  const overlap = (citasExistentes ?? []).some((c: { hora: string; hora_fin: string }) => {
    const s = toMin(c.hora);
    const e = toMin(c.hora_fin);
    return startMin < e && endMin > s;
  });

  if (overlap) {
    return NextResponse.json({ error: "Ese horario ya está ocupado. Elige otro." }, { status: 409 });
  }

  // 5. Buscar o crear cliente (por teléfono dentro de la org)
  let clienteId: string | null = null;
  const { data: clienteExistente } = await admin
    .schema("barberia")
    .from("clientes")
    .select("id")
    .eq("telefono", telefono)
    .eq("organizacion_id", orgId)
    .maybeSingle();

  if (clienteExistente) {
    clienteId = clienteExistente.id;
  } else {
    const { data: nuevoCliente, error: clienteError } = await admin
      .schema("barberia")
      .from("clientes")
      .insert({ nombre, telefono, notas: "Reserva online", organizacion_id: orgId })
      .select("id")
      .single();
    if (clienteError || !nuevoCliente) {
      logServer("error", "reserva.cliente_fallido", { code: clienteError?.code, message: clienteError?.message });
      return NextResponse.json({ error: "No se pudo registrar el cliente." }, { status: 500 });
    }
    clienteId = nuevoCliente.id;
  }

  // 6. Crear la cita
  const { data: cita, error: citaError } = await admin
    .schema("barberia")
    .from("citas")
    .insert({
      cliente_id: clienteId,
      barbero_id: barberoId,
      servicio_id: servicioId,
      fecha,
      hora,
      hora_fin: horaFin,
      estado: "pendiente",
      origen: "online",
      organizacion_id: orgId,
    })
    .select("id")
    .single();

  if (citaError || !cita) {
    logServer("error", "reserva.cita_fallida", { code: citaError?.code, message: citaError?.message });
    return NextResponse.json(
      { error: citaError?.message ?? "No se pudo crear la cita." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    cita_id: cita.id,
    barbero: barbero.nombre,
    servicio: servicio.nombre,
    fecha,
    hora,
    hora_fin: horaFin,
    organizacion: org.nombre,
  });
}
