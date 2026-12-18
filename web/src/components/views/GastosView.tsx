import type { AppState } from "@/lib/types";
import { fmtMoney, fmtDateShort, byId } from "@/lib/utils";
import { DollarSign, Receipt, Trash2 } from "lucide-react";

type Props = {
  state: AppState;
  onDelete: (id: string) => void;
};

export function GastosView(props: Props) {
  const { state, onDelete } = props;
    const gastosOrdenados = [...state.gastos].sort((a, b) => b.fecha.localeCompare(a.fecha));
    const totalGastos = state.gastos.reduce((a, g) => a + g.monto, 0);
    const porCategoria: Record<string, number> = {};
    state.gastos.forEach((g) => { porCategoria[g.categoria] = (porCategoria[g.categoria] || 0) + g.monto; });
    return (
      <div className="view">
        <div className="grid grid-3" style={{ marginBottom: 20 }}>
          <div className="card stat-card">
            <div className="stat-icon danger"><DollarSign /></div>
            <div className="stat-label">Total gastos</div>
            <div className="stat-value">{fmtMoney(totalGastos)}</div>
            <div className="stat-hint">{state.gastos.length} registros</div>
          </div>
          {Object.entries(porCategoria).map(([cat, monto]) => (
            <div className="card stat-card" key={cat}>
              <div className="stat-icon" style={{ background: "linear-gradient(135deg,#f59e0b,#ef4444)" }}><Receipt /></div>
              <div className="stat-label" style={{ textTransform: "capitalize" }}>{cat}</div>
              <div className="stat-value">{fmtMoney(monto)}</div>
            </div>
          ))}
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Fecha</th><th>Concepto</th><th>Categoría</th><th>Monto</th><th>Barbero</th><th>Producto</th><th>Acciones</th></tr>
            </thead>
            <tbody>
              {gastosOrdenados.length ? gastosOrdenados.map((g) => (
                <tr key={g.id}>
                  <td>{fmtDateShort(g.fecha)}</td>
                  <td style={{ fontWeight: 600 }}>{g.concepto}</td>
                  <td><span className="badge confirmada" style={{ textTransform: "capitalize" }}>{g.categoria}</span></td>
                  <td style={{ fontWeight: 700 }}>{fmtMoney(g.monto)}</td>
                  <td style={{ color: "var(--text-2)" }}>{g.barberoId ? (byId(state.barberos, g.barberoId)?.nombre || "—") : "—"}</td>
                  <td style={{ color: "var(--text-2)" }}>{g.productoId ? (byId(state.productos, g.productoId)?.nombre || "—") + (g.cantidad ? " x" + g.cantidad : "") : "—"}</td>
                  <td>
                    <button className="btn btn-danger btn-icon btn-sm" title="Eliminar" aria-label="Eliminar" onClick={() => onDelete(g.id)}><Trash2 /></button>
                  </td>
                </tr>
              )) : (
                <tr><td colSpan={7}><div className="empty"><h2>Sin gastos</h2><p>Registra tu primer gasto o compra</p></div></td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
}
