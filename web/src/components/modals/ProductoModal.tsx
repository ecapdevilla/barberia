import { useState } from "react";
import { Check, Plus, X } from "lucide-react";
import type { ModalBaseProps } from "./types";
import { byId, errMsg } from "@/lib/utils";
import { createProducto, updateProducto } from "@/lib/data";

type Props = ModalBaseProps & {
  id: string | null;
};

export function ProductoModal({ state, reload, closeModal, toast, id }: Props) {
    const p = id ? byId(state.productos, id) : null;
      const [nombre, setNombre] = useState(p?.nombre || "");
      const [precio, setPrecio] = useState(p?.precio || 20000);
      const [stock, setStock] = useState(p?.stock || 10);
      const [categoria, setCategoria] = useState(p?.categoria || "");
      const save = async () => {
        const n = nombre.trim();
        if (!n || precio <= 0 || stock < 0) { toast("Completa nombre, precio y stock válidos", "error"); return; }
        const cat = categoria.trim() || undefined;
        try {
          if (id) {
            await updateProducto(id, { nombre: n, precio, stock, categoria: cat });
            toast("Producto actualizado", "success");
          } else {
            await createProducto({ nombre: n, precio, stock, categoria: cat });
            toast("Producto creado", "success");
          }
          await reload(true);
          closeModal();
        } catch (e) {
          toast(errMsg(e), "error");
        }
      };
      return (
        <>
          <div className="modal-header">
            <div>
              <h2 id="modal-title" className="modal-title">{p ? "Editar producto" : "Nuevo producto"}</h2>
              <div className="modal-sub">Inventario de venta al público</div>
            </div>
            <button type="button" className="modal-close" aria-label="Cerrar" onClick={closeModal}><X /></button>
          </div>
          <div className="modal-body">
            <div className="field">
              <label htmlFor="modal-field-37">Nombre del producto</label>
              <input id="modal-field-37" type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej: Pomada mate" />
            </div>
            <div className="field">
              <label htmlFor="modal-field-38">Categoría (opcional)</label>
              <input id="modal-field-38" type="text" value={categoria} onChange={(e) => setCategoria(e.target.value)} placeholder="Ej: Peinado, Barba, Lavado" />
            </div>
            <div className="field-row">
              <div className="field">
                <label htmlFor="modal-field-39">Precio (COP)</label>
                <input id="modal-field-39" type="number" value={precio} min={0} step={500} onChange={(e) => setPrecio(Number(e.target.value))} />
              </div>
              <div className="field">
                <label htmlFor="modal-field-40">Stock</label>
                <input id="modal-field-40" type="number" value={stock} min={0} step={1} onChange={(e) => setStock(Number(e.target.value))} />
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button className="btn btn-ghost" onClick={closeModal}><X /> Cancelar</button>
            <button className="btn btn-primary" onClick={save}>{p ? <><Check /> Guardar</> : <><Plus /> Crear</>}</button>
          </div>
        </>
      );
}
