import type { AppState } from "@/lib/types";
import { fmtMoney, byId } from "@/lib/utils";
import { Banknote, Smartphone, ArrowLeftRight, DollarSign, Check } from "lucide-react";

type Props = {
  state: AppState;
  today: string;
  onPago: (citaId: string) => void;
};

export function CajaView(props: Props) {
  const { state, today, onPago: openPagoModal } = props;
    const pagosHoy = state.pagos.filter((p) => p.fecha?.startsWith(today));
    const ventasHoy = state.ventas.filter((v) => v.fecha.startsWith(today));
    const totalEfec = pagosHoy.filter((p) => p.metodo === "efectivo").reduce((a, p) => a + p.monto, 0) + ventasHoy.filter((v) => v.metodo === "efectivo").reduce((a, v) => a + v.total, 0);
    const totalNequi = pagosHoy.filter((p) => p.metodo === "nequi").reduce((a, p) => a + p.monto, 0) + ventasHoy.filter((v) => v.metodo === "nequi").reduce((a, v) => a + v.total, 0);
    const totalTrans = pagosHoy.filter((p) => p.metodo === "transferencia").reduce((a, p) => a + p.monto, 0) + ventasHoy.filter((v) => v.metodo === "transferencia").reduce((a, v) => a + v.total, 0);
    const total = totalEfec + totalNequi + totalTrans;
    const cerrado = state.cierres.some((c) => c.fecha === today);
    const citasAtendidasSinPago = state.citas.filter((c) => c.fecha === today && c.estado === "atendida" && !state.pagos.find((p) => p.citaId === c.id));

    return (
      <div className="view">
        <div className="grid grid-4" style={{ marginBottom: 20 }}>
          <div className="card stat-card">
            <div className="stat-icon green"><Banknote /></div>
            <div className="stat-label">Efectivo</div>
            <div className="stat-value">{fmtMoney(totalEfec)}</div>
            <div className="stat-hint">Recibido</div>
          </div>
          <div className="card stat-card">
            <div className="stat-icon purple"><Smartphone /></div>
            <div className="stat-label">Nequi</div>
            <div className="stat-value">{fmtMoney(totalNequi)}</div>
            <div className="stat-hint">Recibido</div>
          </div>
          <div className="card stat-card">
            <div className="stat-icon blue"><ArrowLeftRight /></div>
            <div className="stat-label">Transferencia</div>
            <div className="stat-value">{fmtMoney(totalTrans)}</div>
            <div className="stat-hint">Recibido</div>
          </div>
          <div className="card stat-card">
            <div className="stat-icon pink"><DollarSign /></div>
            <div className="stat-label">Total del día</div>
            <div className="stat-value">{fmtMoney(total)}</div>
            <div className="stat-hint">{cerrado ? "Caja cerrada" : "Aún abierta"}</div>
          </div>
        </div>

        {citasAtendidasSinPago.length > 0 && (
          <div className="card" style={{ marginBottom: 20, borderColor: "rgba(245,158,11,0.3)" }}>
            <h2 style={{ fontSize: 15, fontWeight: 800, marginBottom: 12, color: "#fbbf24" }}>
              {citasAtendidasSinPago.length} cita{citasAtendidasSinPago.length !== 1 ? "s" : ""} atendida{citasAtendidasSinPago.length !== 1 ? "s" : ""} sin cobrar
            </h2>
            {citasAtendidasSinPago.map((c) => {
              const cli = byId(state.clientes, c.clienteId);
              const svc = byId(state.servicios, c.servicioId);
              return (
                <div key={c.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 0", borderTop: "1px solid var(--border)" }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>{cli?.nombre}</div>
                    <div style={{ fontSize: 12, color: "var(--text-3)" }}>{svc?.nombre} · {c.hora}</div>
                  </div>
                  <button className="btn btn-primary btn-sm" onClick={() => openPagoModal(c.id)}><Check  /> Cobrar {fmtMoney(svc?.precio || 0)}</button>
                </div>
              );
            })}
          </div>
        )}

        <div className="table-wrap">
          <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 style={{ fontSize: 15, fontWeight: 800 }}>Movimientos de hoy</h2>
            <span style={{ fontSize: 12, color: "var(--text-3)" }}>{pagosHoy.length + ventasHoy.length} movimiento{(pagosHoy.length + ventasHoy.length) !== 1 ? "s" : ""} · {ventasHoy.length} venta{ventasHoy.length !== 1 ? "s" : ""} de productos</span>
          </div>
          <table>
            <thead><tr><th>Hora</th><th>Tipo</th><th>Detalle</th><th>Método</th><th style={{ textAlign: "right" }}>Monto</th></tr></thead>
            <tbody>
              {pagosHoy.length + ventasHoy.length ? (
                <>
                  {pagosHoy.map((p) => {
                    const cita = byId(state.citas, p.citaId);
                    const cli = cita ? byId(state.clientes, cita.clienteId) : null;
                    const svc = cita ? byId(state.servicios, cita.servicioId) : null;
                    return (
                      <tr key={p.id}>
                        <td style={{ color: "var(--text-3)" }}>{new Date(p.fecha).toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" })}</td>
                        <td><span className="badge confirmada">Servicio</span></td>
                        <td style={{ fontWeight: 600 }}>{cli?.nombre || "—"} <span style={{ color: "var(--text-3)", fontWeight: 400 }}>· {svc?.nombre || ""}</span></td>
                        <td><span className="badge confirmada">{p.metodo}</span></td>
                        <td style={{ textAlign: "right", fontWeight: 700 }}>{fmtMoney(p.monto)}</td>
                      </tr>
                    );
                  })}
                  {ventasHoy.map((v) => {
                    const cli = v.clienteId ? byId(state.clientes, v.clienteId) : null;
                    const items = v.items.map((it) => { const prod = byId(state.productos, it.productoId); return `${prod?.nombre || "Producto"} ×${it.cantidad}`; }).join(", ");
                    return (
                      <tr key={v.id}>
                        <td style={{ color: "var(--text-3)" }}>{new Date(v.fecha).toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" })}</td>
                        <td><span className="badge atendida">Producto</span></td>
                        <td style={{ fontWeight: 600 }}>{cli?.nombre || "Mostrador"} <span style={{ color: "var(--text-3)", fontWeight: 400 }}>· {items}</span></td>
                        <td><span className="badge confirmada">{v.metodo}</span></td>
                        <td style={{ textAlign: "right", fontWeight: 700 }}>{fmtMoney(v.total)}</td>
                      </tr>
                    );
                  })}
                </>
              ) : (
                <tr><td colSpan={5}><div className="empty"><h2>Sin movimientos</h2><p>Servicios y productos aparecerán aquí</p></div></td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
}
