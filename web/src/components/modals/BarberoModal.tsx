import { useState } from "react";
import { Check, Trash2, X } from "lucide-react";
import type { ModalBaseProps } from "./types";
import { byId, errMsg } from "@/lib/utils";
import { createBarbero, deleteBarbero, updateBarbero } from "@/lib/data";

type Props = ModalBaseProps & {
  id: string | null;
};

export function BarberoModal({ state, reload, closeModal, toast, id }: Props) {
    const b = id ? byId(state.barberos, id) : null;
      const [nombre, setNombre] = useState(b?.nombre || "");
      const [color, setColor] = useState(b?.color || "#8b5cf6");
      const [telefono, setTelefono] = useState(b?.telefono || "");
      const [comision, setComision] = useState(b?.comisionPct ?? 50);
      const [activo, setActivo] = useState(b?.activo ?? true);
      const save = async () => {
        const n = nombre.trim();
        if (!n) { toast("Nombre obligatorio", "error"); return; }
        try {
          if (id) {
            await updateBarbero(id, { nombre: n, color, telefono: telefono.trim(), comisionPct: comision, activo });
            toast("Barbero actualizado", "success");
          } else {
            await createBarbero({ nombre: n, color, telefono: telefono.trim(), comisionPct: comision });
            toast("Barbero creado", "success");
          }
          await reload(true);
          closeModal();
        } catch (e) {
          toast(errMsg(e), "error");
        }
      };
      const del = async () => {
        if (!id || !confirm("Eliminar este barbero?")) return;
        try {
          await deleteBarbero(id);
          await reload(true);
          closeModal();
          toast("Barbero eliminado", "info");
        } catch (e) {
          toast(errMsg(e), "error");
        }
      };
      return (
        <>
          <div className="modal-header">
            <div>
              <h2 id="modal-title" className="modal-title">{b ? "Editar barbero" : "Nuevo barbero"}</h2>
              <div className="modal-sub">Define nombre, color y comision</div>
            </div>
            <button type="button" className="modal-close" aria-label="Cerrar" onClick={closeModal}><X /></button>
          </div>
          <div className="modal-body">
            <div className="field">
              <label htmlFor="modal-field-11">Nombre</label>
              <input id="modal-field-11" type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej: Carlos Ruiz" />
            </div>
            <div className="field-row">
              <div className="field">
                <label htmlFor="modal-field-12">Color</label>
                <input id="modal-field-12" type="color" value={color} onChange={(e) => setColor(e.target.value)} style={{ height: 40, padding: 4 }} />
              </div>
              <div className="field">
                <label htmlFor="modal-field-13">Telefono</label>
                <input id="modal-field-13" type="text" value={telefono} onChange={(e) => setTelefono(e.target.value)} placeholder="300 111 2233" />
              </div>
            </div>
            <div className="field-row">
              <div className="field">
                <label htmlFor="modal-field-14">Comision (%)</label>
                <input id="modal-field-14" type="number" min={0} max={100} value={comision} onChange={(e) => setComision(Number(e.target.value))} />
              </div>
              {b && (
                <div className="field">
                  <label htmlFor="modal-field-15">Activo</label>
                  <select id="modal-field-15" value={activo ? "1" : "0"} onChange={(e) => setActivo(e.target.value === "1")}>
                    <option value="1">Activo</option>
                    <option value="0">Inactivo</option>
                  </select>
                </div>
              )}
            </div>
          </div>
          <div className="modal-footer">
            {b && <button className="btn btn-danger" onClick={del} style={{ marginRight: "auto" }}><Trash2 /> Eliminar</button>}
            <button className="btn btn-ghost" onClick={closeModal}>Cancelar</button>
            <button className="btn btn-primary" onClick={save}><Check /> Guardar</button>
          </div>
        </>
      );
}
