import type { AppState } from "@/lib/types";
import { fmtMoney, fmtDateShort, byId } from "@/lib/utils";
import { DollarSign, Calendar, Clock, ShoppingBag } from "lucide-react";

type Props = {
  state: AppState;
  analisisPeriodo: "7" | "30" | "all";
  analisisBarbero: string;
  setAnalisisPeriodo: (p: "7" | "30" | "all") => void;
  setAnalisisBarbero: (v: string) => void;
};

export function AnalisisView(props: Props) {
  const { state, analisisPeriodo, analisisBarbero, setAnalisisPeriodo, setAnalisisBarbero } = props;
    const dias = analisisPeriodo === "all" ? 365 : Number(analisisPeriodo);
    const days: string[] = [];
    for (let i = dias - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days.push(d.toISOString().split("T")[0]);
    }
    const inRange = (fecha: string) => days.includes(fecha.split("T")[0]);

    const filtrarBarberoPago = (p: (typeof state.pagos)[number]) => {
      if (!analisisBarbero) return true;
      const c = byId(state.citas, p.citaId);
      return c?.barberoId === analisisBarbero;
    };
    const pagosR = state.pagos.filter((p) => inRange(p.fecha) && filtrarBarberoPago(p));
    const ventasR = state.ventas.filter((v) => inRange(v.fecha) && (!analisisBarbero || v.barberoId === analisisBarbero));
    const citasR = state.citas.filter((c) => inRange(c.fecha) && (!analisisBarbero || c.barberoId === analisisBarbero));

    const totalIngresos = pagosR.reduce((a, p) => a + p.monto, 0) + ventasR.reduce((a, v) => a + v.total, 0);
    const ticketProm = (pagosR.length + ventasR.length) ? Math.round(totalIngresos / (pagosR.length + ventasR.length)) : 0;

    // periodo anterior (misma longitud, desplazado)
    const prevDays: string[] = [];
    for (let i = dias * 2 - 1; i >= dias; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      prevDays.push(d.toISOString().split("T")[0]);
    }
    const inPrev = (fecha: string) => prevDays.includes(fecha.split("T")[0]);
    const prevPagos = state.pagos.filter((p) => inPrev(p.fecha) && filtrarBarberoPago(p));
    const prevVentas = state.ventas.filter((v) => inPrev(v.fecha) && (!analisisBarbero || v.barberoId === analisisBarbero));
    const totalPrev = prevPagos.reduce((a, p) => a + p.monto, 0) + prevVentas.reduce((a, v) => a + v.total, 0);
    const deltaPct = totalPrev > 0 ? Math.round(((totalIngresos - totalPrev) / totalPrev) * 100) : null;
    const citasAtendidas = citasR.filter((c) => c.estado === "atendida").length;

    const porBarbero = state.barberos.map((b) => ({
      barbero: b,
      total: pagosR.filter((p) => {
        const c = byId(state.citas, p.citaId);
        return c?.barberoId === b.id;
      }).reduce((a, p) => a + p.monto, 0) + ventasR.filter((v) => v.barberoId === b.id).reduce((a, v) => a + v.total, 0),
      citas: citasR.filter((c) => c.barberoId === b.id && c.estado === "atendida").length,
    })).sort((a, b) => b.total - a.total);
    const maxBarbero = Math.max(...porBarbero.map((x) => x.total), 1);

    const porServicio = state.servicios.map((s) => ({
      servicio: s,
      count: citasR.filter((c) => c.servicioId === s.id && c.estado === "atendida").length,
      ingreso: citasR.filter((c) => c.servicioId === s.id && c.estado === "atendida").reduce((a, c) => {
        const svc = byId(state.servicios, c.servicioId);
        return a + (svc?.precio || 0);
      }, 0),
    })).sort((a, b) => b.count - a.count);
    const maxServ = Math.max(...porServicio.map((x) => x.count), 1);

    const metodos: Record<string, number> = {};
    pagosR.forEach((p) => { metodos[p.metodo] = (metodos[p.metodo] || 0) + p.monto; });
    ventasR.forEach((v) => { metodos[v.metodo] = (metodos[v.metodo] || 0) + v.total; });
    const metodoEntries = Object.entries(metodos).sort((a, b) => b[1] - a[1]);
    const maxMetodo = Math.max(...metodoEntries.map((x) => x[1]), 1);

    const porProducto = state.productos.map((prod) => ({
      producto: prod,
      count: ventasR.reduce((acc, v) => {
        const it = v.items.find((i) => i.productoId === prod.id);
        return acc + (it ? it.cantidad : 0);
      }, 0),
      ingreso: ventasR.reduce((acc, v) => {
        const it = v.items.find((i) => i.productoId === prod.id);
        return acc + (it ? it.cantidad * it.precioUnitario : 0);
      }, 0),
    })).sort((a, b) => b.count - a.count).slice(0, 5);
    const maxProd = Math.max(...porProducto.map((x) => x.count), 1);

    const ingresosPorDia = days.map((d) =>
      pagosR.filter((p) => p.fecha?.startsWith(d)).reduce((a, p) => a + p.monto, 0) +
      ventasR.filter((v) => v.fecha.startsWith(d)).reduce((a, v) => a + v.total, 0)
    );
    const maxDia = Math.max(...ingresosPorDia, 1);

    return (
      <div className="view">
        <div className="u9cvliu">
          {(["7", "30", "all"] as const).map((p) => (
            <button key={p} className={"btn btn-sm " + (analisisPeriodo === p ? "btn-primary" : "btn-ghost")} onClick={() => setAnalisisPeriodo(p)}>
              {p === "7" ? "7 dias" : p === "30" ? "30 dias" : "Todo"}
            </button>
          ))}
          <select aria-label="Filtrar análisis por barbero" value={analisisBarbero} onChange={(e) => setAnalisisBarbero(e.target.value)} className="u4a6l2m">
            <option value="">Todos los barberos</option>
            {state.barberos.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
          </select>
          <button className="btn btn-ghost btn-sm" onClick={() => {
            const rows = ["barbero,total,citas"];
            porBarbero.forEach((x) => rows.push(x.barbero.nombre + "," + x.total + "," + x.citas));
            rows.push("");
            rows.push("servicio,cantidad,ingreso");
            porServicio.forEach((x) => rows.push(x.servicio.nombre + "," + x.count + "," + x.ingreso));
            rows.push("");
            rows.push("metodo,monto");
            metodoEntries.forEach(([m, amt]) => rows.push(m + "," + amt));
            const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = "analisis-" + new Date().toISOString().slice(0, 10) + ".csv";
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
          }}>Exportar CSV</button>
        </div>

        <div className="grid grid-4 u5a1hc4" >
          <div className="card stat-card">
            <div className="stat-icon green"><DollarSign /></div>
            <div className="stat-label">Ingresos totales</div>
            <div className="stat-value">{fmtMoney(totalIngresos)}</div>
            <div className="stat-hint">
              {analisisPeriodo === "all" ? "Historico" : "Ultimos " + analisisPeriodo + " dias"}
              {deltaPct !== null && (
                <span className={"delta-badge " + (deltaPct >= 0 ? "up" : "down")}>
                  {deltaPct >= 0 ? "+" : ""}{deltaPct}% vs periodo anterior
                </span>
              )}
            </div>
          </div>
          <div className="card stat-card">
            <div className="stat-icon purple"><Calendar /></div>
            <div className="stat-label">Citas atendidas</div>
            <div className="stat-value">{citasAtendidas}</div>
            <div className="stat-hint">En el periodo</div>
          </div>
          <div className="card stat-card">
            <div className="stat-icon blue"><Clock /></div>
            <div className="stat-label">Ticket promedio</div>
            <div className="stat-value">{fmtMoney(ticketProm)}</div>
            <div className="stat-hint">Servicios + productos</div>
          </div>
          <div className="card stat-card">
            <div className="stat-icon urom9te" ><ShoppingBag /></div>
            <div className="stat-label">Ventas de productos</div>
            <div className="stat-value">{ventasR.length}</div>
            <div className="stat-hint">{fmtMoney(ventasR.reduce((a, v) => a + v.total, 0))}</div>
          </div>
        </div>

        <div className="card u5a1hc4" >
          <h2 className="u7kqhv3">Ingresos por dia</h2>
          <div className="bar-chart">
            {days.slice(-14).map((d) => {
              const idx = days.indexOf(d);
              const h = (ingresosPorDia[idx] / maxDia) * 100;
              return (
                <div key={d} className="bar-item">
                  <div className="uvvc53s">
                    <div className="bar" ref={(el) => { if (el) el.style.height = Math.max(h, 2) + "%"; }} title={fmtMoney(ingresosPorDia[idx])} />
                  </div>
                  <div className="bar-label">{fmtDateShort(d)}</div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid grid-2 u5a1hc4" >
          <div className="card">
            <h2 className="uq9aw0y">Top barberos por ingresos</h2>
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
                  <span className="uagih5i">{x.count} · {fmtMoney(x.ingreso)}</span>
                </div>
                <div className="u1tsgujh">
                  <div className="dyn-bar grad-accent" ref={(el) => { if (el) el.style.width = (x.count / maxServ) * 100 + "%"; }} />
                </div>
              </div>
            ))}
            {porServicio.length === 0 && <div className="ub9kc4h">Sin servicios</div>}
          </div>
          <div className="card">
            <h2 className="uq9aw0y">Productos mas vendidos</h2>
            {porProducto.map((x) => (
              <div key={x.producto.id} className="u7bzhch">
                <div className="u1t17xna">
                  <span className="u6eja1f">{x.producto.nombre}</span>
                  <span className="uagih5i">{x.count} u. · {fmtMoney(x.ingreso)}</span>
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
