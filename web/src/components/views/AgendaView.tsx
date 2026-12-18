import type { AppState } from "@/lib/types";
import { START_HOUR, END_HOUR, SLOT_MIN, SLOT_H, toHHMM, toMin, initials, byId, contrastTextColor } from "@/lib/utils";

type Props = {
  state: AppState;
  agendaDate: string;
  today: string;
  onOpenCita: (editId: string | null, barberoId: string | null, fecha: string | null, hora: string | null) => void;
  onOpenDetail: (id: string) => void;
};

export function AgendaView(props: Props) {
  const { state, agendaDate, today, onOpenCita: openCitaModal, onOpenDetail: openCitaDetail } = props;
    const totalSlots = (END_HOUR - START_HOUR) * (60 / SLOT_MIN);
    const isToday = agendaDate === today;
    const now = new Date();
    const nowTop = isToday ? ((now.getHours() * 60 + now.getMinutes() - START_HOUR * 60) / SLOT_MIN) * SLOT_H : -1;

    return (
      <div className="view">
        <div className="timeline-wrap">
          <div className="timeline-header" style={{ gridTemplateColumns: `70px repeat(${state.barberos.length}, 1fr)` }}>
            <div></div>
            {state.barberos.map((b) => (
              <div key={b.id} className="barber-head">
                <div className="avatar sm" style={{ background: b.color, color: contrastTextColor(b.color) }}>{initials(b.nombre)}</div>
                {b.nombre.split(" ")[0]}
              </div>
            ))}
          </div>
          <div className="timeline-body" style={{ gridTemplateColumns: `70px repeat(${state.barberos.length}, 1fr)` }}>
            <div className="time-col">
              {Array.from({ length: totalSlots }).map((_, i) => {
                const min = START_HOUR * 60 + i * SLOT_MIN;
                return <div key={i} className="time-slot">{toHHMM(min)}</div>;
              })}
            </div>
            {state.barberos.map((b) => {
              const citas = state.citas.filter((c) => c.fecha === agendaDate && c.barberoId === b.id && c.estado !== "cancelada");
              // empty slot buttons
              const emptyBtns = [];
              for (let i = 0; i < totalSlots; i++) {
                const slotMin = START_HOUR * 60 + i * SLOT_MIN;
                const h = toHHMM(slotMin);
                const covered = citas.some((c) => slotMin >= toMin(c.hora) && slotMin < toMin(c.horaFin));
                if (!covered) {
                  emptyBtns.push(
                    <button key={i} type="button" className="empty-slot-btn" aria-label={`Agendar cita con ${b.nombre} el ${agendaDate} a las ${h}`} style={{ top: i * SLOT_H, height: SLOT_H }} onClick={() => openCitaModal(null, b.id, agendaDate, h)} />
                  );
                }
              }
              const appts = citas.map((c) => {
                const top = ((toMin(c.hora) - START_HOUR * 60) / SLOT_MIN) * SLOT_H;
                const height = ((toMin(c.horaFin) - toMin(c.hora)) / SLOT_MIN) * SLOT_H - 2;
                const cli = byId(state.clientes, c.clienteId);
                const svc = byId(state.servicios, c.servicioId);
                return (
                  <div key={c.id} className={"appointment-block " + c.estado} style={{ top, height }} onClick={() => openCitaDetail(c.id)}>
                    <div className="appt-time">{c.hora} – {c.horaFin}</div>
                    <div className="appt-name">{cli?.nombre || "—"}</div>
                    {height > 60 && <div className="appt-service">{svc?.nombre || ""}</div>}
                  </div>
                );
              });
              return (
                <div key={b.id} className="barber-col">
                  {emptyBtns}
                  {appts}
                  {isToday && nowTop >= 0 && <div className="now-line" style={{ top: nowTop }} />}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
}
