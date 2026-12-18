import { useState } from "react";
import { AlertTriangle, Check, X } from "lucide-react";
import type { ModalBaseProps } from "./types";
import { byId, errMsg, fmtMoney } from "@/lib/utils";
import { crearVenta } from "@/lib/data";

type Props = ModalBaseProps & {
  presetClienteId?: string | null;
  presetBarberoId?: string | null;
  presetCitaId?: string | null;
};

export function VentaModal({ state, reload, closeModal, toast, presetClienteId = null, presetBarberoId = null, presetCitaId = null }: Props) {
    const activos = state.productos.filter((p) => p.activo);
      const [clienteId, setClienteId] = useState(presetClienteId || "");
      const [barberoId, setBarberoId] = useState(presetBarberoId || "");
      const [metodo, setMetodo] = useState("efectivo");
      const [cart, setCart] = useState<Record<string, number>>({});
      const total = Object.entries(cart).reduce((acc, [pid, qty]) => {
        const prod = byId(state.productos, pid);
        return acc + (prod ? prod.precio * qty : 0);
      }, 0);
      const sinStock = Object.entries(cart).some(([pid, qty]) => {
        const prod = byId(state.productos, pid);
        return prod ? qty > prod.stock : false;
      });
      const addQty = (pid: string, delta: number) => setCart((c) => {
        const next = Math.max(0, (c[pid] || 0) + delta);
        const copy = { ...c };
        if (next === 0) delete copy[pid]; else copy[pid] = next;
        return copy;
      });
      const save = async () => {
        const items = Object.entries(cart).map(([productoId, cantidad]) => {
          const prod = byId(state.productos, productoId)!;
          return { productoId, cantidad, precioUnitario: prod.precio };
        }).filter((i) => i.cantidad > 0);
        if (!items.length) { toast("Agrega al menos un producto", "error"); return; }
        if (items.some((i) => { const prod = byId(state.productos, i.productoId)!; return i.cantidad > prod.stock; })) {
          toast("Stock insuficiente para un producto", "error"); return;
        }
        try {
          await crearVenta({
            items: items.map((i) => ({ productoId: i.productoId, cantidad: i.cantidad })),
            metodo,
            clienteId: clienteId || null,
            barberoId: barberoId || null,
            citaId: presetCitaId,
          });
          await reload(true);
          closeModal();
          toast("Venta registrada: " + fmtMoney(total), "success");
        } catch (e) {
          toast(errMsg(e), "error");
        }
      };
      return (
        <>
          <div className="modal-header">
            <div>
              <h2 id="modal-title" className="modal-title">Nueva venta de producto</h2>
              <div className="modal-sub">Se descuenta del inventario y suma a caja</div>
            </div>
            <button type="button" className="modal-close" aria-label="Cerrar" onClick={closeModal}><X /></button>
          </div>
          <div className="modal-body">
            {activos.length === 0 ? (
              <div className="empty" style={{ padding: 20 }}><p>No hay productos activos. Crea uno primero.</p></div>
            ) : (
              <>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {activos.map((prod) => {
                    const qty = cart[prod.id] || 0;
                    return (
                      <div key={prod.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", background: "var(--surface-2)", borderRadius: 10 }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{prod.nombre}</div>
                          <div style={{ fontSize: 12, color: "var(--text-3)" }}>{fmtMoney(prod.precio)} · Stock {prod.stock}{prod.stock <= 5 ? " · Bajo" : ""}</div>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <button className="btn btn-ghost btn-icon btn-sm" onClick={() => addQty(prod.id, -1)} disabled={!qty} aria-label="Quitar">−</button>
                          <span style={{ minWidth: 18, textAlign: "center", fontWeight: 700 }}>{qty}</span>
                          <button className="btn btn-ghost btn-icon btn-sm" onClick={() => addQty(prod.id, 1)} disabled={qty >= prod.stock} aria-label="Agregar">+</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="field-row">
                  <div className="field">
                    <label htmlFor="modal-field-41">Cliente (opcional)</label>
                    <select id="modal-field-41" value={clienteId} onChange={(e) => setClienteId(e.target.value)}>
                      <option value="">Sin cliente</option>
                      {state.clientes.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="modal-field-42">Barbero (opcional)</label>
                    <select id="modal-field-42" value={barberoId} onChange={(e) => setBarberoId(e.target.value)}>
                      <option value="">Sin barbero</option>
                      {state.barberos.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
                    </select>
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="modal-field-43">Método de pago</label>
                  <select id="modal-field-43" value={metodo} onChange={(e) => setMetodo(e.target.value)}>
                    <option value="efectivo">Efectivo</option>
                    <option value="nequi">Nequi</option>
                    <option value="transferencia">Transferencia</option>
                  </select>
                </div>
                {sinStock && <div className="error-text show"><AlertTriangle /> Stock insuficiente para un producto.</div>}
                <div style={{ display: "flex", justifyContent: "space-between", padding: 12, background: "var(--surface-2)", borderRadius: 10 }}>
                  <span style={{ fontWeight: 700 }}>Total</span>
                  <span style={{ fontWeight: 800, fontSize: 18 }}>{fmtMoney(total)}</span>
                </div>
              </>
            )}
          </div>
          <div className="modal-footer">
            <button className="btn btn-ghost" onClick={closeModal}><X /> Cancelar</button>
            {activos.length > 0 && <button className="btn btn-success" onClick={save} disabled={!Object.keys(cart).length || sinStock}><Check /> Cobrar {fmtMoney(total)}</button>}
          </div>
        </>
      );
}
