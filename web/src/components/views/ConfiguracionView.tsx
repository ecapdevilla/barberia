import type { AppState } from "@/lib/types";
import { TUTORIAL_URL } from "@/lib/utils";
import { Pencil, Plus, Package, PlayCircle } from "lucide-react";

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
          <div className="card u5a1hc4" >
            <h2 className="un0oy8r">Códigos de invitación (master)</h2>
            <p className="ui8gzvm">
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

        <div className="card u5a1hc4" >
          <h2 className="un0oy8r">Mi barbería</h2>
          <div className="u1dapaok">
            <div><strong>Nombre:</strong> {state.organizacion?.nombre || "-"}</div>
            <div><strong>Slug:</strong> {state.organizacion?.slug || "-"}</div>
            <div><strong>WhatsApp del administrador:</strong> {state.organizacion?.whatsappAdminPhone || "Sin configurar"}</div>
          </div>
          <button className="btn btn-primary btn-sm" onClick={openOrgModal}><Pencil /> Editar datos</button>
        </div>

        {isMaster && (
          <div className="card u5a1hc4" >
            <h2 className="un0oy8r">Crear usuario</h2>
            <p className="ui8gzvm">
              Crea un usuario en Supabase Auth y le asigna perfil de barbería. Requiere
              <code className="u8nqn2q">SUPABASE_SERVICE_ROLE_KEY</code> en el servidor (Vercel).
            </p>
            <button className="btn btn-primary" onClick={openCreateUserModal}><Plus /> Nuevo usuario</button>
          </div>
        )}
        <div className="grid grid-2 u5a1hc4" >
          <div className="card">
            <h2 className="un0oy8r">Enlace de reservas (clientes)</h2>
            <p className="ui8gzvm">
              Comparte este enlace para que tus clientes agenden citas en línea.
            </p>
            <div className="uashrni">
              <code className="ujopp6u">
                {typeof window !== "undefined" ? window.location.origin : ""}/reservar/{state.organizacion?.slug || "tu-slug"}
              </code>
              <button className="btn btn-ghost btn-sm" onClick={() => {
                const url = (typeof window !== "undefined" ? window.location.origin : "") + "/reservar/" + (state.organizacion?.slug || "");
                navigator.clipboard.writeText(url).then(() => toast("Enlace copiado", "success")).catch(() => toast("No se pudo copiar", "error"));
              }}>Copiar</button>
            </div>
          </div>

          <div className="card">
            <h2 className="un0oy8r">Respaldo de datos</h2>
            <p className="ui8gzvm">
              Descarga un JSON con todos los datos actuales (barberos, servicios, productos, clientes, citas, pagos, ventas, cierres).
            </p>
            <button className="btn btn-success" onClick={exportarRespaldo}><Package /> Descargar respaldo (JSON)</button>
          </div>
        </div>

        <div className="card u5a1hc4" >
          <h2 className="un0oy8r">Tutorial del sistema</h2>
          <p className="ui8gzvm">
            Mira la guía completa en video: agenda, reservas en línea, mostrador, clientes, productos, ventas, caja, reportes y configuración.
          </p>
          <a className="btn btn-primary" href={TUTORIAL_URL} target="_blank" rel="noopener noreferrer"><PlayCircle /> Ver tutorial en YouTube</a>
        </div>

        <div className="card u5a1hc4" >
          <h2 className="un0oy8r">Exportar CSV</h2>
          <p className="ui8gzvm">
            Descarga los datos en formato CSV para abrir en Excel.
          </p>
          <div className="u1kixvk5">
            <button className="btn btn-ghost btn-sm" onClick={() => exportarCSV("ventas")}>Ventas</button>
            <button className="btn btn-ghost btn-sm" onClick={() => exportarCSV("pagos")}>Pagos</button>
            <button className="btn btn-ghost btn-sm" onClick={() => exportarCSV("citas")}>Citas</button>
          </div>
        </div>

        <div className="card">
          <h2 className="un0oy8r">Información del sistema</h2>
          <div className="u2dan8h">
            <div><strong>Schema:</strong> barberia (proyecto Supabase compartido)</div>
            <div><strong>Usuario actual:</strong> {state.currentUser.nombre} ({state.currentUser.rol})</div>
            <div><strong>Barberos:</strong> {state.barberos.length} · <strong>Servicios:</strong> {state.servicios.length} · <strong>Productos:</strong> {state.productos.length}</div>
            <div><strong>Clientes:</strong> {state.clientes.length} · <strong>Citas:</strong> {state.citas.length} · <strong>Ventas:</strong> {state.ventas.length}</div>
            <div className="u1ha0sro">
              Para respaldo completo de la BD (SQL dump), usa Supabase Dashboard → Database → Backups, o pg_dump con la connection string.
            </div>
          </div>
        </div>
      </div>
    );
}
