import type { AppState } from "@/lib/types";
import { fmtMoney, byId, initials, contrastTextColor } from "@/lib/utils";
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
              <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 16 }}>
                <div className="avatar lg" style={{ background: b.color, color: contrastTextColor(b.color) }}>{initials(b.nombre)}</div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 16 }}>{b.nombre}</div>
                  <div style={{ color: "var(--text-3)", fontSize: 12 }}>{b.telefono}</div>
                </div>
              </div>
              <div className="grid grid-2" style={{ gap: 10 }}>
                <div style={{ background: "var(--surface-2)", padding: 12, borderRadius: 10 }}>
                  <div style={{ fontSize: 11, color: "var(--text-3)", fontWeight: 600 }}>CITAS HOY</div>
                  <div style={{ fontSize: 20, fontWeight: 800 }}>{citasHoy}</div>
                </div>
                <div style={{ background: "var(--surface-2)", padding: 12, borderRadius: 10 }}>
                  <div style={{ fontSize: 11, color: "var(--text-3)", fontWeight: 600 }}>INGRESOS</div>
                  <div style={{ fontSize: 20, fontWeight: 800 }}>{fmtMoney(ingresosHoy)}</div>
                </div>
              </div>
              <div style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid var(--border)", fontSize: 12, color: "var(--text-3)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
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
