import type { AppState } from "@/lib/types";
import { fmtMoney, byId, initials, toMin, todayStr, contrastTextColor } from "@/lib/utils";
import { Calendar, DollarSign, Clock, XCircle } from "lucide-react";

type Props = { state: AppState };

export function DashboardView({ state }: Props) {
  const today = todayStr();
  const todayCitas = state.citas.filter((c) => c.fecha === today && c.estado !== "cancelada");
  const atendidas = todayCitas.filter((c) => c.estado === "atendida").length;
  const ingresosPagos = state.pagos.filter((p) => p.fecha && p.fecha.startsWith(today)).reduce((a, p) => a + p.monto, 0);
  const ingresosVentas = state.ventas.filter((v) => v.fecha.startsWith(today)).reduce((a, v) => a + v.total, 0);
  const ingresos = ingresosPagos + ingresosVentas;
  const ocupacion = Math.round((todayCitas.length / (3 * 22 * 0.5)) * 100);
  const noShows = todayCitas.filter((c) => c.estado === "no_show").length;
  const nextCita = todayCitas
    .filter((c) => toMin(c.hora) >= new Date().getHours() * 60 + new Date().getMinutes() && c.estado !== "atendida")
    .sort((a, b) => toMin(a.hora) - toMin(b.hora))[0];

  return (
    <div className="view">
      <div className="grid grid-4" style={{ marginBottom: 20 }}>
        <div className="card stat-card">
          <div className="stat-icon purple"><Calendar  /></div>
          <div className="stat-label">Citas hoy</div>
          <div className="stat-value">{todayCitas.length}</div>
          <div className="stat-hint">{atendidas} atendidas</div>
        </div>
        <div className="card stat-card">
          <div className="stat-icon green"><DollarSign  /></div>
          <div className="stat-label">Ingresos hoy</div>
          <div className="stat-value">{fmtMoney(ingresos)}</div>
          <div className="stat-hint">{ingresos > 0 ? `Servicios ${fmtMoney(ingresosPagos)} · Productos ${fmtMoney(ingresosVentas)}` : "Aún sin cobros"}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-icon blue"><Clock  /></div>
          <div className="stat-label">Ocupación</div>
          <div className="stat-value">{ocupacion}%</div>
          <div className="stat-hint">Del total del día</div>
        </div>
        <div className="card stat-card">
          <div className="stat-icon pink"><XCircle  /></div>
          <div className="stat-label">No-show</div>
          <div className="stat-value">{noShows}</div>
          <div className="stat-hint">Citas perdidas</div>
        </div>
      </div>
      <div className="grid grid-2">
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <h2 style={{ fontSize: 15, fontWeight: 800 }}>Próxima cita</h2>
            {nextCita && <span className={"badge " + nextCita.estado}>{nextCita.estado}</span>}
          </div>
          {nextCita ? (() => {
            const cli = byId(state.clientes, nextCita.clienteId)!;
            const bar = byId(state.barberos, nextCita.barberoId)!;
            const svc = byId(state.servicios, nextCita.servicioId)!;
            return (
              <>
                <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 16 }}>
                  <div className="avatar lg" style={{ background: bar.color, color: contrastTextColor(bar.color) }}>{initials(bar.nombre)}</div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 16 }}>{cli.nombre}</div>
                    <div style={{ color: "var(--text-3)", fontSize: 13 }}>{svc.nombre} · con {bar.nombre}</div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 12 }}>
                  <div style={{ flex: 1, background: "var(--surface-2)", padding: 12, borderRadius: 10 }}>
                    <div style={{ fontSize: 11, color: "var(--text-3)", fontWeight: 600 }}>HORA</div>
                    <div style={{ fontWeight: 800, fontSize: 16 }}>{nextCita.hora} – {nextCita.horaFin}</div>
                  </div>
                  <div style={{ flex: 1, background: "var(--surface-2)", padding: 12, borderRadius: 10 }}>
                    <div style={{ fontSize: 11, color: "var(--text-3)", fontWeight: 600 }}>PRECIO</div>
                    <div style={{ fontWeight: 800, fontSize: 16 }}>{fmtMoney(svc.precio)}</div>
                  </div>
                </div>
              </>
            );
          })() : <div className="empty" style={{ padding: 20 }}><p>No hay más citas hoy</p></div>}
        </div>
        <div className="card">
          <h2 style={{ fontSize: 15, fontWeight: 800, marginBottom: 16 }}>Agenda por barbero hoy</h2>
          {state.barberos.map((b) => {
            const citas = todayCitas.filter((c) => c.barberoId === b.id);
            return (
              <div key={b.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: "1px solid var(--border)" }}>
                <div className="avatar" style={{ background: b.color, color: contrastTextColor(b.color) }}>{initials(b.nombre)}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{b.nombre}</div>
                  <div style={{ fontSize: 11, color: "var(--text-3)" }}>{citas.length} cita{citas.length !== 1 ? "s" : ""} hoy</div>
                </div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>
                  {fmtMoney(citas.reduce((a, c) => a + (byId(state.servicios, c.servicioId)?.precio || 0), 0))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
