import { useState } from "react";
import { X } from "lucide-react";
import type { Organizacion } from "@/lib/types";
import { errMsg } from "@/lib/utils";
import { getSupabase } from "@/lib/supabase/client";

type Props = {
  org: Organizacion;
  reload: (silent?: boolean) => Promise<void>;
  closeModal: () => void;
  toast: (msg: string, type?: "success" | "error" | "info") => void;
};

export function OrgModal({ org, reload, closeModal, toast }: Props) {
      const [nombre, setNombre] = useState(org.nombre);
      const [telefono, setTelefono] = useState("");
      const [direccion, setDireccion] = useState("");
      const [saving, setSaving] = useState(false);
      const save = async () => {
        const n = nombre.trim();
        if (!n) { toast("Nombre obligatorio", "error"); return; }
        setSaving(true);
        try {
          const { error } = await getSupabase()
            .from("organizaciones")
            .update({ nombre: n, telefono: telefono.trim() || null, direccion: direccion.trim() || null })
            .eq("id", org.id);
          if (error) throw new Error(error.message);
          await reload(true);
          closeModal();
          toast("Barbería actualizada", "success");
        } catch (e) {
          toast(errMsg(e), "error");
        } finally {
          setSaving(false);
        }
      };
      return (
        <>
          <div className="modal-header">
            <div>
              <h2 id="modal-title" className="modal-title">Editar barbería</h2>
              <div className="modal-sub">Datos de tu organización</div>
            </div>
            <button type="button" className="modal-close" aria-label="Cerrar" onClick={closeModal}><X /></button>
          </div>
          <div className="modal-body">
            <div className="field">
              <label htmlFor="modal-field-24">Nombre</label>
              <input id="modal-field-24" type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="modal-field-25">Teléfono</label>
              <input id="modal-field-25" type="text" value={telefono} onChange={(e) => setTelefono(e.target.value)} placeholder="300 111 2233" />
            </div>
            <div className="field">
              <label htmlFor="modal-field-26">Dirección</label>
              <input id="modal-field-26" type="text" value={direccion} onChange={(e) => setDireccion(e.target.value)} placeholder="Calle 123 #45-67" />
            </div>
          </div>
          <div className="modal-footer">
            <button className="btn btn-ghost" onClick={closeModal}>Cancelar</button>
            <button className="btn btn-primary" onClick={save} disabled={saving}>
              {saving ? "Guardando..." : "Guardar"}
            </button>
          </div>
        </>
      );
}
