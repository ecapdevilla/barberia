import { useState } from "react";
import { Check, Plus, X } from "lucide-react";
import type { ModalBaseProps } from "./types";
import { byId, errMsg } from "@/lib/utils";
import { createCliente, updateCliente } from "@/lib/data";

type Props = ModalBaseProps & {
  id: string | null;
};

export function ClienteModal({ state, reload, closeModal, toast, id }: Props) {
    const c = id ? byId(state.clientes, id) : null;
      const [nombre, setNombre] = useState(c?.nombre || "");
      const [telefono, setTelefono] = useState(c?.telefono || "");
      const [notas, setNotas] = useState(c?.notas || "");
      const save = async () => {
        const n = nombre.trim();
        const t = telefono.trim();
        if (!n || !t) { toast("Nombre y teléfono obligatorios", "error"); return; }
        const dup = state.clientes.find((x) => x.telefono === t && x.id !== id);
        if (dup) { toast("Teléfono ya registrado", "error"); return; }
        try {
          if (id) {
            await updateCliente(id, { nombre: n, telefono: t, notas: notas.trim() });
            toast("Cliente actualizado", "success");
          } else {
            await createCliente({ nombre: n, telefono: t, notas: notas.trim() });
            toast("Cliente creado", "success");
          }
          await reload(true);
          closeModal();
        } catch (e) {
          toast(errMsg(e), "error");
        }
      };
      return (
        <>
          <div className="modal-header">
            <div>
              <h2 id="modal-title" className="modal-title">{c ? "Editar cliente" : "Nuevo cliente"}</h2>
              <div className="modal-sub">Datos de contacto</div>
            </div>
            <button type="button" className="modal-close" aria-label="Cerrar" onClick={closeModal}><X  /></button>
          </div>
          <div className="modal-body">
            <div className="field">
              <label htmlFor="modal-field-31">Nombre completo</label>
              <input id="modal-field-31" type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej: Juan Pérez" />
            </div>
            <div className="field">
              <label htmlFor="modal-field-32">Teléfono</label>
              <input id="modal-field-32" type="tel" value={telefono} onChange={(e) => setTelefono(e.target.value)} placeholder="Ej: 300 123 4567" />
            </div>
            <div className="field">
              <label htmlFor="modal-field-33">Notas</label>
              <textarea id="modal-field-33" rows={2} value={notas} onChange={(e) => setNotas(e.target.value)} placeholder="Preferencias, alergias..." />
            </div>
          </div>
          <div className="modal-footer">
            <button className="btn btn-ghost" onClick={closeModal}><X  /> Cancelar</button>
            <button className="btn btn-primary" onClick={save}>{c ? <><Check  /> Guardar</> : <><Plus  /> Crear</>}</button>
          </div>
        </>
      );
}
