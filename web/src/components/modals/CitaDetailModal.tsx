import { Check, Pencil, ShoppingBag, Trash2, X } from "lucide-react";
import type { AppState } from "@/lib/types";
import { byId, contrastTextColor, fmtDateShort, fmtMoney, initials } from "@/lib/utils";

type Props = {
  state: AppState;
  id: string;
  closeModal: () => void;
  onPagar: (id: string) => void;
  onVender: (clienteId: string, barberoId: string, citaId: string) => void;
  onDelete: (id: string) => void;
  onEdit: (id: string) => void;
};

export function CitaDetailModal({ state, id, closeModal, onPagar, onVender, onDelete, onEdit }: Props) {
  const c = byId(state.citas, id)!;
    const cli = byId(state.clientes, c.clienteId)!;
    const bar = byId(state.barberos, c.barberoId)!;
    const svc = byId(state.servicios, c.servicioId)!;
    const pago = state.pagos.find((p) => p.citaId === id);


  return (
      <>
        <div className="modal-header">
          <div>
            <h2 id="modal-title" className="modal-title">{cli.nombre}</h2>
            <div className="modal-sub">{svc.nombre} · {fmtMoney(svc.precio)}</div>
          </div>
          <button type="button" className="modal-close" aria-label="Cerrar" onClick={closeModal}><X  /></button>
        </div>
        <div className="modal-body">
          <div style={{ display: "flex", gap: 10, alignItems: "center", padding: 14, background: "var(--surface-2)", borderRadius: 12 }}>
            <div className="avatar" style={{ background: bar.color, color: contrastTextColor(bar.color) }}>{initials(bar.nombre)}</div>
            <div>
              <div style={{ fontWeight: 600, fontSize: 13 }}>{bar.nombre}</div>
              <div style={{ fontSize: 12, color: "var(--text-3)" }}>Barbero</div>
            </div>
            <div style={{ marginLeft: "auto", textAlign: "right" }}>
              <div style={{ fontWeight: 700 }}>{c.hora} – {c.horaFin}</div>
              <div style={{ fontSize: 12, color: "var(--text-3)" }}>{fmtDateShort(c.fecha)}</div>
            </div>
          </div>
          <div>
            <span className={"badge " + c.estado}>{c.estado}</span>
            {pago && <span className="badge atendida" style={{ marginLeft: 8 }}>Pagado {fmtMoney(pago.monto)}</span>}
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {c.estado === "atendida" && !pago && (
              <button className="btn btn-success" onClick={() => onPagar(id)}><Check /> Registrar pago</button>
            )}
            <button className="btn btn-ghost" onClick={() => onVender(c.clienteId, c.barberoId, c.id)}><ShoppingBag /> Vender producto</button>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-danger btn-sm" onClick={() => onDelete(id)} style={{ marginRight: "auto" }}><Trash2 /> Eliminar</button>
          <button className="btn btn-ghost" onClick={closeModal}><X /> Cerrar</button>
          <button className="btn btn-primary" onClick={() => onEdit(id)}><Pencil  /> Editar</button>
        </div>
      </>
  );
}
