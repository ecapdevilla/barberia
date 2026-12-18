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
        <div className="card u1tois7g" >
          <div className="uwdb6l7">
            <div className="field u1jmxxhq" >
              <label htmlFor="reportes-desde" className="ugg71w7">Desde</label>
              <input id="reportes-desde" type="date" value={desde} onChange={(e) => setReportesDesde(e.target.value)} className="ujt95rl" />
            </div>
            <div className="field u1jmxxhq" >
              <label htmlFor="reportes-hasta" className="ugg71w7">Hasta</label>
              <input id="reportes-hasta" type="date" value={hasta} onChange={(e) => setReportesHasta(e.target.value)} className="ujt95rl" />
            </div>
            <div className="field u1jmxxhq" >
              <label htmlFor="reportes-barbero" className="ugg71w7">Barbero</label>
              <select id="reportes-barbero" value={reportesBarbero} onChange={(e) => setReportesBarbero(e.target.value)} className="ujt95rl">
                <option value="">Todos</option>
                {state.barberos.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
              </select>
            </div>
            <div className="field u1jmxxhq" >
              <label htmlFor="reportes-metodo" className="ugg71w7">Metodo</label>
              <select id="reportes-metodo" value={reportesMetodo} onChange={(e) => setReportesMetodo(e.target.value)} className="ujt95rl">
                <option value="">Todos</option>
                <option value="efectivo">Efectivo</option>
                <option value="nequi">Nequi</option>
                <option value="transferencia">Transferencia</option>
              </select>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => { setReportesDesde(""); setReportesHasta(""); setReportesBarbero(""); setReportesMetodo(""); }}>Limpiar</button>
          </div>
        </div>

        <div className="grid grid-3 u5a1hc4" >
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

        <div className="card u5a1hc4" >
          <h2 className="u7kqhv3">Ingresos por dia</h2>
          <div className="bar-chart">
            {days.map((d, i) => {
              const h = (ingresosPorDia[i] / maxIngreso) * 100;
              return (
                <div key={d} className="bar-item">
                  <div className="uvvc53s">
                    <div className="bar" ref={(el) => { if (el) el.style.height = Math.max(h, 2) + "%"; }} title={fmtMoney(ingresosPorDia[i])} />
                  </div>
                  <div className="bar-label">{fmtDateShort(d)}</div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid grid-2 u5a1hc4" >
          <div className="card">
            <h2 className="uq9aw0y">Ingresos por barbero</h2>
            {porBarbero.map((x) => (
              <div key={x.barbero.id} className="u7bzhch">
                <div className="u1t17xna">
                  <span className="u6eja1f">{x.barbero.nombre}</span>
                  <span className="uagih5i">{fmtMoney(x.total)} · {x.citas} citas</span>
                </div>
                <div className="u1tsgujh">
                  <div className="dyn-bar" ref={(el) => { if (el) { el.style.width = (x.total / maxBarbero) * 100 + "%"; el.style.background = x.barbero.color; } }} />
                </div>
              </div>
            ))}
            {porBarbero.length === 0 && <div className="ub9kc4h">Sin datos</div>}
          </div>
          <div className="card">
            <h2 className="uq9aw0y">Metodos de pago</h2>
            {metodoEntries.map(([metodo, monto]) => (
              <div key={metodo} className="u7bzhch">
                <div className="u1t17xna">
                  <span className="u1chswfl">{metodo}</span>
                  <span className="uagih5i">{fmtMoney(monto)}</span>
                </div>
                <div className="u1tsgujh">
                  <div className="dyn-bar grad-purple" ref={(el) => { if (el) el.style.width = (monto / maxMetodo) * 100 + "%"; }} />
                </div>
              </div>
            ))}
            {metodoEntries.length === 0 && <div className="ub9kc4h">Sin pagos en el periodo</div>}
          </div>
        </div>

        <div className="grid grid-2 u5a1hc4" >
          <div className="card">
            <h2 className="uq9aw0y">Servicios mas solicitados</h2>
            {porServicio.map((x) => (
              <div key={x.servicio.id} className="u7bzhch">
                <div className="u1t17xna">
                  <span className="u6eja1f">{x.servicio.nombre}</span>
                  <span className="uagih5i">{x.count}</span>
                </div>
                <div className="u1tsgujh">
                  <div className="dyn-bar grad-accent" ref={(el) => { if (el) el.style.width = (x.count / maxServ) * 100 + "%"; }} />
                </div>
              </div>
            ))}
            {porServicio.every((x) => x.count === 0) && <div className="ub9kc4h">Sin servicios</div>}
          </div>
          <div className="card">
            <h2 className="uq9aw0y">Productos mas vendidos</h2>
            {porProducto.map((x) => (
              <div key={x.producto.id} className="u7bzhch">
                <div className="u1t17xna">
                  <span className="u6eja1f">{x.producto.nombre}</span>
                  <span className="uagih5i">{x.count} u.</span>
                </div>
                <div className="u1tsgujh">
                  <div className="dyn-bar grad-green-blue" ref={(el) => { if (el) el.style.width = (x.count / maxProd) * 100 + "%"; }} />
                </div>
              </div>
            ))}
            {porProducto.every((x) => x.count === 0) && <div className="ub9kc4h">Sin ventas de productos</div>}
          </div>
        </div>
      </div>
    );
}
