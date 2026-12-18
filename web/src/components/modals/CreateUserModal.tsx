import { useState } from "react";
import { X } from "lucide-react";
import type { AppState } from "@/lib/types";
import { errMsg } from "@/lib/utils";
import { getSupabase } from "@/lib/supabase/client";

type Props = {
  state: AppState;
  closeModal: () => void;
};

export function CreateUserModal({ state, closeModal }: Props) {
      const [email, setEmail] = useState("");
      const [password, setPassword] = useState("");
      const [nombre, setNombre] = useState("");
      const [rol, setRol] = useState("barbero");
      const [barberoId, setBarberoId] = useState("");
      const [saving, setSaving] = useState(false);
      const [msg, setMsg] = useState<string | null>(null);
      const save = async () => {
        if (!email.trim() || password.length < 8) {
          setMsg("Email y contraseña (mín. 8) obligatorios.");
          return;
        }
        setSaving(true);
        setMsg(null);
        try {
          const { data: sessionData } = await getSupabase().auth.getSession();
          const accessToken = sessionData.session?.access_token;
          if (!accessToken) throw new Error("Sesión expirada. Vuelve a iniciar sesión.");
          const res = await fetch("/api/admin/create-user", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: "Bearer " + accessToken,
            },
            body: JSON.stringify({
              email: email.trim(),
              password,
              nombre: nombre.trim(),
              rol,
              barbero_id: barberoId || null,
            }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data?.error || "Error al crear usuario.");
          setMsg("Usuario creado: " + data.email + " (" + data.rol + ").");
          setEmail(""); setPassword(""); setNombre(""); setBarberoId("");
        } catch (e) {
          setMsg(errMsg(e));
        } finally {
          setSaving(false);
        }
      };
      return (
        <>
          <div className="modal-header">
            <div>
              <h2 id="modal-title" className="modal-title">Crear usuario</h2>
              <div className="modal-sub">Crea un usuario Auth + perfil de barbería (requiere service_role en el servidor)</div>
            </div>
            <button type="button" className="modal-close" aria-label="Cerrar" onClick={closeModal}><X /></button>
          </div>
          <div className="modal-body">
            <div className="field">
              <label htmlFor="modal-field-44">Correo</label>
              <input id="modal-field-44" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="usuario@correo.com" />
            </div>
            <div className="field">
              <label htmlFor="modal-field-45">Contraseña (mín. 8)</label>
              <input id="modal-field-45" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••" />
            </div>
            <div className="field">
              <label htmlFor="modal-field-46">Nombre (opcional)</label>
              <input id="modal-field-46" type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej: Juan Pérez" />
            </div>
            <div className="field-row">
              <div className="field">
                <label htmlFor="modal-field-47">Rol</label>
                <select id="modal-field-47" value={rol} onChange={(e) => setRol(e.target.value)}>
                  <option value="barbero">Barbero</option>
                  <option value="admin">Administrador</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="modal-field-48">Vincular a barbero (opcional)</label>
                <select id="modal-field-48" value={barberoId} onChange={(e) => setBarberoId(e.target.value)}>
                  <option value="">Sin vincular</option>
                  {state.barberos.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
                </select>
              </div>
            </div>
            {msg && (
              <div className={msg.startsWith("Usuario creado") ? "auth-user" : "auth-error"} style={{ marginTop: 10 }}>
                {msg}
              </div>
            )}
          </div>
          <div className="modal-footer">
            <button className="btn btn-ghost" onClick={closeModal}>Cerrar</button>
            <button className="btn btn-primary" onClick={save} disabled={saving}>
              {saving ? "Creando..." : "Crear usuario"}
            </button>
          </div>
        </>
      );
}
