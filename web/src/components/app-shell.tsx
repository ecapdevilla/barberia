"use client";

import { useState, useEffect, useCallback } from "react";
import type { AppState, Profile } from "@/lib/types";
import { uid, fmtMoney, fmtDateLong, fmtDateShort, toMin, toHHMM, initials, byId, todayStr, hasOverlap, contrastTextColor } from "@/lib/utils";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase/client";
import {
  loadAppState,
  createCita,
  updateCita,
  deleteCita as apiDeleteCita,
  registrarPago,
  cerrarCaja,
  createCliente,
  updateCliente,
  deleteCliente as apiDeleteCliente,
  createServicio,
  updateServicio,
  deleteServicio as apiDeleteServicio,
  createProducto,
  updateProducto,
  deleteProducto as apiDeleteProducto,
  crearVenta,
  createBarbero,
  updateBarbero,
  deleteBarbero,
  createGasto,
  deleteGasto,
  getUserOrgs,
  cambiarOrgActiva,
} from "@/lib/data";
import { LoginScreen, LoadingScreen, ConfigScreen, NoProfileScreen, CreateOrgScreen } from "./auth-screens";
import dynamic from "next/dynamic";
import { DashboardView } from "./views/DashboardView";
import { AgendaView } from "./views/AgendaView";
import { ClientesView } from "./views/ClientesView";
import { ServiciosView } from "./views/ServiciosView";
import { ProductosView } from "./views/ProductosView";
import { VentasView } from "./views/VentasView";
import { BarberosView } from "./views/BarberosView";
import { CajaView } from "./views/CajaView";

const ReportesView = dynamic(() => import("./views/ReportesView").then((m) => m.ReportesView), {
  loading: () => <div className="view"><div className="empty"><p>Cargando reportes...</p></div></div>,
});
const AnalisisView = dynamic(() => import("./views/AnalisisView").then((m) => m.AnalisisView), {
  loading: () => <div className="view"><div className="empty"><p>Cargando análisis...</p></div></div>,
});
const ConfiguracionView = dynamic(() => import("./views/ConfiguracionView").then((m) => m.ConfiguracionView), {
  loading: () => <div className="view"><div className="empty"><p>Cargando configuración...</p></div></div>,
});
const GastosView = dynamic(() => import("./views/GastosView").then((m) => m.GastosView), {
  loading: () => <div className="view"><div className="empty"><p>Cargando gastos...</p></div></div>,
});
const LiquidacionView = dynamic(() => import("./views/LiquidacionView").then((m) => m.LiquidacionView), {
  loading: () => <div className="view"><div className="empty"><p>Cargando liquidación...</p></div></div>,
});
import {
  Plus, Pencil, Trash2, X, Check, ChevronLeft, ChevronRight, Search,
  LayoutDashboard, Calendar, Users, Scissors, User, Wallet, BarChart3,
  Menu, CalendarDays,
  XCircle, CheckCircle2, Info, AlertTriangle, Package, ShoppingBag,
  LogOut, RefreshCw, TrendingUp, Settings, Receipt, HandCoins
} from "lucide-react";

const VIEW_META: Record<string, { title: string; sub: string }> = {
  dashboard: { title: "Dashboard", sub: "Resumen del día" },
  agenda: { title: "Agenda", sub: "Citas por barbero" },
  clientes: { title: "Clientes", sub: "Base de datos" },
  servicios: { title: "Servicios", sub: "Catálogo y precios" },
  productos: { title: "Productos", sub: "Inventario y precios" },
  ventas: { title: "Ventas", sub: "Venta de productos" },
  barberos: { title: "Barberos", sub: "Equipo de trabajo" },
  caja: { title: "Caja", sub: "Cobros y cierre del día" },
  reportes: { title: "Reportes", sub: "Métricas del negocio" },
  analisis: { title: "Análisis", sub: "Análisis avanzado de datos" },
  config: { title: "Configuración", sub: "Usuarios, respaldo y ajustes" },
  gastos: { title: "Gastos", sub: "Gastos y compras" },
  liquidacion: { title: "Liquidación", sub: "Liquidación de barberos" },
};

type Toast = { id: string; msg: string; type: "success" | "error" | "info" };

function emptyState(profile: Profile): AppState {
  return {
    currentUser: {
      id: profile.id,
      nombre: profile.nombre,
      rol: profile.rol,
      avatar: initials(profile.nombre),
      barberoId: profile.barbero_id ?? undefined,
      organizacionId: profile.organizacion_id ?? undefined,
    },
    organizacion: null,
    barberos: [],
    servicios: [],
    productos: [],
    clientes: [],
    citas: [],
    pagos: [],
    ventas: [],
    cierres: [],
    gastos: [],
  };
}

const errMsg = (e: unknown) =>
  e instanceof Error ? e.message : typeof e === "string" ? e : "Error inesperado";

export default function AppShell() {
  const [sessionUser, setSessionUser] = useState<{ id: string; email?: string } | null | undefined>(undefined);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [checkingProfile, setCheckingProfile] = useState(true);

  useEffect(() => {
    let alive = true;
    const sb = getSupabase();

    sb.auth.getSession().then(({ data }) => {
      if (!alive) return;
      setSessionUser(
        data.session
          ? { id: data.session.user.id, email: data.session.user.email ?? undefined }
          : null
      );
    });

    const { data: sub } = sb.auth.onAuthStateChange((_event, session) => {
      if (!alive) return;
      setSessionUser(
        session ? { id: session.user.id, email: session.user.email ?? undefined } : null
      );
    });

    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let alive = true;
    if (!sessionUser) {
      setProfile(null);
      setCheckingProfile(false);
      return;
    }

    setCheckingProfile(true);
    getSupabase()
      .from("profiles")
      .select("id, nombre, rol, barbero_id, organizacion_id, activo, master")
      .eq("id", sessionUser.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!alive) return;
        if (error) {
          setProfileError(error.message);
          setProfile(null);
        } else {
          const p = data as Profile | null;
          setProfile(p && p.activo ? p : null);
          setProfileError(p && !p.activo ? "Tu perfil está inactivo." : null);
        }
        setCheckingProfile(false);
      });

    return () => {
      alive = false;
    };
  }, [sessionUser]);

  const signOut = useCallback(async () => {
    await getSupabase().auth.signOut();
    setProfile(null);
    setSessionUser(null);
  }, []);

  if (!isSupabaseConfigured) return <ConfigScreen />;
  if (sessionUser === undefined) return <LoadingScreen label="Conectando con Supabase..." />;
  if (!sessionUser) return <LoginScreen />;
  if (checkingProfile) return <LoadingScreen label="Cargando perfil..." />;
  if (!profile && profileError) {
    return (
      <NoProfileScreen
        email={sessionUser.email}
        error={profileError}
        onSignOut={() => void signOut()}
      />
    );
  }

  if (!profile || !profile.organizacion_id) {
    return (
      <CreateOrgScreen
        onCreated={() => { window.location.reload(); }}
        onSignOut={() => void signOut()}
      />
    );
  }

  return <BarberiaApp profile={profile} onSignOut={signOut} />;
}

function BarberiaApp({ profile, onSignOut }: { profile: Profile; onSignOut: () => Promise<void> }) {
  const [state, setState] = useState<AppState>(() => emptyState(profile));
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [view, setView] = useState("dashboard");
  const [agendaDate, setAgendaDate] = useState(() => todayStr());
  const [modal, setModal] = useState<React.ReactNode | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [searchCliente, setSearchCliente] = useState("");
  const [userOrgs, setUserOrgs] = useState<{ id: string; nombre: string; slug: string; rol: string }[]>([]);
  const [analisisPeriodo, setAnalisisPeriodo] = useState<"7" | "30" | "all">("7");
  const [analisisBarbero, setAnalisisBarbero] = useState<string>("");
  const [reportesDesde, setReportesDesde] = useState<string>("");
  const [reportesHasta, setReportesHasta] = useState<string>("");
  const [reportesBarbero, setReportesBarbero] = useState<string>("");
  const [reportesMetodo, setReportesMetodo] = useState<string>("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const reload = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const next = await loadAppState(profile);
        setState(next);
        setLoadError(null);
        setHasLoaded(true);
      } catch (e) {
        setLoadError(errMsg(e));
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [profile]
  );

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    if (profile.id) {
      getUserOrgs(profile.id).then(setUserOrgs).catch(() => setUserOrgs([]));
    }
  }, [profile.id]);

  const toast = useCallback((msg: string, type: Toast["type"] = "success") => {
    const id = uid("t");
    setToasts((prev) => [...prev, { id, msg, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3200);
  }, []);

  const openModal = useCallback((node: React.ReactNode) => setModal(node), []);
  const closeModal = useCallback(() => setModal(null), []);

  const today = todayStr();

  const handleSignOut = () => {
    if (!confirm("¿Cerrar sesión?")) return;
    void onSignOut();
  };

  const setViewFn = (v: string) => {
    setView(v);
    setSidebarOpen(false);
  };

  // ---------- MODAL CONTENT BUILDERS ----------
  // We'll inline modal openers below.

  const renderSidebar = () => (
    <aside className={"sidebar" + (sidebarOpen ? " open" : "")}>
      <div className="brand">
        <div className="brand-logo">B</div>
        <div className="brand-text">
          <div className="brand-title">{state.organizacion?.nombre || "Barbería El Corte"}</div>
          <div className="brand-sub">Sistema de gestión</div>
        </div>
      </div>
      {userOrgs.length > 1 && (
        <div style={{ padding: "0 12px 12px" }}>
          <select
            value={state.organizacion?.id || ""}
            onChange={async (e) => {
              try {
                await cambiarOrgActiva(e.target.value);
                window.location.reload();
              } catch (err) {
                toast(errMsg(err), "error");
              }
            }}
            style={{ width: "100%", padding: "6px 8px", borderRadius: 8, background: "var(--surface-2)", border: "1px solid var(--border)", color: "var(--text)", fontSize: 12 }}
          >
            {userOrgs.map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}
          </select>
        </div>
      )}
      <div className="nav-section-label">Principal</div>
      <button className={"nav-item" + (view === "dashboard" ? " active" : "")} onClick={() => setViewFn("dashboard")}>
        <LayoutDashboard  />
        <span>Dashboard</span>
      </button>
      <button className={"nav-item" + (view === "agenda" ? " active" : "")} onClick={() => setViewFn("agenda")}>
        <Calendar  />
        <span>Agenda</span>
      </button>
      <button className={"nav-item" + (view === "clientes" ? " active" : "")} onClick={() => setViewFn("clientes")}>
        <Users  />
        <span>Clientes</span>
      </button>
      <div className="nav-section-label">Ventas y Caja</div>
      <button className={"nav-item" + (view === "ventas" ? " active" : "")} onClick={() => setViewFn("ventas")}>
        <ShoppingBag />
        <span>Ventas</span>
      </button>
      <button className={"nav-item" + (view === "caja" ? " active" : "")} onClick={() => setViewFn("caja")}>
        <Wallet  />
        <span>Caja</span>
      </button>
      <button className={"nav-item" + (view === "gastos" ? " active" : "")} onClick={() => setViewFn("gastos")}>
        <Receipt  />
        <span>Gastos</span>
      </button>
      <div className="nav-section-label">Equipo</div>
      <button className={"nav-item" + (view === "barberos" ? " active" : "")} onClick={() => setViewFn("barberos")}>
        <User  />
        <span>Barberos</span>
      </button>
      <button className={"nav-item" + (view === "liquidacion" ? " active" : "")} onClick={() => setViewFn("liquidacion")}>
        <HandCoins  />
        <span>Liquidación</span>
      </button>
      <div className="nav-section-label">Catálogo</div>
      <button className={"nav-item" + (view === "servicios" ? " active" : "")} onClick={() => setViewFn("servicios")}>
        <Scissors  />
        <span>Servicios</span>
      </button>
      <button className={"nav-item" + (view === "productos" ? " active" : "")} onClick={() => setViewFn("productos")}>
        <Package />
        <span>Productos</span>
      </button>
      <div className="nav-section-label">Análisis</div>
      <button className={"nav-item" + (view === "reportes" ? " active" : "")} onClick={() => setViewFn("reportes")}>
        <BarChart3  />
        <span>Reportes</span>
      </button>
      <button className={"nav-item" + (view === "analisis" ? " active" : "")} onClick={() => setViewFn("analisis")}>
        <TrendingUp  />
        <span>Análisis</span>
      </button>
      <div className="nav-section-label">Sistema</div>
      <button className={"nav-item" + (view === "config" ? " active" : "")} onClick={() => setViewFn("config")}>
        <Settings  />
        <span>Configuración</span>
      </button>
      <div className="sidebar-footer">
        <div className="user-chip" onClick={handleSignOut} title="Cerrar sesión">
          <div className="user-avatar" style={{ background: "linear-gradient(135deg,#06b6d4,#3b82f6)" }}>
            {state.currentUser.avatar || initials(state.currentUser.nombre)}
          </div>
          <div className="user-info">
            <div className="user-name">{state.currentUser.nombre}</div>
            <div className="user-role">{state.currentUser.rol === "admin" ? "Administrador" : "Barbero"}</div>
          </div>
          <LogOut style={{ width: 16, height: 16, marginLeft: "auto", color: "var(--text-3)" }} />
        </div>
      </div>
    </aside>
  );

  // ---------- AGENDA ----------
  const shiftDate = (delta: number) => {
    const d = new Date(agendaDate + "T12:00:00");
    d.setDate(d.getDate() + delta);
    setAgendaDate(d.toISOString().split("T")[0]);
  };

  const openCitaModal = (editId: string | null = null, preselectBarbero: string | null = null, preselectFecha: string | null = null, preselectHora: string | null = null) => {
    const isEdit = !!editId;
    const cita = editId ? byId(state.citas, editId) : null;
    const clientesOpts = state.clientes;
    const barberosOpts = state.barberos;
    const serviciosOpts = state.servicios;

    const Modal = () => {
      const [clienteId, setClienteId] = useState(cita?.clienteId || state.clientes[0]?.id || "");
      const [barberoId, setBarberoId] = useState(cita?.barberoId || preselectBarbero || state.barberos[0]?.id || "");
      const [servicioId, setServicioId] = useState(cita?.servicioId || state.servicios[0]?.id || "");
      const [fecha, setFecha] = useState(cita?.fecha || preselectFecha || agendaDate);
      const [hora, setHora] = useState(cita?.hora || preselectHora || "10:00");
      const [estado, setEstado] = useState(cita?.estado || "pendiente");
      const [overlap, setOverlap] = useState(false);

      const svc = byId(state.servicios, servicioId);
      const validate = () => {
        if (!svc || !hora || !fecha) return;
        const startMin = toMin(hora);
        const endMin = startMin + (svc?.duracion || 0);
        const horaFin = toHHMM(endMin);
        const o = hasOverlap(state.citas, barberoId, fecha, hora, horaFin, editId);
        setOverlap(o);
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
      useEffect(() => { validate(); }, [barberoId, servicioId, fecha, hora]);

      const save = async () => {
        if (!svc) return;
        if (!clienteId || !barberoId || !servicioId) {
          toast("Faltan datos de la cita", "error");
          return;
        }
        const startMin = toMin(hora);
        const horaFin = toHHMM(startMin + svc.duracion);
        if (hasOverlap(state.citas, barberoId, fecha, hora, horaFin, editId)) {
          toast("Este horario ya está ocupado", "error");
          return;
        }
        try {
          const input = { clienteId, barberoId, servicioId, fecha, hora, horaFin, estado };
          if (editId) {
            await updateCita(editId, input);
            toast("Cita actualizada", "success");
          } else {
            await createCita(input);
            toast("Cita creada", "success");
          }
          await reload(true);
          closeModal();
        } catch (e) {
          toast(errMsg(e), "error");
        }
      };

      const del = async () => {
        if (!editId || !confirm("¿Eliminar esta cita?")) return;
        try {
          await apiDeleteCita(editId);
          await reload(true);
          closeModal();
          toast("Cita eliminada", "info");
        } catch (e) {
          toast(errMsg(e), "error");
        }
      };

      return (
        <>
          <div className="modal-header">
            <div>
              <h2 id="modal-title" className="modal-title">{isEdit ? "Editar cita" : "Nueva cita"}</h2>
              <div className="modal-sub">{isEdit ? "Modifica los detalles" : "Agenda un nuevo turno"}</div>
            </div>
            <button type="button" className="modal-close" aria-label="Cerrar" onClick={closeModal}><X  /></button>
          </div>
          <div className="modal-body">
            <div className="field">
              <label htmlFor="modal-field-1">Cliente</label>
              <select id="modal-field-1" value={clienteId} onChange={(e) => setClienteId(e.target.value)}>
                {clientesOpts.map((c) => <option key={c.id} value={c.id}>{c.nombre} — {c.telefono}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="modal-field-2">Barbero</label>
              <select id="modal-field-2" value={barberoId} onChange={(e) => setBarberoId(e.target.value)}>
                {barberosOpts.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="modal-field-3">Servicio</label>
              <select id="modal-field-3" value={servicioId} onChange={(e) => setServicioId(e.target.value)}>
                {serviciosOpts.map((s) => <option key={s.id} value={s.id}>{s.nombre} — {fmtMoney(s.precio)} ({s.duracion}min)</option>)}
              </select>
            </div>
            <div className="field-row">
              <div className="field">
                <label htmlFor="modal-field-4">Fecha</label>
                <input id="modal-field-4" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="modal-field-5">Hora inicio</label>
                <input id="modal-field-5" type="time" value={hora} step={900} onChange={(e) => setHora(e.target.value)} />
              </div>
            </div>
            <div className="field">
              <label htmlFor="modal-field-6">Estado</label>
              <select id="modal-field-6" value={estado} onChange={(e) => setEstado(e.target.value)}>
                <option value="pendiente">Pendiente</option>
                <option value="confirmada">Confirmada</option>
                <option value="atendida">Atendida</option>
                <option value="no_show">No-show</option>
                <option value="cancelada">Cancelada</option>
              </select>
            </div>
            <div className={"error-text" + (overlap ? " show" : "")}><AlertTriangle /> Este horario ya está ocupado para este barbero.</div>
          </div>
          <div className="modal-footer">
            {isEdit && <button className="btn btn-danger btn-sm" onClick={del} style={{ marginRight: "auto" }}><Trash2 /> Eliminar</button>}
            <button className="btn btn-ghost" onClick={closeModal}><X  /> Cancelar</button>
            <button className="btn btn-primary" onClick={save} disabled={overlap} style={overlap ? { opacity: 0.5, cursor: "not-allowed" } : {}}>{isEdit ? <><Check  /> Guardar cambios</> : <><Plus  /> Crear cita</>}</button>
          </div>
        </>
      );
    };

    openModal(<Modal />);
  };

  const openCitaDetail = (id: string) => {
    const c = byId(state.citas, id)!;
    const cli = byId(state.clientes, c.clienteId)!;
    const bar = byId(state.barberos, c.barberoId)!;
    const svc = byId(state.servicios, c.servicioId)!;
    const pago = state.pagos.find((p) => p.citaId === id);

    const Modal = () => (
      <>
        <div className="modal-header">
          <div>
            <h2 id="modal-title" className="modal-title">{cli.nombre}</h2>
            <div className="modal-sub">{svc.nombre} · {fmtMoney(svc.precio)}</div>
          </div>
          <button type="button" className="modal-close" aria-label="Cerrar" onClick={closeModal}><X  /></button>
        </div>
        <div className="modal-body">
          <div style={{ display: "flex", gap: 10, alignItems: "center", padding: 14, background: "var(--surface-2)", borderRadius: 12 }}>
            <div className="avatar" style={{ background: bar.color, color: contrastTextColor(bar.color) }}>{initials(bar.nombre)}</div>
            <div>
              <div style={{ fontWeight: 600, fontSize: 13 }}>{bar.nombre}</div>
              <div style={{ fontSize: 12, color: "var(--text-3)" }}>Barbero</div>
            </div>
            <div style={{ marginLeft: "auto", textAlign: "right" }}>
              <div style={{ fontWeight: 700 }}>{c.hora} – {c.horaFin}</div>
              <div style={{ fontSize: 12, color: "var(--text-3)" }}>{fmtDateShort(c.fecha)}</div>
            </div>
          </div>
          <div>
            <span className={"badge " + c.estado}>{c.estado}</span>
            {pago && <span className="badge atendida" style={{ marginLeft: 8 }}>Pagado {fmtMoney(pago.monto)}</span>}
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {c.estado === "atendida" && !pago && (
              <button className="btn btn-success" onClick={() => { closeModal(); openPagoModal(id); }}><Check /> Registrar pago</button>
            )}
            <button className="btn btn-ghost" onClick={() => { closeModal(); openVentaModal(c.clienteId, c.barberoId, c.id); }}><ShoppingBag /> Vender producto</button>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-danger btn-sm" onClick={() => deleteCita(id)} style={{ marginRight: "auto" }}><Trash2 /> Eliminar</button>
          <button className="btn btn-ghost" onClick={closeModal}><X /> Cerrar</button>
          <button className="btn btn-primary" onClick={() => { closeModal(); openCitaModal(id); }}><Pencil  /> Editar</button>
        </div>
      </>
    );
    openModal(<Modal />);
  };

  const deleteCita = async (id: string) => {
    if (!confirm("¿Eliminar esta cita?")) return;
    try {
      await apiDeleteCita(id);
      await reload(true);
      closeModal();
      toast("Cita eliminada", "info");
    } catch (e) {
      toast(errMsg(e), "error");
    }
  };

  const openWalkInModal = () => {
    const Modal = () => {
      const [clienteId, setClienteId] = useState("");
      const [barberoId, setBarberoId] = useState(state.currentUser.barberoId || "");
      const [servicioId, setServicioId] = useState("");
      const [metodo, setMetodo] = useState("efectivo");
      const svc = byId(state.servicios, servicioId);
      const save = async () => {
        if (!barberoId || !servicioId || !svc) {
          toast("Selecciona barbero y servicio", "error");
          return;
        }
        const now = new Date();
        const hh = String(now.getHours()).padStart(2, "0");
        const mm = String(now.getMinutes()).padStart(2, "0");
        const hora = hh + ":" + mm;
        const horaFin = toHHMM(toMin(hora) + svc.duracion);
        const fecha = todayStr();
        try {
          const citaId = await createCita({
            clienteId: clienteId || null,
            barberoId,
            servicioId,
            fecha,
            hora,
            horaFin,
            estado: "atendida",
          });
          await registrarPago({ citaId, monto: svc.precio, metodo });
          await reload(true);
          closeModal();
          toast("Atención registrada: " + fmtMoney(svc.precio), "success");
        } catch (e) {
          toast(errMsg(e), "error");
        }
      };
      return (
        <>
          <div className="modal-header">
            <div>
              <h2 id="modal-title" className="modal-title">Atención directa (sin cita)</h2>
              <div className="modal-sub">Registra un servicio atendido en el momento y cobra al instante</div>
            </div>
            <button type="button" className="modal-close" aria-label="Cerrar" onClick={closeModal}><X /></button>
          </div>
          <div className="modal-body">
            <div className="field">
              <label htmlFor="modal-field-7">Cliente (opcional)</label>
              <select id="modal-field-7" value={clienteId} onChange={(e) => setClienteId(e.target.value)}>
                <option value="">Sin cliente / mostrador</option>
                {state.clientes.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
              </select>
            </div>
            <div className="field-row">
              <div className="field">
                <label htmlFor="modal-field-8">Barbero</label>
                <select id="modal-field-8" value={barberoId} onChange={(e) => setBarberoId(e.target.value)}>
                  <option value="">Selecciona...</option>
                  {state.barberos.filter((b) => b.activo).map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="modal-field-9">Servicio</label>
                <select id="modal-field-9" value={servicioId} onChange={(e) => setServicioId(e.target.value)}>
                  <option value="">Selecciona...</option>
                  {state.servicios.filter((s) => s.activo).map((s) => <option key={s.id} value={s.id}>{s.nombre} — {fmtMoney(s.precio)}</option>)}
                </select>
              </div>
            </div>
            <div className="field">
              <label htmlFor="modal-field-10">Método de pago</label>
              <select id="modal-field-10" value={metodo} onChange={(e) => setMetodo(e.target.value)}>
                <option value="efectivo">Efectivo</option>
                <option value="nequi">Nequi</option>
                <option value="transferencia">Transferencia</option>
              </select>
            </div>
            {svc && (
              <div style={{ padding: "10px 12px", background: "var(--surface-2)", borderRadius: 10, fontSize: 13, fontWeight: 700 }}>
                Total a cobrar: {fmtMoney(svc.precio)}
              </div>
            )}
          </div>
          <div className="modal-footer">
            <button className="btn btn-ghost" onClick={closeModal}>Cancelar</button>
            <button className="btn btn-success" onClick={save} disabled={!barberoId || !servicioId}><Check /> Cobrar</button>
          </div>
        </>
      );
    };
    openModal(<Modal />);
  };

  const openBarberoModal = (id: string | null = null) => {
    const b = id ? byId(state.barberos, id) : null;
    const Modal = () => {
      const [nombre, setNombre] = useState(b?.nombre || "");
      const [color, setColor] = useState(b?.color || "#8b5cf6");
      const [telefono, setTelefono] = useState(b?.telefono || "");
      const [comision, setComision] = useState(b?.comisionPct ?? 50);
      const [activo, setActivo] = useState(b?.activo ?? true);
      const save = async () => {
        const n = nombre.trim();
        if (!n) { toast("Nombre obligatorio", "error"); return; }
        try {
          if (id) {
            await updateBarbero(id, { nombre: n, color, telefono: telefono.trim(), comisionPct: comision, activo });
            toast("Barbero actualizado", "success");
          } else {
            await createBarbero({ nombre: n, color, telefono: telefono.trim(), comisionPct: comision });
            toast("Barbero creado", "success");
          }
          await reload(true);
          closeModal();
        } catch (e) {
          toast(errMsg(e), "error");
        }
      };
      const del = async () => {
        if (!id || !confirm("Eliminar este barbero?")) return;
        try {
          await deleteBarbero(id);
          await reload(true);
          closeModal();
          toast("Barbero eliminado", "info");
        } catch (e) {
          toast(errMsg(e), "error");
        }
      };
      return (
        <>
          <div className="modal-header">
            <div>
              <h2 id="modal-title" className="modal-title">{b ? "Editar barbero" : "Nuevo barbero"}</h2>
              <div className="modal-sub">Define nombre, color y comision</div>
            </div>
            <button type="button" className="modal-close" aria-label="Cerrar" onClick={closeModal}><X /></button>
          </div>
          <div className="modal-body">
            <div className="field">
              <label htmlFor="modal-field-11">Nombre</label>
              <input id="modal-field-11" type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej: Carlos Ruiz" />
            </div>
            <div className="field-row">
              <div className="field">
                <label htmlFor="modal-field-12">Color</label>
                <input id="modal-field-12" type="color" value={color} onChange={(e) => setColor(e.target.value)} style={{ height: 40, padding: 4 }} />
              </div>
              <div className="field">
                <label htmlFor="modal-field-13">Telefono</label>
                <input id="modal-field-13" type="text" value={telefono} onChange={(e) => setTelefono(e.target.value)} placeholder="300 111 2233" />
              </div>
            </div>
            <div className="field-row">
              <div className="field">
                <label htmlFor="modal-field-14">Comision (%)</label>
                <input id="modal-field-14" type="number" min={0} max={100} value={comision} onChange={(e) => setComision(Number(e.target.value))} />
              </div>
              {b && (
                <div className="field">
                  <label htmlFor="modal-field-15">Activo</label>
                  <select id="modal-field-15" value={activo ? "1" : "0"} onChange={(e) => setActivo(e.target.value === "1")}>
                    <option value="1">Activo</option>
                    <option value="0">Inactivo</option>
                  </select>
                </div>
              )}
            </div>
          </div>
          <div className="modal-footer">
            {b && <button className="btn btn-danger" onClick={del} style={{ marginRight: "auto" }}><Trash2 /> Eliminar</button>}
            <button className="btn btn-ghost" onClick={closeModal}>Cancelar</button>
            <button className="btn btn-primary" onClick={save}><Check /> Guardar</button>
          </div>
        </>
      );
    };
    openModal(<Modal />);
  };

  const openGastoModal = () => {
    const Modal = () => {
      const [fecha, setFecha] = useState(todayStr());
      const [concepto, setConcepto] = useState("");
      const [categoria, setCategoria] = useState("operativo");
      const [monto, setMonto] = useState(0);
      const [barberoId, setBarberoId] = useState("");
      const [productoId, setProductoId] = useState("");
      const [cantidad, setCantidad] = useState(1);
      const [notas, setNotas] = useState("");
      const save = async () => {
        const c = concepto.trim();
        if (!c || monto <= 0) { toast("Concepto y monto obligatorios", "error"); return; }
        if (categoria === "inventario" && (!productoId || cantidad <= 0)) {
          toast("Selecciona producto y cantidad", "error"); return;
        }
        try {
          await createGasto({
            fecha,
            concepto: c,
            categoria,
            monto,
            barberoId: barberoId || null,
            productoId: categoria === "inventario" ? productoId : null,
            cantidad: categoria === "inventario" ? cantidad : 0,
            notas: notas.trim(),
          });
          await reload(true);
          closeModal();
          toast("Gasto registrado", "success");
        } catch (e) {
          toast(errMsg(e), "error");
        }
      };
      return (
        <>
          <div className="modal-header">
            <div>
              <h2 id="modal-title" className="modal-title">Nuevo gasto / compra</h2>
              <div className="modal-sub">Registra un gasto operativo o una compra de inventario</div>
            </div>
            <button type="button" className="modal-close" aria-label="Cerrar" onClick={closeModal}><X /></button>
          </div>
          <div className="modal-body">
            <div className="field-row">
              <div className="field">
                <label htmlFor="modal-field-16">Fecha</label>
                <input id="modal-field-16" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="modal-field-17">Categoria</label>
                <select id="modal-field-17" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
                  <option value="operativo">Operativo (renta, servicios, etc.)</option>
                  <option value="inventario">Compra de inventario</option>
                  <option value="liquidacion">Liquidacion de barbero</option>
                  <option value="otro">Otro</option>
                </select>
              </div>
            </div>
            <div className="field">
              <label htmlFor="modal-field-18">Concepto</label>
              <input id="modal-field-18" type="text" value={concepto} onChange={(e) => setConcepto(e.target.value)} placeholder="Ej: Renta del local" />
            </div>
            <div className="field">
              <label htmlFor="modal-field-19">Monto (COP)</label>
              <input id="modal-field-19" type="number" min={0} value={monto} onChange={(e) => setMonto(Number(e.target.value))} />
            </div>
            {categoria === "inventario" && (
              <div className="field-row">
                <div className="field">
                  <label htmlFor="modal-field-20">Producto</label>
                  <select id="modal-field-20" value={productoId} onChange={(e) => setProductoId(e.target.value)}>
                    <option value="">Selecciona...</option>
                    {state.productos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="modal-field-21">Cantidad</label>
                  <input id="modal-field-21" type="number" min={1} value={cantidad} onChange={(e) => setCantidad(Number(e.target.value))} />
                </div>
              </div>
            )}
            <div className="field">
              <label htmlFor="modal-field-22">Barbero (opcional)</label>
              <select id="modal-field-22" value={barberoId} onChange={(e) => setBarberoId(e.target.value)}>
                <option value="">Sin barbero</option>
                {state.barberos.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="modal-field-23">Notas</label>
              <input id="modal-field-23" type="text" value={notas} onChange={(e) => setNotas(e.target.value)} placeholder="Observaciones..." />
            </div>
          </div>
          <div className="modal-footer">
            <button className="btn btn-ghost" onClick={closeModal}>Cancelar</button>
            <button className="btn btn-primary" onClick={save}><Check /> Registrar gasto</button>
          </div>
        </>
      );
    };
    openModal(<Modal />);
  };

  const openOrgModal = () => {
    const org = state.organizacion;
    if (!org) return;
    const Modal = () => {
      const [nombre, setNombre] = useState(org.nombre);
      const [telefono, setTelefono] = useState("");
      const [direccion, setDireccion] = useState("");
      const [saving, setSaving] = useState(false);
      const save = async () => {
        const n = nombre.trim();
        if (!n) { toast("Nombre obligatorio", "error"); return; }
        setSaving(true);
        try {
          const { error } = await getSupabase()
            .from("organizaciones")
            .update({ nombre: n, telefono: telefono.trim() || null, direccion: direccion.trim() || null })
            .eq("id", org.id);
          if (error) throw new Error(error.message);
          await reload(true);
          closeModal();
          toast("Barbería actualizada", "success");
        } catch (e) {
          toast(errMsg(e), "error");
        } finally {
          setSaving(false);
        }
      };
      return (
        <>
          <div className="modal-header">
            <div>
              <h2 id="modal-title" className="modal-title">Editar barbería</h2>
              <div className="modal-sub">Datos de tu organización</div>
            </div>
            <button type="button" className="modal-close" aria-label="Cerrar" onClick={closeModal}><X /></button>
          </div>
          <div className="modal-body">
            <div className="field">
              <label htmlFor="modal-field-24">Nombre</label>
              <input id="modal-field-24" type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="modal-field-25">Teléfono</label>
              <input id="modal-field-25" type="text" value={telefono} onChange={(e) => setTelefono(e.target.value)} placeholder="300 111 2233" />
            </div>
            <div className="field">
              <label htmlFor="modal-field-26">Dirección</label>
              <input id="modal-field-26" type="text" value={direccion} onChange={(e) => setDireccion(e.target.value)} placeholder="Calle 123 #45-67" />
            </div>
          </div>
          <div className="modal-footer">
            <button className="btn btn-ghost" onClick={closeModal}>Cancelar</button>
            <button className="btn btn-primary" onClick={save} disabled={saving}>
              {saving ? "Guardando..." : "Guardar"}
            </button>
          </div>
        </>
      );
    };
    openModal(<Modal />);
  };

  const openPagoModal = (citaId: string) => {
    const c = byId(state.citas, citaId)!;
    const svc = byId(state.servicios, c.servicioId)!;
    const cli = byId(state.clientes, c.clienteId)!;

    const Modal = () => {
      const [monto, setMonto] = useState(svc.precio);
      const [metodo, setMetodo] = useState("efectivo");
      const save = async () => {
        if (!monto || monto <= 0) { toast("Monto inválido", "error"); return; }
        try {
          await registrarPago({ citaId, monto, metodo });
          await reload(true);
          closeModal();
          toast("Pago registrado: " + fmtMoney(monto), "success");
        } catch (e) {
          toast(errMsg(e), "error");
        }
      };
      return (
        <>
          <div className="modal-header">
            <div>
              <h2 id="modal-title" className="modal-title">Registrar pago</h2>
              <div className="modal-sub">{cli.nombre} · {svc.nombre}</div>
            </div>
            <button type="button" className="modal-close" aria-label="Cerrar" onClick={closeModal}><X  /></button>
          </div>
          <div className="modal-body">
            <div className="field">
              <label htmlFor="modal-field-27">Monto</label>
              <input id="modal-field-27" type="number" value={monto} min={0} onChange={(e) => setMonto(Number(e.target.value))} />
            </div>
            <div className="field">
              <label htmlFor="modal-field-28">Método de pago</label>
              <select id="modal-field-28" value={metodo} onChange={(e) => setMetodo(e.target.value)}>
                <option value="efectivo">Efectivo</option>
                <option value="nequi">Nequi</option>
                <option value="transferencia">Transferencia</option>
              </select>
            </div>
          </div>
          <div className="modal-footer">
            <button className="btn btn-ghost" onClick={closeModal}><X  /> Cancelar</button>
            <button className="btn btn-success" onClick={save}><Check  /> Cobrar</button>
          </div>
        </>
      );
    };
    openModal(<Modal />);
  };

  const closeCajaFn = () => {
    const pagosHoy = state.pagos.filter((p) => p.fecha?.startsWith(today));
    const ventasHoy = state.ventas.filter((v) => v.fecha.startsWith(today));
    const movimientos = pagosHoy.length + ventasHoy.length;
    if (!movimientos) { toast("No hay movimientos para cerrar", "error"); return; }
    const totalEfec = pagosHoy.filter((p) => p.metodo === "efectivo").reduce((a, p) => a + p.monto, 0) + ventasHoy.filter((v) => v.metodo === "efectivo").reduce((a, v) => a + v.total, 0);
    const totalDig = pagosHoy.filter((p) => p.metodo !== "efectivo").reduce((a, p) => a + p.monto, 0) + ventasHoy.filter((v) => v.metodo !== "efectivo").reduce((a, v) => a + v.total, 0);

    const Modal = () => {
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
    };
    openModal(<Modal />);
  };

  // ---------- CLIENTES ----------
  const openClienteModal = (id: string | null = null) => {
    const c = id ? byId(state.clientes, id) : null;
    const Modal = () => {
      const [nombre, setNombre] = useState(c?.nombre || "");
      const [telefono, setTelefono] = useState(c?.telefono || "");
      const [notas, setNotas] = useState(c?.notas || "");
      const save = async () => {
        const n = nombre.trim();
        const t = telefono.trim();
        if (!n || !t) { toast("Nombre y teléfono obligatorios", "error"); return; }
        const dup = state.clientes.find((x) => x.telefono === t && x.id !== id);
        if (dup) { toast("Teléfono ya registrado", "error"); return; }
        try {
          if (id) {
            await updateCliente(id, { nombre: n, telefono: t, notas: notas.trim() });
            toast("Cliente actualizado", "success");
          } else {
            await createCliente({ nombre: n, telefono: t, notas: notas.trim() });
            toast("Cliente creado", "success");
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
              <h2 id="modal-title" className="modal-title">{c ? "Editar cliente" : "Nuevo cliente"}</h2>
              <div className="modal-sub">Datos de contacto</div>
            </div>
            <button type="button" className="modal-close" aria-label="Cerrar" onClick={closeModal}><X  /></button>
          </div>
          <div className="modal-body">
            <div className="field">
              <label htmlFor="modal-field-31">Nombre completo</label>
              <input id="modal-field-31" type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej: Juan Pérez" />
            </div>
            <div className="field">
              <label htmlFor="modal-field-32">Teléfono</label>
              <input id="modal-field-32" type="tel" value={telefono} onChange={(e) => setTelefono(e.target.value)} placeholder="Ej: 300 123 4567" />
            </div>
            <div className="field">
              <label htmlFor="modal-field-33">Notas</label>
              <textarea id="modal-field-33" rows={2} value={notas} onChange={(e) => setNotas(e.target.value)} placeholder="Preferencias, alergias..." />
            </div>
          </div>
          <div className="modal-footer">
            <button className="btn btn-ghost" onClick={closeModal}><X  /> Cancelar</button>
            <button className="btn btn-primary" onClick={save}>{c ? <><Check  /> Guardar</> : <><Plus  /> Crear</>}</button>
          </div>
        </>
      );
    };
    openModal(<Modal />);
  };

  const deleteCliente = async (id: string) => {
    if (!confirm("¿Eliminar este cliente? También se eliminarán sus citas asociadas.")) return;
    try {
      await apiDeleteCliente(id);
      await reload(true);
      toast("Cliente eliminado", "info");
    } catch (e) {
      toast(errMsg(e), "error");
    }
  };

  // ---------- SERVICIOS ----------
  const openServicioModal = (id: string | null = null) => {
    const s = id ? byId(state.servicios, id) : null;
    const Modal = () => {
      const [nombre, setNombre] = useState(s?.nombre || "");
      const [precio, setPrecio] = useState(s?.precio || 25000);
      const [duracion, setDuracion] = useState(s?.duracion || 30);
      const save = async () => {
        const n = nombre.trim();
        if (!n || !precio || !duracion) { toast("Completa todos los campos", "error"); return; }
        try {
          if (id) {
            await updateServicio(id, { nombre: n, precio, duracion });
            toast("Servicio actualizado", "success");
          } else {
            await createServicio({ nombre: n, precio, duracion });
            toast("Servicio creado", "success");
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
              <h2 id="modal-title" className="modal-title">{s ? "Editar servicio" : "Nuevo servicio"}</h2>
              <div className="modal-sub">Define nombre, precio y duración</div>
            </div>
            <button type="button" className="modal-close" aria-label="Cerrar" onClick={closeModal}><X  /></button>
          </div>
          <div className="modal-body">
            <div className="field">
              <label htmlFor="modal-field-34">Nombre del servicio</label>
              <input id="modal-field-34" type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej: Corte clásico" />
            </div>
            <div className="field-row">
              <div className="field">
                <label htmlFor="modal-field-35">Precio (COP)</label>
                <input id="modal-field-35" type="number" value={precio} min={0} step={1000} onChange={(e) => setPrecio(Number(e.target.value))} />
              </div>
              <div className="field">
                <label htmlFor="modal-field-36">Duración (min)</label>
                <input id="modal-field-36" type="number" value={duracion} min={5} step={5} onChange={(e) => setDuracion(Number(e.target.value))} />
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button className="btn btn-ghost" onClick={closeModal}><X  /> Cancelar</button>
            <button className="btn btn-primary" onClick={save}>{s ? <><Check  /> Guardar</> : <><Plus  /> Crear</>}</button>
          </div>
        </>
      );
    };
    openModal(<Modal />);
  };

  // ---------- PRODUCTOS ----------
  const openProductoModal = (id: string | null = null) => {
    const p = id ? byId(state.productos, id) : null;
    const Modal = () => {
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
    };
    openModal(<Modal />);
  };

  const deleteProducto = async (id: string) => {
    if (!confirm("¿Eliminar este producto?")) return;
    try {
      await apiDeleteProducto(id);
      await reload(true);
      toast("Producto eliminado", "info");
    } catch (e) {
      toast(errMsg(e), "error");
    }
  };

  // ---------- VENTAS (POS) ----------
  const openVentaModal = (presetClienteId: string | null = null, presetBarberoId: string | null = null, presetCitaId: string | null = null) => {
    const activos = state.productos.filter((p) => p.activo);
    const Modal = () => {
      const [clienteId, setClienteId] = useState(presetClienteId || "");
      const [barberoId, setBarberoId] = useState(presetBarberoId || "");
      const [metodo, setMetodo] = useState("efectivo");
      const [cart, setCart] = useState<Record<string, number>>({});
      const total = Object.entries(cart).reduce((acc, [pid, qty]) => {
        const prod = byId(state.productos, pid);
        return acc + (prod ? prod.precio * qty : 0);
      }, 0);
      const sinStock = Object.entries(cart).some(([pid, qty]) => {
        const prod = byId(state.productos, pid);
        return prod ? qty > prod.stock : false;
      });
      const addQty = (pid: string, delta: number) => setCart((c) => {
        const next = Math.max(0, (c[pid] || 0) + delta);
        const copy = { ...c };
        if (next === 0) delete copy[pid]; else copy[pid] = next;
        return copy;
      });
      const save = async () => {
        const items = Object.entries(cart).map(([productoId, cantidad]) => {
          const prod = byId(state.productos, productoId)!;
          return { productoId, cantidad, precioUnitario: prod.precio };
        }).filter((i) => i.cantidad > 0);
        if (!items.length) { toast("Agrega al menos un producto", "error"); return; }
        if (items.some((i) => { const prod = byId(state.productos, i.productoId)!; return i.cantidad > prod.stock; })) {
          toast("Stock insuficiente para un producto", "error"); return;
        }
        try {
          await crearVenta({
            items: items.map((i) => ({ productoId: i.productoId, cantidad: i.cantidad })),
            metodo,
            clienteId: clienteId || null,
            barberoId: barberoId || null,
            citaId: presetCitaId,
          });
          await reload(true);
          closeModal();
          toast("Venta registrada: " + fmtMoney(total), "success");
        } catch (e) {
          toast(errMsg(e), "error");
        }
      };
      return (
        <>
          <div className="modal-header">
            <div>
              <h2 id="modal-title" className="modal-title">Nueva venta de producto</h2>
              <div className="modal-sub">Se descuenta del inventario y suma a caja</div>
            </div>
            <button type="button" className="modal-close" aria-label="Cerrar" onClick={closeModal}><X /></button>
          </div>
          <div className="modal-body">
            {activos.length === 0 ? (
              <div className="empty" style={{ padding: 20 }}><p>No hay productos activos. Crea uno primero.</p></div>
            ) : (
              <>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {activos.map((prod) => {
                    const qty = cart[prod.id] || 0;
                    return (
                      <div key={prod.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", background: "var(--surface-2)", borderRadius: 10 }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{prod.nombre}</div>
                          <div style={{ fontSize: 12, color: "var(--text-3)" }}>{fmtMoney(prod.precio)} · Stock {prod.stock}{prod.stock <= 5 ? " · Bajo" : ""}</div>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <button className="btn btn-ghost btn-icon btn-sm" onClick={() => addQty(prod.id, -1)} disabled={!qty} aria-label="Quitar">−</button>
                          <span style={{ minWidth: 18, textAlign: "center", fontWeight: 700 }}>{qty}</span>
                          <button className="btn btn-ghost btn-icon btn-sm" onClick={() => addQty(prod.id, 1)} disabled={qty >= prod.stock} aria-label="Agregar">+</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="field-row">
                  <div className="field">
                    <label htmlFor="modal-field-41">Cliente (opcional)</label>
                    <select id="modal-field-41" value={clienteId} onChange={(e) => setClienteId(e.target.value)}>
                      <option value="">Sin cliente</option>
                      {state.clientes.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="modal-field-42">Barbero (opcional)</label>
                    <select id="modal-field-42" value={barberoId} onChange={(e) => setBarberoId(e.target.value)}>
                      <option value="">Sin barbero</option>
                      {state.barberos.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
                    </select>
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="modal-field-43">Método de pago</label>
                  <select id="modal-field-43" value={metodo} onChange={(e) => setMetodo(e.target.value)}>
                    <option value="efectivo">Efectivo</option>
                    <option value="nequi">Nequi</option>
                    <option value="transferencia">Transferencia</option>
                  </select>
                </div>
                {sinStock && <div className="error-text show"><AlertTriangle /> Stock insuficiente para un producto.</div>}
                <div style={{ display: "flex", justifyContent: "space-between", padding: 12, background: "var(--surface-2)", borderRadius: 10 }}>
                  <span style={{ fontWeight: 700 }}>Total</span>
                  <span style={{ fontWeight: 800, fontSize: 18 }}>{fmtMoney(total)}</span>
                </div>
              </>
            )}
          </div>
          <div className="modal-footer">
            <button className="btn btn-ghost" onClick={closeModal}><X /> Cancelar</button>
            {activos.length > 0 && <button className="btn btn-success" onClick={save} disabled={!Object.keys(cart).length || sinStock}><Check /> Cobrar {fmtMoney(total)}</button>}
          </div>
        </>
      );
    };
    openModal(<Modal />);
  };

  const deleteServicio = async (id: string) => {
    if (!confirm("¿Eliminar este servicio?")) return;
    try {
      await apiDeleteServicio(id);
      await reload(true);
      toast("Servicio eliminado", "info");
    } catch (e) {
      toast(errMsg(e), "error");
    }
  };

  const openCreateUserModal = () => {
    const Modal = () => {
      const [email, setEmail] = useState("");
      const [password, setPassword] = useState("");
      const [nombre, setNombre] = useState("");
      const [rol, setRol] = useState("barbero");
      const [barberoId, setBarberoId] = useState("");
      const [saving, setSaving] = useState(false);
      const [msg, setMsg] = useState<string | null>(null);
      const save = async () => {
        if (!email.trim() || password.length < 8) {
          setMsg("Email y contraseña (mín. 8) obligatorios.");
          return;
        }
        setSaving(true);
        setMsg(null);
        try {
          const { data: sessionData } = await getSupabase().auth.getSession();
          const accessToken = sessionData.session?.access_token;
          if (!accessToken) throw new Error("Sesión expirada. Vuelve a iniciar sesión.");
          const res = await fetch("/api/admin/create-user", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: "Bearer " + accessToken,
            },
            body: JSON.stringify({
              email: email.trim(),
              password,
              nombre: nombre.trim(),
              rol,
              barbero_id: barberoId || null,
            }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data?.error || "Error al crear usuario.");
          setMsg("Usuario creado: " + data.email + " (" + data.rol + ").");
          setEmail(""); setPassword(""); setNombre(""); setBarberoId("");
        } catch (e) {
          setMsg(errMsg(e));
        } finally {
          setSaving(false);
        }
      };
      return (
        <>
          <div className="modal-header">
            <div>
              <h2 id="modal-title" className="modal-title">Crear usuario</h2>
              <div className="modal-sub">Crea un usuario Auth + perfil de barbería (requiere service_role en el servidor)</div>
            </div>
            <button type="button" className="modal-close" aria-label="Cerrar" onClick={closeModal}><X /></button>
          </div>
          <div className="modal-body">
            <div className="field">
              <label htmlFor="modal-field-44">Correo</label>
              <input id="modal-field-44" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="usuario@correo.com" />
            </div>
            <div className="field">
              <label htmlFor="modal-field-45">Contraseña (mín. 8)</label>
              <input id="modal-field-45" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••" />
            </div>
            <div className="field">
              <label htmlFor="modal-field-46">Nombre (opcional)</label>
              <input id="modal-field-46" type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej: Juan Pérez" />
            </div>
            <div className="field-row">
              <div className="field">
                <label htmlFor="modal-field-47">Rol</label>
                <select id="modal-field-47" value={rol} onChange={(e) => setRol(e.target.value)}>
                  <option value="barbero">Barbero</option>
                  <option value="admin">Administrador</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="modal-field-48">Vincular a barbero (opcional)</label>
                <select id="modal-field-48" value={barberoId} onChange={(e) => setBarberoId(e.target.value)}>
                  <option value="">Sin vincular</option>
                  {state.barberos.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
                </select>
              </div>
            </div>
            {msg && (
              <div className={msg.startsWith("Usuario creado") ? "auth-user" : "auth-error"} style={{ marginTop: 10 }}>
                {msg}
              </div>
            )}
          </div>
          <div className="modal-footer">
            <button className="btn btn-ghost" onClick={closeModal}>Cerrar</button>
            <button className="btn btn-primary" onClick={save} disabled={saving}>
              {saving ? "Creando..." : "Crear usuario"}
            </button>
          </div>
        </>
      );
    };
    openModal(<Modal />);
  };

  const exportarRespaldo = () => {
    const data = {
      exported_at: new Date().toISOString(),
      barberos: state.barberos,
      servicios: state.servicios,
      productos: state.productos,
      clientes: state.clientes,
      citas: state.citas,
      pagos: state.pagos,
      ventas: state.ventas,
      cierres: state.cierres,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "barberia-respaldo-" + new Date().toISOString().slice(0, 10) + ".json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast("Respaldo descargado", "success");
  };

  const exportarCSV = (tipo: "ventas" | "pagos" | "citas") => {
    const rows: string[] = [];
    if (tipo === "ventas") {
      rows.push("id,fecha,total,metodo,cliente_id,barbero_id");
      state.ventas.forEach((v) => rows.push([v.id, v.fecha, v.total, v.metodo, v.clienteId || "", v.barberoId || ""].join(",")));
    } else if (tipo === "pagos") {
      rows.push("id,cita_id,monto,metodo,fecha");
      state.pagos.forEach((p) => rows.push([p.id, p.citaId, p.monto, p.metodo, p.fecha].join(",")));
    } else {
      rows.push("id,cliente_id,barbero_id,servicio_id,fecha,hora,hora_fin,estado");
      state.citas.forEach((c) => rows.push([c.id, c.clienteId || "", c.barberoId, c.servicioId, c.fecha, c.hora, c.horaFin, c.estado].join(",")));
    }
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "barberia-" + tipo + "-" + new Date().toISOString().slice(0, 10) + ".csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast("CSV descargado", "success");
  };

  const topbarActions = () => {
    if (view === "dashboard") {
      return (
        <>
          <button className="btn btn-primary" onClick={() => openCitaModal()}><Plus  /> Nueva cita</button>
          <button className="btn btn-success" onClick={() => openWalkInModal()}><Check  /> Atención directa</button>
        </>
      );
    }
    if (view === "agenda") {
      return (
        <>
          <div className="date-nav">
            <button className="btn btn-ghost btn-icon" onClick={() => shiftDate(-1)}><ChevronLeft  /></button>
            <div className="date-display" onClick={() => (document.getElementById("dateInput") as HTMLInputElement)?.showPicker?.()}>
              <CalendarDays  />
              {fmtDateLong(agendaDate)}
            </div>
            <input type="date" id="dateInput" value={agendaDate} style={{ display: "none" }} onChange={(e) => setAgendaDate(e.target.value)} />
            <button className="btn btn-ghost btn-icon" onClick={() => shiftDate(1)}><ChevronRight  /></button>
          </div>
          <button className="btn btn-primary" onClick={() => openCitaModal()}><Plus  /> Nueva cita</button>
           <button className="btn btn-success" onClick={() => openWalkInModal()}><Check  /> Atención directa</button>
        </>
      );
    }
    if (view === "clientes") {
      return (
        <>
          <div className="search-box">
            <Search  />
            <input type="text" value={searchCliente} onChange={(e) => setSearchCliente(e.target.value)} placeholder="Buscar por nombre o teléfono..." />
          </div>
          <button className="btn btn-primary" onClick={() => openClienteModal()}><Plus  /> Nuevo cliente</button>
        </>
      );
    }
    if (view === "servicios") {
      return <button className="btn btn-primary" onClick={() => openServicioModal()}><Plus  /> Nuevo servicio</button>;
    }
    if (view === "productos") {
      return <button className="btn btn-primary" onClick={() => openProductoModal()}><Plus /> Nuevo producto</button>;
    }
    if (view === "ventas") {
      return <button className="btn btn-success" onClick={() => openVentaModal()}><ShoppingBag /> Nueva venta</button>;
    }
    if (view === "caja") {
      const cerrado = state.cierres.some((c) => c.fecha === today);
      return cerrado ? <span className="badge atendida">Caja cerrada</span> : <button className="btn btn-success" onClick={closeCajaFn}><Check  /> Cerrar caja</button>;
    }
    if (view === "gastos") {
      return <button className="btn btn-primary" onClick={() => openGastoModal()}><Plus /> Nuevo gasto</button>;
    }
    if (view === "barberos") {
      return <button className="btn btn-primary" onClick={() => openBarberoModal()}><Plus /> Nuevo barbero</button>;
    }
    return null;
  };

  const handleDeleteGasto = async (id: string) => {
    if (!confirm("Eliminar este gasto?")) return;
    try {
      await deleteGasto(id);
      await reload(true);
      toast("Gasto eliminado", "info");
    } catch (e) {
      toast(errMsg(e), "error");
    }
  };

  const renderContent = () => {
    switch (view) {
      case "dashboard": return <DashboardView state={state} />;
      case "agenda": return <AgendaView state={state} agendaDate={agendaDate} today={today} onOpenCita={openCitaModal} onOpenDetail={openCitaDetail} />;
      case "clientes": return <ClientesView state={state} searchCliente={searchCliente} onEdit={openClienteModal} onDelete={deleteCliente} />;
      case "servicios": return <ServiciosView state={state} onEdit={openServicioModal} onDelete={deleteServicio} />;
      case "productos": return <ProductosView state={state} onEdit={openProductoModal} onDelete={deleteProducto} />;
      case "ventas": return <VentasView state={state} />;
      case "barberos": return <BarberosView state={state} today={today} onEdit={openBarberoModal} />;
      case "caja": return <CajaView state={state} today={today} onPago={openPagoModal} />;
      case "reportes": return <ReportesView state={state} reportesDesde={reportesDesde} reportesHasta={reportesHasta} reportesBarbero={reportesBarbero} reportesMetodo={reportesMetodo} setReportesDesde={setReportesDesde} setReportesHasta={setReportesHasta} setReportesBarbero={setReportesBarbero} setReportesMetodo={setReportesMetodo} />;
      case "analisis": return <AnalisisView state={state} analisisPeriodo={analisisPeriodo} analisisBarbero={analisisBarbero} setAnalisisPeriodo={setAnalisisPeriodo} setAnalisisBarbero={setAnalisisBarbero} />;
      case "config": return <ConfiguracionView state={state} onEditOrg={openOrgModal} onCreateUser={openCreateUserModal} onExportBackup={exportarRespaldo} onExportCSV={exportarCSV} toast={toast} />;
      case "gastos": return <GastosView state={state} onDelete={handleDeleteGasto} />;
      case "liquidacion": return <LiquidacionView state={state} today={today} reload={reload} toast={toast} />;
      default: return null;
    }
  };

  const m = VIEW_META[view];

  return (
    <div className="app">
      {renderSidebar()}
      <main className="main">
        <header className="topbar">
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <button className="btn btn-ghost btn-icon mobile-menu-btn" onClick={() => setSidebarOpen((v) => !v)} aria-label="Menú">
              <Menu />
            </button>
            <div>
              <h1 className="topbar-title">{m.title}</h1>
              <div className="topbar-sub">{view === "agenda" ? fmtDateLong(agendaDate) : m.sub}{state.organizacion ? " · " + state.organizacion.nombre : ""}</div>
            </div>
          </div>
          <div className="topbar-actions">{topbarActions()}</div>
        </header>
        <div className="content">
          {loading && !hasLoaded ? (
            <div className="screen-center" style={{ minHeight: 200 }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
                <div className="spinner" />
                <div style={{ fontSize: 13, color: "var(--text-3)", fontWeight: 600 }}>Cargando datos...</div>
              </div>
            </div>
          ) : loadError && !hasLoaded ? (
            <div className="screen-center" style={{ minHeight: 200 }}>
              <div className="auth-card" style={{ maxWidth: 460 }}>
                <div className="auth-icon" style={{ background: "linear-gradient(135deg,#f59e0b,#ef4444)" }}>
                  <AlertTriangle />
                </div>
                <div className="auth-title">No se pudieron cargar los datos</div>
                <div className="auth-sub" style={{ marginTop: 6 }}>{loadError}</div>
                <button
                  className="btn btn-primary"
                  style={{ marginTop: 18, width: "100%" }}
                  onClick={() => void reload()}
                >
                  <RefreshCw /> Reintentar
                </button>
              </div>
            </div>
          ) : (
            <>
              {loadError && (
                <div className="sync-bar">
                  <AlertTriangle />
                  <span>Error al sincronizar: {loadError}</span>
                  <button className="btn btn-ghost btn-sm" style={{ marginLeft: "auto" }} onClick={() => void reload(true)}>
                    <RefreshCw /> Reintentar
                  </button>
                </div>
              )}
              {renderContent()}
            </>
          )}
        </div>
      </main>

      {modal && (
        <div className="modal-backdrop open" onClick={(e) => { if (e.target === e.currentTarget) closeModal(); }}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">{modal}</div>
        </div>
      )}

      <div className="toast-container">
        {toasts.map((t) => (
          <div key={t.id} className={"toast " + t.type}>
            {t.type === "success" && <CheckCircle2 />}
            {t.type === "error" && <XCircle />}
            {t.type === "info" && <Info />}
            <span style={{ fontWeight: 600, fontSize: 13 }}>{t.msg}</span>
          </div>
        ))}
      </div>
    </div>
  );
}