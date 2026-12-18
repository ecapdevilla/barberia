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
        <div className="card u1wfbr05" >
          <h2 className="u1mxas07">Stock bajo</h2>
          <div className="u1ahgpou">
            {state.productos.filter((p) => p.stock <= 5).map((p) => `${p.nombre} (${p.stock})`).join(" · ")}
          </div>
        </div>
      )}
      <div className="grid grid-3">
        {state.productos.map((p) => (
          <div key={p.id} className="card">
            <div className="un69j05">
              <div>
                <div className="uvnmnp0">{p.nombre}</div>
                <div className="u1oolbwg">{p.categoria || "General"} · Stock {p.stock}</div>
                <span className={["badge " + (p.stock <= 5 ? "pendiente" : "atendida"), "u1vs8l9k"].join(" ")} >{p.stock <= 0 ? "Agotado" : p.stock <= 5 ? "Stock bajo" : "Disponible"}</span>
              </div>
              <div className="ua0c9xx">
                <Package />
              </div>
            </div>
            <div className="uwrkslw">{fmtMoney(p.precio)}</div>
            <div className="u1qm1y7h">
              <button className="btn btn-ghost btn-sm u1tlvrxq"  onClick={() => openProductoModal(p.id)}><Pencil /> Editar</button>
              <button className="btn btn-danger btn-icon btn-sm" title="Eliminar" aria-label="Eliminar" onClick={() => deleteProducto(p.id)}><Trash2 /></button>
            </div>
          </div>
        ))}
        {state.productos.length === 0 && (
          <div className="empty ujpc7o7" ><h2>Sin productos</h2><p>Crea tu primer producto para vender en tienda</p></div>
        )}
      </div>
    </div>
  );
}
