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
            <div className="un69j05">
              <div>
                <div className="uvnmnp0">{s.nombre}</div>
                <div className="u1oolbwg">{s.duracion} min</div>
              </div>
              <div className="uqdji77">
                <Scissors />
              </div>
            </div>
            <div className="uwrkslw">{fmtMoney(s.precio)}</div>
            <div className="u1qm1y7h">
              <button className="btn btn-ghost btn-sm u1tlvrxq"  onClick={() => openServicioModal(s.id)}><Pencil  /> Editar</button>
              <button className="btn btn-danger btn-icon btn-sm" title="Eliminar" aria-label="Eliminar" onClick={() => deleteServicio(s.id)}><Trash2  /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
