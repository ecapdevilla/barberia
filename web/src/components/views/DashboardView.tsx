import type { AppState } from "@/lib/types";
import { ColorAvatar } from "@/components/ColorAvatar";
import { fmtMoney, byId, initials, toMin, todayStr, occupancyPct } from "@/lib/utils";
import { Calendar, DollarSign, Clock, XCircle } from "lucide-react";

type Props = { state: AppState };

export function DashboardView({ state }: Props) {
  const today = todayStr();
  const todayCitas = state.citas.filter((c) => c.fecha === today && c.estado !== "cancelada");
  const atendidas = todayCitas.filter((c) => c.estado === "atendida").length;
  const ingresosPagos = state.pagos.filter((p) => p.fecha && p.fecha.startsWith(today)).reduce((a, p) => a + p.monto, 0);
  const ingresosVentas = state.ventas.filter((v) => v.fecha.startsWith(today)).reduce((a, v) => a + v.total, 0);
  const ingresos = ingresosPagos + ingresosVentas;
  const ocupacion = occupancyPct(todayCitas.length, state.barberos.filter((b) => b.activo).length);
  const noShows = todayCitas.filter((c) => c.estado === "no_show").length;
  const nextCita = todayCitas
    .filter((c) => toMin(c.hora) >= new Date().getHours() * 60 + new Date().getMinutes() && c.estado !== "atendida")
    .sort((a, b) => toMin(a.hora) - toMin(b.hora))[0];

  return (
    <div className="view">
      <div className="grid grid-4 u5a1hc4" >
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
          <div className="us3ui0a">
            <h2 className="u1lle3r">Próxima cita</h2>
            {nextCita && <span className={"badge " + nextCita.estado}>{nextCita.estado}</span>}
          </div>
          {nextCita ? (() => {
            const cli = nextCita.clienteId ? byId(state.clientes, nextCita.clienteId) : null;
            const bar = byId(state.barberos, nextCita.barberoId)!;
            const svc = byId(state.servicios, nextCita.servicioId)!;
            return (
              <>
                <div className="u1pipke0">
                  <ColorAvatar background={bar.color} className="lg">{initials(bar.nombre)}</ColorAvatar>
                  <div>
                    <div className="u1jysdet">{cli?.nombre || "Cliente de mostrador"}</div>
                    <div className="uax62sd">{svc.nombre} · con {bar.nombre}</div>
                  </div>
                </div>
                <div className="uy13udk">
                  <div className="ucv2062">
                    <div className="u1f8e08j">HORA</div>
                    <div className="uof7mg8">{nextCita.hora} – {nextCita.horaFin}</div>
                  </div>
                  <div className="ucv2062">
                    <div className="u1f8e08j">PRECIO</div>
                    <div className="uof7mg8">{fmtMoney(svc.precio)}</div>
                  </div>
                </div>
              </>
            );
          })() : <div className="empty un0jppl" ><p>No hay más citas hoy</p></div>}
        </div>
        <div className="card">
          <h2 className="uq9aw0y">Agenda por barbero hoy</h2>
          {state.barberos.map((b) => {
            const citas = todayCitas.filter((c) => c.barberoId === b.id);
            return (
              <div key={b.id} className="ue5wrer">
                <ColorAvatar background={b.color}>{initials(b.nombre)}</ColorAvatar>
                <div className="u1tlvrxq">
                  <div className="uqw2m0j">{b.nombre}</div>
                  <div className="ugg71w7">{citas.length} cita{citas.length !== 1 ? "s" : ""} hoy</div>
                </div>
                <div className="unovcmf">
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
