import type { AppState } from "@/lib/types";
import { createGasto } from "@/lib/data";
import { fmtMoney, byId, initials } from "@/lib/utils";
import { Check } from "lucide-react";
import { ColorAvatar } from "@/components/ColorAvatar";

const errMsg = (e: unknown) =>
  e instanceof Error ? e.message : typeof e === "string" ? e : "Error inesperado";

type Props = {
  state: AppState;
  today: string;
  reload: (silent?: boolean) => Promise<void>;
  toast: (msg: string, type?: "success" | "error" | "info") => void;
};

export function LiquidacionView(props: Props) {
  const { state, today, reload, toast } = props;
    const hoy = today;
    const periodo = "30";
    const days: string[] = [];
    for (let i = Number(periodo) - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days.push(d.toISOString().split("T")[0]);
    }
    const inRange = (fecha: string) => days.includes(fecha.split("T")[0]);

    const liquidar = async (barberoId: string, monto: number) => {
      if (!confirm("Registrar liquidacion de " + fmtMoney(monto) + "?")) return;
      try {
        await createGasto({
          fecha: hoy,
          concepto: "Liquidacion - " + (byId(state.barberos, barberoId)?.nombre || ""),
          categoria: "liquidacion",
          monto,
          barberoId,
          productoId: null,
          cantidad: 0,
          notas: "Liquidacion de comisiones periodo " + days[0] + " a " + days[days.length - 1],
        });
        await reload(true);
        toast("Liquidacion registrada", "success");
      } catch (e) {
        toast(errMsg(e), "error");
      }
    };

    return (
      <div className="view">
        <div className="card u1tois7g" >
          <div className="ub9kc4h">
            Liquidacion de los ultimos {periodo} dias. Comision calculada sobre los servicios atendidos por cada barbero.
          </div>
        </div>
        <div className="u403i7t">
          {state.barberos.map((b) => {
            const pagosBarbero = state.pagos.filter((p) => {
              const c = byId(state.citas, p.citaId);
              return c?.barberoId === b.id && inRange(c.fecha);
            });
            const ventasBarbero = state.ventas.filter((v) => v.barberoId === b.id && inRange(v.fecha));
            const ingresosServicios = pagosBarbero.reduce((a, p) => a + p.monto, 0);
            const ingresosProductos = ventasBarbero.reduce((a, v) => a + v.total, 0);
            const comisionServicios = Math.round(ingresosServicios * (b.comisionPct / 100));
            const comisionProductos = Math.round(ingresosProductos * (b.comisionPct / 100));
            const totalGanado = comisionServicios + comisionProductos;
            const yaLiquidado = state.gastos.filter((g) => g.categoria === "liquidacion" && g.barberoId === b.id && inRange(g.fecha)).reduce((a, g) => a + g.monto, 0);
            const pendiente = Math.max(0, totalGanado - yaLiquidado);
            return (
              <div key={b.id} className="card">
                <div className="uqtmmga">
                  <ColorAvatar background={b.color} className="lg">{initials(b.nombre)}</ColorAvatar>
                  <div className="u1tlvrxq">
                    <div className="uof7mg8">{b.nombre}</div>
                    <div className="u1oolbwg">Comision: {b.comisionPct}%</div>
                  </div>
                  <div className="u1nyvh5p">
                    <div className="u1f8e08j">PENDIENTE</div>
                    <div className={"liq-amount " + (pendiente > 0 ? "warn" : "ok")}>{fmtMoney(pendiente)}</div>
                  </div>
                </div>
                <div className="unp78nv">
                  <div className="u8xjety">
                    <div className="u5etilq">SERVICIOS</div>
                    <div className="u1kbxgr9">{fmtMoney(ingresosServicios)}</div>
                    <div className="ugg71w7">Comision {fmtMoney(comisionServicios)}</div>
                  </div>
                  <div className="u8xjety">
                    <div className="u5etilq">PRODUCTOS</div>
                    <div className="u1kbxgr9">{fmtMoney(ingresosProductos)}</div>
                    <div className="ugg71w7">Comision {fmtMoney(comisionProductos)}</div>
                  </div>
                  <div className="u8xjety">
                    <div className="u5etilq">YA LIQUIDADO</div>
                    <div className="u1kbxgr9">{fmtMoney(yaLiquidado)}</div>
                    <div className="ugg71w7">En el periodo</div>
                  </div>
                </div>
                <button className="btn btn-success" onClick={() => liquidar(b.id, pendiente)} disabled={pendiente <= 0}>
                  <Check /> Liquidar {fmtMoney(pendiente)}
                </button>
              </div>
            );
          })}
          {state.barberos.length === 0 && <div className="empty"><h2>Sin barberos</h2><p>Agrega barberos en la seccion Equipo</p></div>}
        </div>
      </div>
    );
}
