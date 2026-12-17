import type { AppState } from "@/lib/types";
import { Pencil, Plus, Package } from "lucide-react";

const errMsg = (e: unknown) =>
  e instanceof Error ? e.message : typeof e === "string" ? e : "Error inesperado";

type Props = {
  state: AppState;
  onEditOrg: () => void;
  onCreateUser: () => void;
  onExportBackup: () => void;
  onExportCSV: (tipo: "ventas" | "pagos" | "citas") => void;
  toast: (msg: string, type?: "success" | "error" | "info") => void;
};

export function ConfiguracionView(props: Props) {
  const { state, onEditOrg: openOrgModal, onCreateUser: openCreateUserModal, onExportBackup: exportarRespaldo, onExportCSV: exportarCSV, toast } = props;
    const isMaster = state.currentUser.master === true;
    return (
      <div className="view">
        {isMaster && (
          <div className="card" style={{ marginBottom: 20 }}>
            <h3 style={{ fontSize: 15, fontWeight: 800, marginBottom: 8 }}>Códigos de invitación (master)</h3>
            <p style={{ fontSize: 13, color: "var(--text-3)", marginBottom: 14 }}>
              Genera un código para que otra persona pueda crear su barbería. Compártelo con el cliente.
            </p>
            <button className="btn btn-primary btn-sm" onClick={async () => {
              try {
                const { generarInvitacion } = await import("@/lib/data");
                const code = await generarInvitacion(30);
                toast("Código generado: " + code, "success");
                await navigator.clipboard.writeText(code).catch(() => {});
              } catch (e) {
                toast(errMsg(e), "error");
              }
            }}>Generar código (30 días)</button>
          </div>
        )}

        <div className="card" style={{ marginBottom: 20 }}>
          <h3 style={{ fontSize: 15, fontWeight: 800, marginBottom: 8 }}>Mi barbería</h3>
          <div style={{ fontSize: 13, color: "var(--text-2)", lineHeight: 1.8, marginBottom: 12 }}>
            <div><strong>Nombre:</strong> {state.organizacion?.nombre || "—"}</div>
            <div><strong>Slug:</strong> {state.organizacion?.slug || "—"}</div>
          </div>
          <button className="btn btn-primary btn-sm" onClick={openOrgModal}><Pencil /> Editar datos</button>
        </div>

        {isMaster && (
          <div className="card" style={{ marginBottom: 20 }}>
            <h3 style={{ fontSize: 15, fontWeight: 800, marginBottom: 8 }}>Crear usuario</h3>
            <p style={{ fontSize: 13, color: "var(--text-3)", marginBottom: 14 }}>
              Crea un usuario en Supabase Auth y le asigna perfil de barbería. Requiere
              <code style={{ margin: "0 4px" }}>SUPABASE_SERVICE_ROLE_KEY</code> en el servidor (Vercel).
            </p>
            <button className="btn btn-primary" onClick={openCreateUserModal}><Plus /> Nuevo usuario</button>
          </div>
        )}
        <div className="grid grid-2" style={{ marginBottom: 20 }}>
          <div className="card">
            <h3 style={{ fontSize: 15, fontWeight: 800, marginBottom: 8 }}>Enlace de reservas (clientes)</h3>
            <p style={{ fontSize: 13, color: "var(--text-3)", marginBottom: 14 }}>
              Comparte este enlace para que tus clientes agenden citas en línea.
            </p>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <code style={{ background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 8, padding: "8px 12px", fontSize: 13, color: "var(--text)", flex: 1, minWidth: 200, overflow: "hidden", textOverflow: "ellipsis" }}>
                {typeof window !== "undefined" ? window.location.origin : ""}/reservar/{state.organizacion?.slug || "tu-slug"}
              </code>
              <button className="btn btn-ghost btn-sm" onClick={() => {
                const url = (typeof window !== "undefined" ? window.location.origin : "") + "/reservar/" + (state.organizacion?.slug || "");
                navigator.clipboard.writeText(url).then(() => toast("Enlace copiado", "success")).catch(() => toast("No se pudo copiar", "error"));
              }}>Copiar</button>
            </div>
          </div>

          <div className="card">
            <h3 style={{ fontSize: 15, fontWeight: 800, marginBottom: 8 }}>Respaldo de datos</h3>
            <p style={{ fontSize: 13, color: "var(--text-3)", marginBottom: 14 }}>
              Descarga un JSON con todos los datos actuales (barberos, servicios, productos, clientes, citas, pagos, ventas, cierres).
            </p>
            <button className="btn btn-success" onClick={exportarRespaldo}><Package /> Descargar respaldo (JSON)</button>
          </div>
        </div>

        <div className="card" style={{ marginBottom: 20 }}>
          <h3 style={{ fontSize: 15, fontWeight: 800, marginBottom: 8 }}>Exportar CSV</h3>
          <p style={{ fontSize: 13, color: "var(--text-3)", marginBottom: 14 }}>
            Descarga los datos en formato CSV para abrir en Excel.
          </p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button className="btn btn-ghost btn-sm" onClick={() => exportarCSV("ventas")}>Ventas</button>
            <button className="btn btn-ghost btn-sm" onClick={() => exportarCSV("pagos")}>Pagos</button>
            <button className="btn btn-ghost btn-sm" onClick={() => exportarCSV("citas")}>Citas</button>
          </div>
        </div>

        <div className="card">
          <h3 style={{ fontSize: 15, fontWeight: 800, marginBottom: 8 }}>Información del sistema</h3>
          <div style={{ fontSize: 13, color: "var(--text-2)", lineHeight: 1.8 }}>
            <div><strong>Schema:</strong> barberia (proyecto Supabase compartido)</div>
            <div><strong>Usuario actual:</strong> {state.currentUser.nombre} ({state.currentUser.rol})</div>
            <div><strong>Barberos:</strong> {state.barberos.length} · <strong>Servicios:</strong> {state.servicios.length} · <strong>Productos:</strong> {state.productos.length}</div>
            <div><strong>Clientes:</strong> {state.clientes.length} · <strong>Citas:</strong> {state.citas.length} · <strong>Ventas:</strong> {state.ventas.length}</div>
            <div style={{ marginTop: 8, color: "var(--text-3)", fontSize: 12 }}>
              Para respaldo completo de la BD (SQL dump), usa Supabase Dashboard → Database → Backups, o pg_dump con la connection string.
            </div>
          </div>
        </div>
      </div>
    );
}
