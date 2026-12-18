import type { AppState } from "@/lib/types";
import { initials, contrastTextColor } from "@/lib/utils";
import { Pencil, Trash2 } from "lucide-react";

type Props = {
  state: AppState;
  searchCliente: string;
  onEdit: (id: string) => void;
  onDelete: (id: string) => Promise<void>;
};

export function ClientesView(props: Props) {
  const { state, searchCliente, onEdit: openClienteModal, onDelete: deleteCliente } = props;
    const q = searchCliente.toLowerCase();
    const list = state.clientes.filter((c) => c.nombre.toLowerCase().includes(q) || c.telefono.includes(q));
    return (
      <div className="view">
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Cliente</th><th>Teléfono</th><th>Notas</th><th>Citas</th><th>Acciones</th></tr>
            </thead>
            <tbody>
              {list.length ? list.map((c) => {
                const numCitas = state.citas.filter((x) => x.clienteId === c.id).length;
                return (
                  <tr key={c.id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div className="avatar" style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)", color: contrastTextColor("#6366f1") }}>{initials(c.nombre)}</div>
                        <div style={{ fontWeight: 600 }}>{c.nombre}</div>
                      </div>
                    </td>
                    <td style={{ color: "var(--text-2)" }}>{c.telefono}</td>
                    <td style={{ color: "var(--text-3)", maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.notas || "—"}</td>
                    <td><span className="badge confirmada">{numCitas}</span></td>
                    <td>
                      <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                        <button className="btn btn-ghost btn-icon btn-sm" title="Editar" aria-label="Editar" onClick={() => openClienteModal(c.id)}><Pencil  /></button>
                        <button className="btn btn-danger btn-icon btn-sm" title="Eliminar" aria-label="Eliminar" onClick={() => deleteCliente(c.id)}><Trash2  /></button>
                      </div>
                    </td>
                  </tr>
                );
              }) : (
                <tr><td colSpan={5}><div className="empty"><h2>Sin clientes</h2><p>Agrega tu primer cliente</p></div></td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
}
