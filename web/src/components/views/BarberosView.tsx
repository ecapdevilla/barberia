import type { AppState } from "@/lib/types";
import { ColorAvatar } from "@/components/ColorAvatar";
import { fmtMoney, byId, initials } from "@/lib/utils";
import { Pencil } from "lucide-react";

type Props = {
  state: AppState;
  today: string;
  onEdit: (id: string) => void;
};

export function BarberosView(props: Props) {
  const { state, today, onEdit: openBarberoModal } = props;
  return (
    <div className="view">
      <div className="grid grid-3">
        {state.barberos.map((b) => {
          const citasHoy = state.citas.filter((c) => c.fecha === today && c.barberoId === b.id && c.estado !== "cancelada").length;
          const ingresosHoy = state.citas.filter((c) => c.fecha === today && c.barberoId === b.id && c.estado === "atendida").reduce((a, c) => a + (byId(state.servicios, c.servicioId)?.precio || 0), 0);
          return (
            <div key={b.id} className="card">
              <div className="u1pipke0">
                <ColorAvatar background={b.color} className="lg">{initials(b.nombre)}</ColorAvatar>
                <div>
                  <div className="uof7mg8">{b.nombre}</div>
                  <div className="u1oolbwg">{b.telefono}</div>
                </div>
              </div>
              <div className="grid grid-2 ua6y8ov" >
                <div className="u1r04280">
                  <div className="u1f8e08j">CITAS HOY</div>
                  <div className="utnawfj">{citasHoy}</div>
                </div>
                <div className="u1r04280">
                  <div className="u1f8e08j">INGRESOS</div>
                  <div className="utnawfj">{fmtMoney(ingresosHoy)}</div>
                </div>
              </div>
              <div className="uyta7bs">
                <span>Comisión: {b.comisionPct}% · {b.activo ? "Activo" : "Inactivo"}</span>
                <button className="btn btn-ghost btn-sm" onClick={() => openBarberoModal(b.id)}><Pencil /> Editar</button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
