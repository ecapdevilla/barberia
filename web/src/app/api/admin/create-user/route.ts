import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { supabaseFetch } from "@/lib/fetch-timeout";
import { logServer } from "@/lib/logger";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

export async function POST(req: NextRequest) {
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    logServer("error", "admin.config_incompleta");
    return NextResponse.json(
      { error: "Configuración del servidor incompleta." },
      { status: 500 }
    );
  }

  // 1. Verificar que el llamador esté autenticado y sea master (desarrollador)
  const authHeader = req.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!token) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` }, fetch: supabaseFetch() },
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: userData, error: userError } = await userClient.auth.getUser();
  if (userError || !userData?.user) {
    return NextResponse.json({ error: "Token inválido." }, { status: 401 });
  }

  const { data: profile, error: profileError } = await userClient
    .schema("barberia")
    .from("profiles")
    .select("rol, activo, organizacion_id, master")
    .eq("id", userData.user.id)
    .maybeSingle();

  if (profileError || !profile || !profile.activo || profile.master !== true) {
    return NextResponse.json({ error: "No autorizado. Solo el master puede crear usuarios." }, { status: 403 });
  }

  const adminOrgId = profile.organizacion_id;
  if (!adminOrgId) {
    return NextResponse.json({ error: "El usuario master no tiene organización asignada." }, { status: 400 });
  }

  // 2. Validar body
  let body: { email?: string; password?: string; nombre?: string; rol?: string; barbero_id?: string | null };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Body inválido." }, { status: 400 });
  }

  const email = (body.email ?? "").trim().toLowerCase();
  const password = body.password ?? "";
  const nombre = ((body.nombre ?? "").trim() || email.split("@")[0]).slice(0, 100);
  const rol = body.rol === "admin" ? "admin" : "barbero";
  const barberoId = body.barbero_id || null;

  if (
    !email ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !password ||
    password.length < 8 ||
    password.length > 200
  ) {
    return NextResponse.json(
      { error: "Email válido y contraseña (mín. 8 caracteres) son obligatorios." },
      { status: 400 }
    );
  }

  // 3. Crear usuario en Auth (service role)
  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { fetch: supabaseFetch() },
  });

  if (barberoId) {
    const { data: barbero } = await admin
      .schema("barberia")
      .from("barberos")
      .select("id")
      .eq("id", barberoId)
      .eq("organizacion_id", adminOrgId)
      .maybeSingle();
    if (!barbero) {
      return NextResponse.json(
        { error: "El barbero seleccionado no pertenece a tu organización." },
        { status: 400 }
      );
    }
  }

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { nombre },
  });

  if (createError || !created?.user) {
    logServer("warn", "admin.usuario_no_creado", { code: createError?.status, message: createError?.message });
    const raw = createError?.message ?? "";
    const msg = /already|exists|registered/i.test(raw)
      ? "Ya existe un usuario con ese correo."
      : raw || "No se pudo crear el usuario.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  const userId = created.user.id;

  const { error: profileInsertError } = await admin
    .schema("barberia")
    .from("profiles")
    .upsert(
      { id: userId, nombre, rol, barbero_id: barberoId, organizacion_id: adminOrgId, activo: true, master: false },
      { onConflict: "id" }
    );

  if (profileInsertError) {
    logServer("error", "admin.perfil_fallido", { code: profileInsertError.code, message: profileInsertError.message });
    await admin.auth.admin.deleteUser(userId);
    return NextResponse.json(
      { error: "Usuario creado pero falló el perfil: " + profileInsertError.message },
      { status: 400 }
    );
  }

  // membresía (si la tabla existe; ignorar error si no)
  await admin
    .schema("barberia")
    .from("membresias")
    .upsert({ user_id: userId, organizacion_id: adminOrgId, rol }, { onConflict: "user_id,organizacion_id" })
    .then(() => {}, () => {});

  return NextResponse.json({ ok: true, user_id: userId, email, rol });
}
