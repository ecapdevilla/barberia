import { useState } from "react";
import { Check, X } from "lucide-react";
import type { ModalBaseProps } from "./types";
import { errMsg, todayStr } from "@/lib/utils";
import { createGasto } from "@/lib/data";

type Props = ModalBaseProps;

export function GastoModal({ state, reload, closeModal, toast }: Props) {
      const [fecha, setFecha] = useState(todayStr());
      const [concepto, setConcepto] = useState("");
      const [categoria, setCategoria] = useState("operativo");
      const [monto, setMonto] = useState(0);
      const [barberoId, setBarberoId] = useState("");
      const [productoId, setProductoId] = useState("");
      const [cantidad, setCantidad] = useState(1);
      const [notas, setNotas] = useState("");
      const save = async () => {
        const c = concepto.trim();
        if (!c || monto <= 0) { toast("Concepto y monto obligatorios", "error"); return; }
        if (categoria === "inventario" && (!productoId || cantidad <= 0)) {
          toast("Selecciona producto y cantidad", "error"); return;
        }
        try {
          await createGasto({
            fecha,
            concepto: c,
            categoria,
            monto,
            barberoId: barberoId || null,
            productoId: categoria === "inventario" ? productoId : null,
            cantidad: categoria === "inventario" ? cantidad : 0,
            notas: notas.trim(),
          });
          await reload(true);
          closeModal();
          toast("Gasto registrado", "success");
        } catch (e) {
          toast(errMsg(e), "error");
        }
      };
      return (
        <>
          <div className="modal-header">
            <div>
              <h2 id="modal-title" className="modal-title">Nuevo gasto / compra</h2>
              <div className="modal-sub">Registra un gasto operativo o una compra de inventario</div>
            </div>
            <button type="button" className="modal-close" aria-label="Cerrar" onClick={closeModal}><X /></button>
          </div>
          <div className="modal-body">
            <div className="field-row">
              <div className="field">
                <label htmlFor="modal-field-16">Fecha</label>
                <input id="modal-field-16" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="modal-field-17">Categoria</label>
                <select id="modal-field-17" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
                  <option value="operativo">Operativo (renta, servicios, etc.)</option>
                  <option value="inventario">Compra de inventario</option>
                  <option value="liquidacion">Liquidacion de barbero</option>
                  <option value="otro">Otro</option>
                </select>
              </div>
            </div>
            <div className="field">
              <label htmlFor="modal-field-18">Concepto</label>
              <input id="modal-field-18" type="text" value={concepto} onChange={(e) => setConcepto(e.target.value)} placeholder="Ej: Renta del local" />
            </div>
            <div className="field">
              <label htmlFor="modal-field-19">Monto (COP)</label>
              <input id="modal-field-19" type="number" min={0} value={monto} onChange={(e) => setMonto(Number(e.target.value))} />
            </div>
            {categoria === "inventario" && (
              <div className="field-row">
                <div className="field">
                  <label htmlFor="modal-field-20">Producto</label>
                  <select id="modal-field-20" value={productoId} onChange={(e) => setProductoId(e.target.value)}>
                    <option value="">Selecciona...</option>
                    {state.productos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="modal-field-21">Cantidad</label>
                  <input id="modal-field-21" type="number" min={1} value={cantidad} onChange={(e) => setCantidad(Number(e.target.value))} />
                </div>
              </div>
            )}
            <div className="field">
              <label htmlFor="modal-field-22">Barbero (opcional)</label>
              <select id="modal-field-22" value={barberoId} onChange={(e) => setBarberoId(e.target.value)}>
                <option value="">Sin barbero</option>
                {state.barberos.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="modal-field-23">Notas</label>
              <input id="modal-field-23" type="text" value={notas} onChange={(e) => setNotas(e.target.value)} placeholder="Observaciones..." />
            </div>
          </div>
          <div className="modal-footer">
            <button className="btn btn-ghost" onClick={closeModal}>Cancelar</button>
            <button className="btn btn-primary" onClick={save}><Check /> Registrar gasto</button>
          </div>
        </>
      );
}
