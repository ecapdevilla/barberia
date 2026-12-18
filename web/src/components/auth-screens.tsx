"use client";

import { useState } from "react";
import { Scissors, LogIn, LogOut, AlertTriangle, ShieldAlert, Loader2, Database } from "lucide-react";
import { getSupabase } from "@/lib/supabase/client";

function Brand() {
  return (
    <div className="u12ry7ht">
      <div className="auth-icon ukzjgwk" >
        <Scissors />
      </div>
      <div>
        <h1 className="auth-title">Barbería El Corte</h1>
        <div className="auth-sub">Sistema de gestión</div>
      </div>
    </div>
  );
}

export function LoadingScreen({ label = "Cargando..." }: { label?: string }) {
  return (
    <div className="screen-center" role="main">
      <div className="u3yeiz0">
        <div className="spinner" />
        <div className="uu747vt">{label}</div>
      </div>
    </div>
  );
}

export function ConfigScreen() {
  return (
    <div className="screen-center" role="main">
      <div className="auth-card">
        <div className="auth-icon">
          <Database />
        </div>
        <h1 className="auth-title">Falta configurar Supabase</h1>
        <div className="auth-sub u37zs3a" >
          Crea <code>web/.env.local</code> a partir de <code>.env.local.example</code> y define:
        </div>
        <pre
          className="u1hzn7u4"
        >
          {`NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co\nNEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...`}
        </pre>
        <div className="auth-footer">
          Después reinicia el servidor con <code>npm run dev</code>.
        </div>
      </div>
    </div>
  );
}

export function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Ingresa tu correo y contraseña.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const { error: authError } = await getSupabase().auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (authError) {
        const msg = authError.message.toLowerCase();
        if (msg.includes("invalid login credentials")) {
          setError("Correo o contraseña incorrectos.");
        } else if (msg.includes("email not confirmed")) {
          setError("Debes confirmar tu correo antes de entrar. Revisa tu bandeja.");
        } else {
          setError(authError.message);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo conectar con Supabase.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="screen-center" role="main">
      <form className="auth-card" onSubmit={submit}>
        <Brand />
        <div className="auth-sub">
          Inicia sesión con el usuario que te creó el administrador en Supabase.
        </div>

        {error && (
          <div className="auth-error" role="alert">
            <AlertTriangle />
            <span>{error}</span>
          </div>
        )}

        <div className="auth-form">
          <div className="field">
            <label htmlFor="email">Correo</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@correo.com"
              disabled={loading}
            />
          </div>
          <div className="field">
            <label htmlFor="password">Contraseña</label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              disabled={loading}
            />
          </div>
          <button className="btn btn-primary u1ysugti" type="submit" disabled={loading} >
            {loading ? <Loader2 className="spin-icon" /> : <LogIn />}
            {loading ? "Entrando..." : "Entrar"}
          </button>
        </div>

        <div className="auth-footer">
          ¿Sin acceso? El administrador debe crear tu usuario en
          <br />
          Supabase → Authentication → Users y asignarte un perfil.
          <br />
          <a href="/privacidad">Política de privacidad</a>
        </div>
      </form>
    </div>
  );
}

export function CreateOrgScreen({
  onCreated,
  onSignOut,
}: {
  onCreated: () => void;
  onSignOut: () => void;
}) {
  const [codigo, setCodigo] = useState("");
  const [nombre, setNombre] = useState("");
  const [slug, setSlug] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = nombre.trim();
    const s = slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
    const c = codigo.trim().toUpperCase();
    if (!c || !n || !s) {
      setError("Código, nombre y slug son obligatorios.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const { usarInvitacion } = await import("@/lib/data");
      await usarInvitacion(c, n, s);
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo crear la barbería.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="screen-center" role="main">
      <form className="auth-card" onSubmit={submit}>
        <div className="auth-icon">
          <Scissors />
        </div>
        <h1 className="auth-title">Crea tu barbería</h1>
        <div className="auth-sub u37zs3a" >
          Es tu primera vez. Crea tu organización para empezar a gestionar tu barbería.
        </div>

        {error && (
          <div className="auth-error" role="alert">
            <AlertTriangle />
            <span>{error}</span>
          </div>
        )}

        <div className="auth-form">
          <div className="field">
            <label htmlFor="orgcodigo">Código de invitación</label>
            <input
              id="orgcodigo"
              type="text"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              placeholder="INV-XXXX-XXXX"
              disabled={loading}
            />
          </div>
          <div className="field">
            <label htmlFor="orgnombre">Nombre de la barbería</label>
            <input
              id="orgnombre"
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej: Barbería El Corte"
              disabled={loading}
            />
          </div>
          <div className="field">
            <label htmlFor="orgslug">Slug (identificador único)</label>
            <input
              id="orgslug"
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="ej: el-corte"
              disabled={loading}
            />
          </div>
          <button className="btn btn-primary u1ysugti" type="submit" disabled={loading} >
            {loading ? "Creando..." : "Crear barbería"}
          </button>
        </div>

        <button type="button" className="btn btn-ghost u1qb2i91" onClick={onSignOut} >
          Cerrar sesión
        </button>
      </form>
    </div>
  );
}

export function NoProfileScreen({
  email,
  error,
  onSignOut,
}: {
  email?: string;
  error?: string | null;
  onSignOut: () => void;
}) {
  return (
    <div className="screen-center" role="main">
      <div className="auth-card">
        <div className="auth-icon urom9te" >
          <ShieldAlert />
        </div>
        <h1 className="auth-title">Usuario sin perfil de barbería</h1>
        <div className="auth-sub u37zs3a" >
          Tu sesión existe, pero no tienes una fila activa en <code>barberia.profiles</code>.
          Por seguridad no puedes ver datos hasta que un administrador te asigne rol.
        </div>
        {email && <div className="auth-user">Sesión: {email}</div>}
        {error && (
          <div className="auth-error u2ugh4d" >
            <AlertTriangle />
            <span>{error}</span>
          </div>
        )}
        <pre
          className="u1t71xfe"
        >
          {`insert into barberia.profiles (id, nombre, rol)\nselect id, email, 'admin' from auth.users\nwhere email = '${email ?? "tu@correo.com"}';\n\n-- luego: select * from barberia.profiles;`}
        </pre>
        <button type="button" className="btn btn-ghost u1ecfgbz" onClick={onSignOut} >
          <LogOut /> Cerrar sesión
        </button>
      </div>
    </div>
  );
}
