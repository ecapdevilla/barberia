import { useState } from "react";
import { Check, X } from "lucide-react";
import type { ModalBaseProps } from "./types";
import { byId, errMsg, fmtMoney } from "@/lib/utils";
import { registrarPago } from "@/lib/data";

type Props = ModalBaseProps & { citaId: string };

export function PagoModal({ state, reload, closeModal, toast, citaId }: Props) {
    const c = byId(state.citas, citaId)!;
    const svc = byId(state.servicios, c.servicioId)!;
    const cli = c.clienteId ? byId(state.clientes, c.clienteId) : null;

      const [monto, setMonto] = useState(svc.precio);
      const [metodo, setMetodo] = useState("efectivo");
      const save = async () => {
        if (!monto || monto <= 0) { toast("Monto inválido", "error"); return; }
        try {
          await registrarPago({ citaId, monto, metodo });
          await reload(true);
          closeModal();
          toast("Pago registrado: " + fmtMoney(monto), "success");
        } catch (e) {
          toast(errMsg(e), "error");
        }
      };
      return (
        <>
          <div className="modal-header">
            <div>
              <h2 id="modal-title" className="modal-title">Registrar pago</h2>
              <div className="modal-sub">{cli?.nombre || "Cliente de mostrador"} · {svc.nombre}</div>
            </div>
            <button type="button" className="modal-close" aria-label="Cerrar" onClick={closeModal}><X  /></button>
          </div>
          <div className="modal-body">
            <div className="field">
              <label htmlFor="modal-field-27">Monto</label>
              <input id="modal-field-27" type="number" value={monto} min={0} onChange={(e) => setMonto(Number(e.target.value))} />
            </div>
            <div className="field">
              <label htmlFor="modal-field-28">Método de pago</label>
              <select id="modal-field-28" value={metodo} onChange={(e) => setMetodo(e.target.value)}>
                <option value="efectivo">Efectivo</option>
                <option value="nequi">Nequi</option>
                <option value="transferencia">Transferencia</option>
              </select>
            </div>
          </div>
          <div className="modal-footer">
            <button className="btn btn-ghost" onClick={closeModal}><X  /> Cancelar</button>
            <button className="btn btn-success" onClick={save}><Check  /> Cobrar</button>
          </div>
        </>
      );
}
