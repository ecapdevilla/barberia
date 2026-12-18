import type { AppState } from "@/lib/types";
import { fmtMoney, byId } from "@/lib/utils";

type Props = {
  state: AppState;
};

export function VentasView(props: Props) {
  const { state } = props;
  return (
    <div className="view">
      <div className="table-wrap">
        <table>
          <thead><tr><th>Fecha</th><th>Cliente</th><th>Barbero</th><th>Productos</th><th>Método</th><th className="u1nyvh5p">Total</th></tr></thead>
          <tbody>
            {state.ventas.length ? [...state.ventas].reverse().map((v) => {
              const cli = v.clienteId ? byId(state.clientes, v.clienteId) : null;
              const bar = v.barberoId ? byId(state.barberos, v.barberoId) : null;
              const itemsText = v.items.map((it) => {
                const prod = byId(state.productos, it.productoId);
                return `${prod?.nombre || "Producto"} ×${it.cantidad}`;
              }).join(", ");
              return (
                <tr key={v.id}>
                  <td className="ums71qi">{new Date(v.fecha).toLocaleString("es-CO", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</td>
                  <td className="u1a9h6vc">{cli?.nombre || "Mostrador"}</td>
                  <td className="ud5xdal">{bar?.nombre || "—"}</td>
                  <td className="u1tr3h55">{itemsText}</td>
                  <td><span className="badge confirmada">{v.metodo}</span></td>
                  <td className="u1jzxrps">{fmtMoney(v.total)}</td>
                </tr>
              );
            }) : (
              <tr><td colSpan={6}><div className="empty"><h2>Sin ventas</h2><p>Las ventas de productos aparecerán aquí y sumarán a caja y reportes</p></div></td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
