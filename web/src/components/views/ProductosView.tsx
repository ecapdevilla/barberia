import type { AppState } from "@/lib/types";
import { fmtMoney } from "@/lib/utils";
import { Pencil, Trash2, Package } from "lucide-react";

type Props = {
  state: AppState;
  onEdit: (id: string) => void;
  onDelete: (id: string) => Promise<void>;
};

export function ProductosView(props: Props) {
  const { state, onEdit: openProductoModal, onDelete: deleteProducto } = props;
  return (
    <div className="view">
      {state.productos.filter((p) => p.stock <= 5).length > 0 && (
        <div className="card" style={{ marginBottom: 20, borderColor: "rgba(245,158,11,0.3)" }}>
          <h3 style={{ fontSize: 15, fontWeight: 800, color: "#fbbf24", marginBottom: 8 }}>Stock bajo</h3>
          <div style={{ fontSize: 13, color: "var(--text-2)" }}>
            {state.productos.filter((p) => p.stock <= 5).map((p) => `${p.nombre} (${p.stock})`).join(" · ")}
          </div>
        </div>
      )}
      <div className="grid grid-3">
        {state.productos.map((p) => (
          <div key={p.id} className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: 16, marginBottom: 4 }}>{p.nombre}</div>
                <div style={{ color: "var(--text-3)", fontSize: 12 }}>{p.categoria || "General"} · Stock {p.stock}</div>
                <span className={"badge " + (p.stock <= 5 ? "pendiente" : "atendida")} style={{ marginTop: 8 }}>{p.stock <= 0 ? "Agotado" : p.stock <= 5 ? "Stock bajo" : "Disponible"}</span>
              </div>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: "linear-gradient(135deg,rgba(16,185,129,0.2),rgba(59,130,246,0.2))", display: "grid", placeItems: "center", color: "#6ee7b7" }}>
                <Package />
              </div>
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: "#c4b5fd", marginBottom: 16 }}>{fmtMoney(p.precio)}</div>
            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn btn-ghost btn-sm" style={{ flex: 1 }} onClick={() => openProductoModal(p.id)}><Pencil /> Editar</button>
              <button className="btn btn-danger btn-icon btn-sm" title="Eliminar" aria-label="Eliminar" onClick={() => deleteProducto(p.id)}><Trash2 /></button>
            </div>
          </div>
        ))}
        {state.productos.length === 0 && (
          <div className="empty" style={{ gridColumn: "1 / -1" }}><h3>Sin productos</h3><p>Crea tu primer producto para vender en tienda</p></div>
        )}
      </div>
    </div>
  );
}
