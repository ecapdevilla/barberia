import { useState } from "react";
import { Check, X } from "lucide-react";
import type { ModalBaseProps } from "./types";
import { byId, errMsg, fmtMoney, hasOverlap, toHHMM, toMin, todayStr } from "@/lib/utils";
import { createCita, registrarPago } from "@/lib/data";

export function WalkInModal({ state, reload, closeModal, toast }: ModalBaseProps) {
      const [clienteId, setClienteId] = useState("");
      const [barberoId, setBarberoId] = useState(state.currentUser.barberoId || "");
      const [servicioId, setServicioId] = useState("");
      const [metodo, setMetodo] = useState("efectivo");
      const svc = byId(state.servicios, servicioId);
      const save = async () => {
        if (!barberoId || !servicioId || !svc) {
          toast("Selecciona barbero y servicio", "error");
          return;
        }
        const now = new Date();
        const hh = String(now.getHours()).padStart(2, "0");
        const mm = String(now.getMinutes()).padStart(2, "0");
        const hora = hh + ":" + mm;
        const horaFin = toHHMM(toMin(hora) + svc.duracion);
        const fecha = todayStr();
        if (hasOverlap(state.citas, barberoId, fecha, hora, horaFin)) {
          toast("Este horario ya está ocupado para este barbero", "error");
          return;
        }
        try {
          const citaId = await createCita({
            clienteId: clienteId || null,
            barberoId,
            servicioId,
            fecha,
            hora,
            horaFin,
            estado: "atendida",
          });
          await registrarPago({ citaId, monto: svc.precio, metodo });
          await reload(true);
          closeModal();
          toast("Atención registrada: " + fmtMoney(svc.precio), "success");
        } catch (e) {
          toast(errMsg(e), "error");
        }
      };
      return (
        <>
          <div className="modal-header">
            <div>
              <h2 id="modal-title" className="modal-title">Atención directa (sin cita)</h2>
              <div className="modal-sub">Registra un servicio atendido en el momento y cobra al instante</div>
            </div>
            <button type="button" className="modal-close" aria-label="Cerrar" onClick={closeModal}><X /></button>
          </div>
          <div className="modal-body">
            <div className="field">
              <label htmlFor="modal-field-7">Cliente (opcional)</label>
              <select id="modal-field-7" value={clienteId} onChange={(e) => setClienteId(e.target.value)}>
                <option value="">Sin cliente / mostrador</option>
                {state.clientes.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
              </select>
            </div>
            <div className="field-row">
              <div className="field">
                <label htmlFor="modal-field-8">Barbero</label>
                <select id="modal-field-8" value={barberoId} onChange={(e) => setBarberoId(e.target.value)}>
                  <option value="">Selecciona...</option>
                  {state.barberos.filter((b) => b.activo).map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="modal-field-9">Servicio</label>
                <select id="modal-field-9" value={servicioId} onChange={(e) => setServicioId(e.target.value)}>
                  <option value="">Selecciona...</option>
                  {state.servicios.filter((s) => s.activo).map((s) => <option key={s.id} value={s.id}>{s.nombre} — {fmtMoney(s.precio)}</option>)}
                </select>
              </div>
            </div>
            <div className="field">
              <label htmlFor="modal-field-10">Método de pago</label>
              <select id="modal-field-10" value={metodo} onChange={(e) => setMetodo(e.target.value)}>
                <option value="efectivo">Efectivo</option>
                <option value="nequi">Nequi</option>
                <option value="transferencia">Transferencia</option>
              </select>
            </div>
            {svc && (
              <div className="uopcl6b">
                Total a cobrar: {fmtMoney(svc.precio)}
              </div>
            )}
          </div>
          <div className="modal-footer">
            <button className="btn btn-ghost" onClick={closeModal}>Cancelar</button>
            <button className="btn btn-success" onClick={save} disabled={!barberoId || !servicioId}><Check /> Cobrar</button>
          </div>
        </>
      );
}
