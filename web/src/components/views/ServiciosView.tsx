import type { AppState } from "@/lib/types";
import { fmtMoney } from "@/lib/utils";
import { Pencil, Trash2, Scissors } from "lucide-react";

type Props = {
  state: AppState;
  onEdit: (id: string) => void;
  onDelete: (id: string) => Promise<void>;
};

export function ServiciosView(props: Props) {
  const { state, onEdit: openServicioModal, onDelete: deleteServicio } = props;
  return (
    <div className="view">
      <div className="grid grid-3">
        {state.servicios.map((s) => (
          <div key={s.id} className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: 16, marginBottom: 4 }}>{s.nombre}</div>
                <div style={{ color: "var(--text-3)", fontSize: 12 }}>{s.duracion} min</div>
              </div>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: "linear-gradient(135deg,rgba(139,92,246,0.2),rgba(236,72,153,0.2))", display: "grid", placeItems: "center", color: "#c4b5fd" }}>
                <Scissors />
              </div>
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: "#c4b5fd", marginBottom: 16 }}>{fmtMoney(s.precio)}</div>
            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn btn-ghost btn-sm" style={{ flex: 1 }} onClick={() => openServicioModal(s.id)}><Pencil  /> Editar</button>
              <button className="btn btn-danger btn-icon btn-sm" title="Eliminar" aria-label="Eliminar" onClick={() => deleteServicio(s.id)}><Trash2  /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
