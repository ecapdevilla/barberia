import { useState } from "react";
import { Check, Plus, X } from "lucide-react";
import type { ModalBaseProps } from "./types";
import { byId, errMsg } from "@/lib/utils";
import { createServicio, updateServicio } from "@/lib/data";

type Props = ModalBaseProps & {
  id: string | null;
};

export function ServicioModal({ state, reload, closeModal, toast, id }: Props) {
    const s = id ? byId(state.servicios, id) : null;
      const [nombre, setNombre] = useState(s?.nombre || "");
      const [precio, setPrecio] = useState(s?.precio || 25000);
      const [duracion, setDuracion] = useState(s?.duracion || 30);
      const save = async () => {
        const n = nombre.trim();
        if (!n || !precio || !duracion) { toast("Completa todos los campos", "error"); return; }
        try {
          if (id) {
            await updateServicio(id, { nombre: n, precio, duracion });
            toast("Servicio actualizado", "success");
          } else {
            await createServicio({ nombre: n, precio, duracion });
            toast("Servicio creado", "success");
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
              <h2 id="modal-title" className="modal-title">{s ? "Editar servicio" : "Nuevo servicio"}</h2>
              <div className="modal-sub">Define nombre, precio y duración</div>
            </div>
            <button type="button" className="modal-close" aria-label="Cerrar" onClick={closeModal}><X  /></button>
          </div>
          <div className="modal-body">
            <div className="field">
              <label htmlFor="modal-field-34">Nombre del servicio</label>
              <input id="modal-field-34" type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej: Corte clásico" />
            </div>
            <div className="field-row">
              <div className="field">
                <label htmlFor="modal-field-35">Precio (COP)</label>
                <input id="modal-field-35" type="number" value={precio} min={0} step={1000} onChange={(e) => setPrecio(Number(e.target.value))} />
              </div>
              <div className="field">
                <label htmlFor="modal-field-36">Duración (min)</label>
                <input id="modal-field-36" type="number" value={duracion} min={5} step={5} onChange={(e) => setDuracion(Number(e.target.value))} />
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button className="btn btn-ghost" onClick={closeModal}><X  /> Cancelar</button>
            <button className="btn btn-primary" onClick={save}>{s ? <><Check  /> Guardar</> : <><Plus  /> Crear</>}</button>
          </div>
        </>
      );
}
