import { useEffect, useState } from "react";
import { AlertTriangle, Check, Plus, Trash2, X } from "lucide-react";
import type { ModalBaseProps } from "./types";
import { byId, errMsg, fmtMoney, hasOverlap, toHHMM, toMin } from "@/lib/utils";
import { createCita, deleteCita as apiDeleteCita, updateCita } from "@/lib/data";

type Props = ModalBaseProps & {
  editId: string | null;
  preselectBarbero: string | null;
  preselectFecha: string;
  preselectHora: string | null;
};

export function CitaModal({ state, reload, closeModal, toast, editId, preselectBarbero, preselectFecha, preselectHora }: Props) {
    const isEdit = !!editId;
    const cita = editId ? byId(state.citas, editId) : null;
    const clientesOpts = state.clientes;
    const barberosOpts = state.barberos;
    const serviciosOpts = state.servicios;

      const [clienteId, setClienteId] = useState(cita ? (cita.clienteId || "") : (state.clientes[0]?.id || ""));
      const [barberoId, setBarberoId] = useState(cita?.barberoId || preselectBarbero || state.barberos[0]?.id || "");
      const [servicioId, setServicioId] = useState(cita?.servicioId || state.servicios[0]?.id || "");
      const [fecha, setFecha] = useState(cita?.fecha || preselectFecha);
      const [hora, setHora] = useState(cita?.hora || preselectHora || "10:00");
      const [estado, setEstado] = useState(cita?.estado || "pendiente");
      const [overlap, setOverlap] = useState(false);

      const svc = byId(state.servicios, servicioId);
      const validate = () => {
        if (!svc || !hora || !fecha) return;
        const startMin = toMin(hora);
        const endMin = startMin + (svc?.duracion || 0);
        const horaFin = toHHMM(endMin);
        const o = hasOverlap(state.citas, barberoId, fecha, hora, horaFin, editId);
        setOverlap(o);
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
      useEffect(() => { validate(); }, [barberoId, servicioId, fecha, hora]);

      const save = async () => {
        if (!svc) return;
        if (!barberoId || !servicioId) {
          toast("Faltan datos de la cita", "error");
          return;
        }
        const startMin = toMin(hora);
        const horaFin = toHHMM(startMin + svc.duracion);
        if (hasOverlap(state.citas, barberoId, fecha, hora, horaFin, editId)) {
          toast("Este horario ya está ocupado", "error");
          return;
        }
        try {
          const input = { clienteId: clienteId || null, barberoId, servicioId, fecha, hora, horaFin, estado };
          if (editId) {
            await updateCita(editId, input);
            toast("Cita actualizada", "success");
          } else {
            await createCita(input);
            toast("Cita creada", "success");
          }
          await reload(true);
          closeModal();
        } catch (e) {
          toast(errMsg(e), "error");
        }
      };

      const del = async () => {
        if (!editId || !confirm("¿Eliminar esta cita?")) return;
        try {
          await apiDeleteCita(editId);
          await reload(true);
          closeModal();
          toast("Cita eliminada", "info");
        } catch (e) {
          toast(errMsg(e), "error");
        }
      };

      return (
        <>
          <div className="modal-header">
            <div>
              <h2 id="modal-title" className="modal-title">{isEdit ? "Editar cita" : "Nueva cita"}</h2>
              <div className="modal-sub">{isEdit ? "Modifica los detalles" : "Agenda un nuevo turno"}</div>
            </div>
            <button type="button" className="modal-close" aria-label="Cerrar" onClick={closeModal}><X  /></button>
          </div>
          <div className="modal-body">
            <div className="field">
              <label htmlFor="modal-field-1">Cliente</label>
              <select id="modal-field-1" value={clienteId} onChange={(e) => setClienteId(e.target.value)}>
                <option value="">Sin cliente / mostrador</option>
                {clientesOpts.map((c) => <option key={c.id} value={c.id}>{c.nombre} — {c.telefono}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="modal-field-2">Barbero</label>
              <select id="modal-field-2" value={barberoId} onChange={(e) => setBarberoId(e.target.value)}>
                {barberosOpts.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="modal-field-3">Servicio</label>
              <select id="modal-field-3" value={servicioId} onChange={(e) => setServicioId(e.target.value)}>
                {serviciosOpts.map((s) => <option key={s.id} value={s.id}>{s.nombre} — {fmtMoney(s.precio)} ({s.duracion}min)</option>)}
              </select>
            </div>
            <div className="field-row">
              <div className="field">
                <label htmlFor="modal-field-4">Fecha</label>
                <input id="modal-field-4" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="modal-field-5">Hora inicio</label>
                <input id="modal-field-5" type="time" value={hora} step={900} onChange={(e) => setHora(e.target.value)} />
              </div>
            </div>
            <div className="field">
              <label htmlFor="modal-field-6">Estado</label>
              <select id="modal-field-6" value={estado} onChange={(e) => setEstado(e.target.value)}>
                <option value="pendiente">Pendiente</option>
                <option value="confirmada">Confirmada</option>
                <option value="atendida">Atendida</option>
                <option value="no_show">No-show</option>
                <option value="cancelada">Cancelada</option>
              </select>
            </div>
            <div className={"error-text" + (overlap ? " show" : "")}><AlertTriangle /> Este horario ya está ocupado para este barbero.</div>
          </div>
          <div className="modal-footer">
            {isEdit && <button className="btn btn-danger btn-sm u1yc30xs" onClick={del} ><Trash2 /> Eliminar</button>}
            <button className="btn btn-ghost" onClick={closeModal}><X  /> Cancelar</button>
            <button className={"btn btn-primary" + (overlap ? " btn-overlap-disabled" : "")} onClick={save} disabled={overlap}>{isEdit ? <><Check  /> Guardar cambios</> : <><Plus  /> Crear cita</>}</button>
          </div>
        </>
      );
}
