import { Check, Pencil, ShoppingBag, Trash2, X } from "lucide-react";
import { ColorAvatar } from "@/components/ColorAvatar";
import type { AppState } from "@/lib/types";
import { byId, fmtDateShort, fmtMoney, initials } from "@/lib/utils";

type Props = {
  state: AppState;
  id: string;
  closeModal: () => void;
  onPagar: (id: string) => void;
  onVender: (clienteId: string | null, barberoId: string, citaId: string) => void;
  onDelete: (id: string) => void;
  onEdit: (id: string) => void;
};

export function CitaDetailModal({ state, id, closeModal, onPagar, onVender, onDelete, onEdit }: Props) {
  const c = byId(state.citas, id)!;
  const cli = c.clienteId ? byId(state.clientes, c.clienteId) : null;
  const bar = byId(state.barberos, c.barberoId);
  const svc = byId(state.servicios, c.servicioId);
  const pago = state.pagos.find((p) => p.citaId === id);
  const clienteNombre = cli?.nombre || "Cliente de mostrador";
  const barberoNombre = bar?.nombre || "Barbero no disponible";
  const servicioNombre = svc?.nombre || "Servicio no disponible";


  return (
      <>
        <div className="modal-header">
          <div>
            <h2 id="modal-title" className="modal-title">{clienteNombre}</h2>
            <div className="modal-sub">{servicioNombre}{svc ? ` · ${fmtMoney(svc.precio)}` : ""}</div>
          </div>
          <button type="button" className="modal-close" aria-label="Cerrar" onClick={closeModal}><X  /></button>
        </div>
        <div className="modal-body">
          <div className="uby2abh">
            <ColorAvatar background={bar?.color || "#64748b"}>{initials(barberoNombre)}</ColorAvatar>
            <div>
              <div className="uqw2m0j">{barberoNombre}</div>
              <div className="u17mhj6o">Barbero</div>
            </div>
            <div className="u1wfhh66">
              <div className="u18vw79x">{c.hora} – {c.horaFin}</div>
              <div className="u17mhj6o">{fmtDateShort(c.fecha)}</div>
            </div>
          </div>
          <div>
            <span className={"badge " + c.estado}>{c.estado}</span>
            {pago && <span className="badge atendida u5vbxeq" >Pagado {fmtMoney(pago.monto)}</span>}
          </div>
          <div className="u1kixvk5">
            {c.estado === "atendida" && !pago && (
              <button className="btn btn-success" onClick={() => onPagar(id)}><Check /> Registrar pago</button>
            )}
            <button className="btn btn-ghost" onClick={() => onVender(c.clienteId, c.barberoId, c.id)}><ShoppingBag /> Vender producto</button>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-danger btn-sm u1yc30xs" onClick={() => onDelete(id)} ><Trash2 /> Eliminar</button>
          <button className="btn btn-ghost" onClick={closeModal}><X /> Cerrar</button>
          <button className="btn btn-primary" onClick={() => onEdit(id)}><Pencil  /> Editar</button>
        </div>
      </>
  );
}
