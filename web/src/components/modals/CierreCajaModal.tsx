import { useState } from "react";
import { Check, X } from "lucide-react";
import { errMsg, fmtDateLong, fmtMoney } from "@/lib/utils";
import { cerrarCaja } from "@/lib/data";

type Props = {
  today: string;
  totalEfec: number;
  totalDig: number;
  reload: (silent?: boolean) => Promise<void>;
  closeModal: () => void;
  toast: (msg: string, type?: "success" | "error" | "info") => void;
};

export function CierreCajaModal({ today, totalEfec, totalDig, reload, closeModal, toast }: Props) {
      const [contado, setContado] = useState(totalEfec);
      const [notas, setNotas] = useState("");
      const confirm = async () => {
        const diff = contado - totalEfec;
        try {
          await cerrarCaja({
            fecha: today,
            totalEfectivo: contado,
            totalDigital: totalDig,
            totalEsperado: totalEfec + totalDig,
            diferencia: diff,
            notas,
          });
          await reload(true);
          closeModal();
          toast(diff === 0 ? "Caja cuadrada ✓" : `Diferencia: ${fmtMoney(diff)}`, diff === 0 ? "success" : "info");
        } catch (e) {
          toast(errMsg(e), "error");
        }
      };
      return (
        <>
          <div className="modal-header">
            <div>
              <h2 id="modal-title" className="modal-title">Cerrar caja</h2>
              <div className="modal-sub">{fmtDateLong(today)}</div>
            </div>
            <button type="button" className="modal-close" aria-label="Cerrar" onClick={closeModal}><X  /></button>
          </div>
          <div className="modal-body">
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
              <div style={{ padding: 14, background: "var(--surface-2)", borderRadius: 10 }}>
                <div style={{ fontSize: 11, color: "var(--text-3)", fontWeight: 600 }}>EFECTIVO ESPERADO</div>
                <div style={{ fontSize: 20, fontWeight: 800, marginTop: 4 }}>{fmtMoney(totalEfec)}</div>
              </div>
              <div style={{ padding: 14, background: "var(--surface-2)", borderRadius: 10 }}>
                <div style={{ fontSize: 11, color: "var(--text-3)", fontWeight: 600 }}>DIGITAL ESPERADO</div>
                <div style={{ fontSize: 20, fontWeight: 800, marginTop: 4 }}>{fmtMoney(totalDig)}</div>
              </div>
            </div>
            <div className="field">
              <label htmlFor="modal-field-29">Efectivo contado en caja</label>
              <input id="modal-field-29" type="number" value={contado} onChange={(e) => setContado(Number(e.target.value))} placeholder="0" />
            </div>
            <div className="field">
              <label htmlFor="modal-field-30">Notas (opcional)</label>
              <textarea id="modal-field-30" rows={2} value={notas} onChange={(e) => setNotas(e.target.value)} placeholder="Observaciones del cierre..." />
            </div>
          </div>
          <div className="modal-footer">
            <button className="btn btn-ghost" onClick={closeModal}><X  /> Cancelar</button>
            <button className="btn btn-success" onClick={confirm}><Check  /> Cerrar caja</button>
          </div>
        </>
      );
}
