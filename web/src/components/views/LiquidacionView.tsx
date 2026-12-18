import type { AppState } from "@/lib/types";
import { createGasto } from "@/lib/data";
import { fmtMoney, byId, initials, contrastTextColor } from "@/lib/utils";
import { Check } from "lucide-react";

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
        <div className="card" style={{ marginBottom: 20, padding: 14 }}>
          <div style={{ fontSize: 13, color: "var(--text-3)" }}>
            Liquidacion de los ultimos {periodo} dias. Comision calculada sobre los servicios atendidos por cada barbero.
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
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
                <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 14 }}>
                  <div className="avatar lg" style={{ background: b.color, color: contrastTextColor(b.color) }}>{initials(b.nombre)}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 800, fontSize: 16 }}>{b.nombre}</div>
                    <div style={{ color: "var(--text-3)", fontSize: 12 }}>Comision: {b.comisionPct}%</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 11, color: "var(--text-3)", fontWeight: 600 }}>PENDIENTE</div>
                    <div style={{ fontSize: 22, fontWeight: 800, color: pendiente > 0 ? "var(--warning)" : "var(--success)" }}>{fmtMoney(pendiente)}</div>
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginBottom: 14 }}>
                  <div style={{ background: "var(--surface-2)", padding: 10, borderRadius: 10 }}>
                    <div style={{ fontSize: 10, color: "var(--text-3)", fontWeight: 600 }}>SERVICIOS</div>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>{fmtMoney(ingresosServicios)}</div>
                    <div style={{ fontSize: 11, color: "var(--text-3)" }}>Comision {fmtMoney(comisionServicios)}</div>
                  </div>
                  <div style={{ background: "var(--surface-2)", padding: 10, borderRadius: 10 }}>
                    <div style={{ fontSize: 10, color: "var(--text-3)", fontWeight: 600 }}>PRODUCTOS</div>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>{fmtMoney(ingresosProductos)}</div>
                    <div style={{ fontSize: 11, color: "var(--text-3)" }}>Comision {fmtMoney(comisionProductos)}</div>
                  </div>
                  <div style={{ background: "var(--surface-2)", padding: 10, borderRadius: 10 }}>
                    <div style={{ fontSize: 10, color: "var(--text-3)", fontWeight: 600 }}>YA LIQUIDADO</div>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>{fmtMoney(yaLiquidado)}</div>
                    <div style={{ fontSize: 11, color: "var(--text-3)" }}>En el periodo</div>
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
