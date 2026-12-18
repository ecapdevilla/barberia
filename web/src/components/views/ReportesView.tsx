import type { AppState } from "@/lib/types";
import { todayStr, fmtMoney, fmtDateShort, byId } from "@/lib/utils";
import { DollarSign, Calendar, Clock } from "lucide-react";

type Props = {
  state: AppState;
  reportesDesde: string;
  reportesHasta: string;
  reportesBarbero: string;
  reportesMetodo: string;
  setReportesDesde: (v: string) => void;
  setReportesHasta: (v: string) => void;
  setReportesBarbero: (v: string) => void;
  setReportesMetodo: (v: string) => void;
};

export function ReportesView(props: Props) {
  const { state, reportesDesde, reportesHasta, reportesBarbero, reportesMetodo, setReportesDesde, setReportesHasta, setReportesBarbero, setReportesMetodo } = props;
    const hoy = todayStr();
    const desde = reportesDesde || (() => { const d = new Date(); d.setDate(d.getDate() - 6); return d.toISOString().split("T")[0]; })();
    const hasta = reportesHasta || hoy;

    const inRange = (fecha: string) => fecha >= desde && fecha <= hasta;

    const pagosF = state.pagos.filter((p) => inRange(p.fecha.split("T")[0]) && (!reportesBarbero || byId(state.citas, p.citaId)?.barberoId === reportesBarbero) && (!reportesMetodo || p.metodo === reportesMetodo));
    const ventasF = state.ventas.filter((v) => inRange(v.fecha.split("T")[0]) && (!reportesBarbero || v.barberoId === reportesBarbero) && (!reportesMetodo || v.metodo === reportesMetodo));
    const citasF = state.citas.filter((c) => inRange(c.fecha) && (!reportesBarbero || c.barberoId === reportesBarbero));

    const days: string[] = [];
    const d0 = new Date(desde + "T12:00:00");
    const d1 = new Date(hasta + "T12:00:00");
    const totalDias = Math.round((d1.getTime() - d0.getTime()) / 86400000) + 1;
    const mostrar = Math.min(totalDias, 30);
    const inicio = new Date(d1);
    inicio.setDate(inicio.getDate() - (mostrar - 1));
    for (let i = 0; i < mostrar; i++) {
      const d = new Date(inicio);
      d.setDate(d.getDate() + i);
      days.push(d.toISOString().split("T")[0]);
    }

    const ingresosPorDia = days.map((d) => pagosF.filter((p) => p.fecha?.startsWith(d)).reduce((a, p) => a + p.monto, 0) + ventasF.filter((v) => v.fecha.startsWith(d)).reduce((a, v) => a + v.total, 0));
    const maxIngreso = Math.max(...ingresosPorDia, 1);
    const totalPeriodo = ingresosPorDia.reduce((a, b) => a + b, 0);
    const totalPagosCount = pagosF.length + ventasF.length;
    const totalMonto = pagosF.reduce((a, p) => a + p.monto, 0) + ventasF.reduce((a, v) => a + v.total, 0);
    const ticketProm = totalPagosCount ? Math.round(totalMonto / totalPagosCount) : 0;

    const porBarbero = state.barberos.map((b) => ({
      barbero: b,
      total: pagosF.filter((p) => byId(state.citas, p.citaId)?.barberoId === b.id).reduce((a, p) => a + p.monto, 0) + ventasF.filter((v) => v.barberoId === b.id).reduce((a, v) => a + v.total, 0),
      citas: citasF.filter((c) => c.barberoId === b.id && c.estado === "atendida").length,
    })).sort((a, b) => b.total - a.total);
    const maxBarbero = Math.max(...porBarbero.map((x) => x.total), 1);

    const porServicio = state.servicios.map((s) => ({
      servicio: s,
      count: citasF.filter((c) => c.servicioId === s.id && ["atendida", "confirmada"].includes(c.estado)).length,
    })).sort((a, b) => b.count - a.count);
    const maxServ = Math.max(...porServicio.map((x) => x.count), 1);

    const porProducto = state.productos.map((prod) => ({
      producto: prod,
      count: ventasF.reduce((acc, v) => {
        const it = v.items.find((i) => i.productoId === prod.id);
        return acc + (it ? it.cantidad : 0);
      }, 0),
    })).sort((a, b) => b.count - a.count);
    const maxProd = Math.max(...porProducto.map((x) => x.count), 1);

    const metodos: Record<string, number> = {};
    pagosF.forEach((p) => { metodos[p.metodo] = (metodos[p.metodo] || 0) + p.monto; });
    ventasF.forEach((v) => { metodos[v.metodo] = (metodos[v.metodo] || 0) + v.total; });
    const metodoEntries = Object.entries(metodos).sort((a, b) => b[1] - a[1]);
    const maxMetodo = Math.max(...metodoEntries.map((x) => x[1]), 1);

    return (
      <div className="view">
        <div className="card" style={{ marginBottom: 20, padding: 14 }}>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            <div className="field" style={{ margin: 0 }}>
              <label htmlFor="reportes-desde" style={{ fontSize: 11, color: "var(--text-3)" }}>Desde</label>
              <input id="reportes-desde" type="date" value={desde} onChange={(e) => setReportesDesde(e.target.value)} style={{ padding: "6px 8px", borderRadius: 8, background: "var(--surface-2)", border: "1px solid var(--border)", color: "var(--text)", fontSize: 13 }} />
            </div>
            <div className="field" style={{ margin: 0 }}>
              <label htmlFor="reportes-hasta" style={{ fontSize: 11, color: "var(--text-3)" }}>Hasta</label>
              <input id="reportes-hasta" type="date" value={hasta} onChange={(e) => setReportesHasta(e.target.value)} style={{ padding: "6px 8px", borderRadius: 8, background: "var(--surface-2)", border: "1px solid var(--border)", color: "var(--text)", fontSize: 13 }} />
            </div>
            <div className="field" style={{ margin: 0 }}>
              <label htmlFor="reportes-barbero" style={{ fontSize: 11, color: "var(--text-3)" }}>Barbero</label>
              <select id="reportes-barbero" value={reportesBarbero} onChange={(e) => setReportesBarbero(e.target.value)} style={{ padding: "6px 8px", borderRadius: 8, background: "var(--surface-2)", border: "1px solid var(--border)", color: "var(--text)", fontSize: 13 }}>
                <option value="">Todos</option>
                {state.barberos.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
              </select>
            </div>
            <div className="field" style={{ margin: 0 }}>
              <label htmlFor="reportes-metodo" style={{ fontSize: 11, color: "var(--text-3)" }}>Metodo</label>
              <select id="reportes-metodo" value={reportesMetodo} onChange={(e) => setReportesMetodo(e.target.value)} style={{ padding: "6px 8px", borderRadius: 8, background: "var(--surface-2)", border: "1px solid var(--border)", color: "var(--text)", fontSize: 13 }}>
                <option value="">Todos</option>
                <option value="efectivo">Efectivo</option>
                <option value="nequi">Nequi</option>
                <option value="transferencia">Transferencia</option>
              </select>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => { setReportesDesde(""); setReportesHasta(""); setReportesBarbero(""); setReportesMetodo(""); }}>Limpiar</button>
          </div>
        </div>

        <div className="grid grid-3" style={{ marginBottom: 20 }}>
          <div className="card stat-card">
            <div className="stat-icon green"><DollarSign /></div>
            <div className="stat-label">Ingresos del periodo</div>
            <div className="stat-value">{fmtMoney(totalPeriodo)}</div>
            <div className="stat-hint">{desde} a {hasta}</div>
          </div>
          <div className="card stat-card">
            <div className="stat-icon purple"><Calendar /></div>
            <div className="stat-label">Citas atendidas</div>
            <div className="stat-value">{citasF.filter((c) => c.estado === "atendida").length}</div>
            <div className="stat-hint">En el periodo</div>
          </div>
          <div className="card stat-card">
            <div className="stat-icon blue"><Clock /></div>
            <div className="stat-label">Ticket promedio</div>
            <div className="stat-value">{fmtMoney(ticketProm)}</div>
            <div className="stat-hint">Servicios + productos</div>
          </div>
        </div>

        <div className="card" style={{ marginBottom: 20 }}>
          <h2 style={{ fontSize: 15, fontWeight: 800, marginBottom: 4 }}>Ingresos por dia</h2>
          <div className="bar-chart">
            {days.map((d, i) => {
              const h = (ingresosPorDia[i] / maxIngreso) * 100;
              return (
                <div key={d} className="bar-item">
                  <div style={{ flex: 1, display: "flex", alignItems: "flex-end", width: "100%" }}>
                    <div className="bar" style={{ height: Math.max(h, 2) + "%" }} title={fmtMoney(ingresosPorDia[i])} />
                  </div>
                  <div className="bar-label">{fmtDateShort(d)}</div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid grid-2" style={{ marginBottom: 20 }}>
          <div className="card">
            <h2 style={{ fontSize: 15, fontWeight: 800, marginBottom: 16 }}>Ingresos por barbero</h2>
            {porBarbero.map((x) => (
              <div key={x.barbero.id} style={{ marginBottom: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{x.barbero.nombre}</span>
                  <span style={{ fontSize: 13, fontWeight: 700 }}>{fmtMoney(x.total)} · {x.citas} citas</span>
                </div>
                <div style={{ height: 8, background: "var(--surface-3)", borderRadius: 4, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: (x.total / maxBarbero) * 100 + "%", background: x.barbero.color, borderRadius: 4, transition: "width 0.5s" }} />
                </div>
              </div>
            ))}
            {porBarbero.length === 0 && <div style={{ fontSize: 13, color: "var(--text-3)" }}>Sin datos</div>}
          </div>
          <div className="card">
            <h2 style={{ fontSize: 15, fontWeight: 800, marginBottom: 16 }}>Metodos de pago</h2>
            {metodoEntries.map(([metodo, monto]) => (
              <div key={metodo} style={{ marginBottom: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                  <span style={{ fontSize: 13, fontWeight: 600, textTransform: "capitalize" }}>{metodo}</span>
                  <span style={{ fontSize: 13, fontWeight: 700 }}>{fmtMoney(monto)}</span>
                </div>
                <div style={{ height: 8, background: "var(--surface-3)", borderRadius: 4, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: (monto / maxMetodo) * 100 + "%", background: "linear-gradient(90deg,#8b5cf6,#ec4899)", borderRadius: 4, transition: "width 0.5s" }} />
                </div>
              </div>
            ))}
            {metodoEntries.length === 0 && <div style={{ fontSize: 13, color: "var(--text-3)" }}>Sin pagos en el periodo</div>}
          </div>
        </div>

        <div className="grid grid-2" style={{ marginBottom: 20 }}>
          <div className="card">
            <h2 style={{ fontSize: 15, fontWeight: 800, marginBottom: 16 }}>Servicios mas solicitados</h2>
            {porServicio.map((x) => (
              <div key={x.servicio.id} style={{ marginBottom: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{x.servicio.nombre}</span>
                  <span style={{ fontSize: 13, fontWeight: 700 }}>{x.count}</span>
                </div>
                <div style={{ height: 8, background: "var(--surface-3)", borderRadius: 4, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: (x.count / maxServ) * 100 + "%", background: "linear-gradient(90deg,var(--accent),var(--accent-3))", borderRadius: 4, transition: "width 0.5s" }} />
                </div>
              </div>
            ))}
            {porServicio.every((x) => x.count === 0) && <div style={{ fontSize: 13, color: "var(--text-3)" }}>Sin servicios</div>}
          </div>
          <div className="card">
            <h2 style={{ fontSize: 15, fontWeight: 800, marginBottom: 16 }}>Productos mas vendidos</h2>
            {porProducto.map((x) => (
              <div key={x.producto.id} style={{ marginBottom: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{x.producto.nombre}</span>
                  <span style={{ fontSize: 13, fontWeight: 700 }}>{x.count} u.</span>
                </div>
                <div style={{ height: 8, background: "var(--surface-3)", borderRadius: 4, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: (x.count / maxProd) * 100 + "%", background: "linear-gradient(90deg,#10b981,#3b82f6)", borderRadius: 4, transition: "width 0.5s" }} />
                </div>
              </div>
            ))}
            {porProducto.every((x) => x.count === 0) && <div style={{ fontSize: 13, color: "var(--text-3)" }}>Sin ventas de productos</div>}
          </div>
        </div>
      </div>
    );
}
