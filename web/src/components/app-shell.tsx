"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { ModalDialog } from "./ModalDialog";
import type { AppState, Profile } from "@/lib/types";
import { readAppCache, writeAppCache, clearAppCache, readSessionHint } from "@/lib/app-cache";
import { uid, fmtDateLong, initials, todayStr, TUTORIAL_URL } from "@/lib/utils";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase/client";
import {
  loadAppState,
  deleteCita as apiDeleteCita,
  deleteCliente as apiDeleteCliente,
  deleteServicio as apiDeleteServicio,
  deleteProducto as apiDeleteProducto,
  deleteGasto,
  getUserOrgs,
  cambiarOrgActiva,
} from "@/lib/data";
import { LoginScreen, ConfigScreen, NoProfileScreen, CreateOrgScreen } from "./auth-screens";
import dynamic from "next/dynamic";
import { DashboardView } from "./views/DashboardView";
import { AgendaView } from "./views/AgendaView";
import { ClientesView } from "./views/ClientesView";
import { ServiciosView } from "./views/ServiciosView";
import { ProductosView } from "./views/ProductosView";
import { VentasView } from "./views/VentasView";
import { BarberosView } from "./views/BarberosView";
import { CajaView } from "./views/CajaView";
const modalLoading = () => (
  <div className="modal-body" aria-hidden="true" />
);
const viewLoading = () => (
  <div className="view" aria-hidden="true" />
);
const SilentBoot = () => (
  <div className="screen-center u1douxru" role="main" aria-busy="true" aria-label="Cargando aplicación" />
);
const BarberoModal = dynamic(() => import("./modals/BarberoModal").then((m) => m.BarberoModal), { loading: modalLoading });
const GastoModal = dynamic(() => import("./modals/GastoModal").then((m) => m.GastoModal), { loading: modalLoading });
const OrgModal = dynamic(() => import("./modals/OrgModal").then((m) => m.OrgModal), { loading: modalLoading });
const ClienteModal = dynamic(() => import("./modals/ClienteModal").then((m) => m.ClienteModal), { loading: modalLoading });
const ServicioModal = dynamic(() => import("./modals/ServicioModal").then((m) => m.ServicioModal), { loading: modalLoading });
const ProductoModal = dynamic(() => import("./modals/ProductoModal").then((m) => m.ProductoModal), { loading: modalLoading });
const VentaModal = dynamic(() => import("./modals/VentaModal").then((m) => m.VentaModal), { loading: modalLoading });
const PagoModal = dynamic(() => import("./modals/PagoModal").then((m) => m.PagoModal), { loading: modalLoading });
const CierreCajaModal = dynamic(() => import("./modals/CierreCajaModal").then((m) => m.CierreCajaModal), { loading: modalLoading });
const CreateUserModal = dynamic(() => import("./modals/CreateUserModal").then((m) => m.CreateUserModal), { loading: modalLoading });
const CitaModal = dynamic(() => import("./modals/CitaModal").then((m) => m.CitaModal), { loading: modalLoading });
const CitaDetailModal = dynamic(() => import("./modals/CitaDetailModal").then((m) => m.CitaDetailModal), { loading: modalLoading });
const WalkInModal = dynamic(() => import("./modals/WalkInModal").then((m) => m.WalkInModal), { loading: modalLoading });

const ReportesView = dynamic(() => import("./views/ReportesView").then((m) => m.ReportesView), { loading: viewLoading });
const AnalisisView = dynamic(() => import("./views/AnalisisView").then((m) => m.AnalisisView), { loading: viewLoading });
const ConfiguracionView = dynamic(() => import("./views/ConfiguracionView").then((m) => m.ConfiguracionView), { loading: viewLoading });
const GastosView = dynamic(() => import("./views/GastosView").then((m) => m.GastosView), { loading: viewLoading });
const LiquidacionView = dynamic(() => import("./views/LiquidacionView").then((m) => m.LiquidacionView), { loading: viewLoading });
import {
  Plus, Check, ChevronLeft, ChevronRight, Search,
  LayoutDashboard, Calendar, Users, Scissors, User, Wallet, BarChart3,
  Menu, CalendarDays,
  XCircle, CheckCircle2, Info, AlertTriangle, Package, ShoppingBag,
  LogOut, RefreshCw, TrendingUp, Settings, Receipt, HandCoins, PlayCircle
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
  const profileRef = useRef<Profile | null>(null);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  useEffect(() => {
    let alive = true;
    const sb = getSupabase();

    // Pintar al instante desde la caché local si la sesión guardada coincide.
    const cached = readAppCache();
    const hint = readSessionHint();
    if (
      cached &&
      hint &&
      cached.userId === hint.id &&
      cached.profile.id === hint.id &&
      cached.profile.activo &&
      cached.profile.organizacion_id
    ) {
      setProfile(cached.profile);
      setProfileError(null);
      setCheckingProfile(false);
      setSessionUser({ id: hint.id, email: hint.email });
    }

    sb.auth.getSession().then(({ data }) => {
      if (!alive) return;
      const su = data.session
        ? { id: data.session.user.id, email: data.session.user.email ?? undefined }
        : null;
      if (!su) {
        clearAppCache();
        setProfile(null);
        setProfileError(null);
        setCheckingProfile(false);
      } else if (cached && cached.userId !== su.id) {
        // Otra persona inició sesión en este navegador: nunca mostrar su caché anterior.
        clearAppCache();
      }
      setSessionUser(su);
    });

    const { data: sub } = sb.auth.onAuthStateChange((_event, session) => {
      if (!alive) return;
      if (!session) {
        clearAppCache();
        setProfile(null);
        setProfileError(null);
        setCheckingProfile(false);
        setSessionUser(null);
      } else {
        const currentCache = readAppCache();
        if (currentCache && currentCache.userId !== session.user.id) clearAppCache();
        setSessionUser({ id: session.user.id, email: session.user.email ?? undefined });
      }
    });

    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let alive = true;
    // Al montar, sessionUser aún es undefined: esperar a que la pista de caché o
    // Supabase Auth resuelvan la sesión sin borrar el perfil cacheado.
    if (sessionUser === undefined) return;
    if (!sessionUser) {
      setProfile(null);
      setCheckingProfile(false);
      return;
    }

    const cached = profileRef.current;
    const hasCachedProfile = Boolean(
      cached && cached.id === sessionUser.id && cached.activo && cached.organizacion_id
    );
    if (!hasCachedProfile) setCheckingProfile(true);

    getSupabase()
      .from("profiles")
      .select("id, nombre, rol, barbero_id, organizacion_id, activo, master")
      .eq("id", sessionUser.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!alive) return;
        if (error) {
          // Si ya había perfil en caché, un fallo pasajero de red no borra la pantalla.
          if (!hasCachedProfile) {
            setProfileError(error.message);
            setProfile(null);
          }
        } else {
          const p = data as Profile | null;
          if (p && p.activo) {
            setProfile(p);
            setProfileError(null);
          } else {
            clearAppCache();
            setProfile(null);
            setProfileError(p && !p.activo ? "Tu perfil está inactivo." : null);
          }
        }
        setCheckingProfile(false);
      });

    return () => {
      alive = false;
    };
  }, [sessionUser]);

  const signOut = useCallback(async () => {
    clearAppCache();
    setProfile(null);
    setProfileError(null);
    setSessionUser(null);
    await getSupabase().auth.signOut();
  }, []);

  if (!isSupabaseConfigured) return <ConfigScreen />;
  if (sessionUser === undefined) return <SilentBoot />;
  if (!sessionUser) return <LoginScreen />;
  if (!profile && profileError) {
    return (
      <NoProfileScreen
        email={sessionUser.email}
        error={profileError}
        onSignOut={() => void signOut()}
      />
    );
  }
  if (!profile || checkingProfile) return <SilentBoot />;

  if (!profile.organizacion_id) {
    return (
      <CreateOrgScreen
        onCreated={() => { window.location.reload(); }}
        onSignOut={() => void signOut()}
      />
    );
  }

  return (
    <BarberiaApp
      key={`${profile.id}:${profile.organizacion_id ?? ""}`}
      profile={profile}
      onSignOut={signOut}
    />
  );
}

function BarberiaApp({ profile, onSignOut }: { profile: Profile; onSignOut: () => Promise<void> }) {
  const [initialCache] = useState(() => {
    const cached = readAppCache();
    if (
      cached &&
      cached.userId === profile.id &&
      cached.profile.id === profile.id &&
      cached.orgId === profile.organizacion_id &&
      cached.state
    ) {
      return cached;
    }
    return null;
  });
  const [state, setState] = useState<AppState>(() => initialCache?.state ?? emptyState(profile));
  const [loading, setLoading] = useState(!initialCache);
  const [hasLoaded, setHasLoaded] = useState(Boolean(initialCache));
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
        writeAppCache(profile, next);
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
        <div className="u1q0dg3x">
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
            className="u1dq81vm"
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
      <a className="nav-item" href={TUTORIAL_URL} target="_blank" rel="noopener noreferrer">
        <PlayCircle />
        <span>Tutorial en video</span>
      </a>
      <div className="sidebar-footer">
        <button type="button" className="user-chip" onClick={handleSignOut} title="Cerrar sesión" aria-label={`Cerrar sesión (${state.currentUser.nombre})`}>
          <div className="user-avatar u8cvi4x" >
            {state.currentUser.avatar || initials(state.currentUser.nombre)}
          </div>
          <div className="user-info">
            <div className="user-name">{state.currentUser.nombre}</div>
            <div className="user-role">{state.currentUser.rol === "admin" ? "Administrador" : "Barbero"}</div>
          </div>
          <LogOut className="u1ld5sjy" />
        </button>
      </div>
    </aside>
  );

  // ---------- AGENDA ----------
  const shiftDate = (delta: number) => {
    const d = new Date(agendaDate + "T12:00:00");
    d.setDate(d.getDate() + delta);
    setAgendaDate(d.toISOString().split("T")[0]);
  };

  const openCitaModal = (editId: string | null = null, preselectBarbero: string | null = null, preselectFecha: string | null = null, preselectHora: string | null = null) =>
    openModal(<CitaModal state={state} reload={reload} closeModal={closeModal} toast={toast} editId={editId} preselectBarbero={preselectBarbero} preselectFecha={preselectFecha ?? agendaDate} preselectHora={preselectHora} />);
  const openCitaDetail = (id: string) =>
    openModal(<CitaDetailModal state={state} id={id} closeModal={closeModal} onPagar={(citaId) => { closeModal(); openPagoModal(citaId); }} onVender={(clienteId, barberoId, citaId) => { closeModal(); openVentaModal(clienteId, barberoId, citaId); }} onDelete={(citaId) => void deleteCita(citaId)} onEdit={(citaId) => { closeModal(); openCitaModal(citaId); }} />);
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

  const openWalkInModal = () =>
    openModal(<WalkInModal state={state} reload={reload} closeModal={closeModal} toast={toast} />);
  const openBarberoModal = (id: string | null = null) =>
    openModal(<BarberoModal state={state} reload={reload} closeModal={closeModal} toast={toast} id={id} />);
  const openGastoModal = () =>
    openModal(<GastoModal state={state} reload={reload} closeModal={closeModal} toast={toast} />);
  const openOrgModal = () => {
    const org = state.organizacion;
    if (!org) return;
    openModal(<OrgModal org={org} reload={reload} closeModal={closeModal} toast={toast} />);
  };
  const openPagoModal = (citaId: string) =>
    openModal(<PagoModal state={state} reload={reload} closeModal={closeModal} toast={toast} citaId={citaId} />);
  const closeCajaFn = () => {
    const pagosHoy = state.pagos.filter((p) => p.fecha?.startsWith(today));
    const ventasHoy = state.ventas.filter((v) => v.fecha.startsWith(today));
    const movimientos = pagosHoy.length + ventasHoy.length;
    const totalEfec = pagosHoy.filter((p) => p.metodo === "efectivo").reduce((a, p) => a + p.monto, 0) + ventasHoy.filter((v) => v.metodo === "efectivo").reduce((a, v) => a + v.total, 0);
    const totalDig = pagosHoy.filter((p) => p.metodo !== "efectivo").reduce((a, p) => a + p.monto, 0) + ventasHoy.filter((v) => v.metodo !== "efectivo").reduce((a, v) => a + v.total, 0);
    if (!movimientos) { toast("No hay movimientos para cerrar", "error"); return; }
    openModal(<CierreCajaModal today={today} totalEfec={totalEfec} totalDig={totalDig} reload={reload} closeModal={closeModal} toast={toast} />);
  };

  // ---------- CLIENTES ----------
  const openClienteModal = (id: string | null = null) =>
    openModal(<ClienteModal state={state} reload={reload} closeModal={closeModal} toast={toast} id={id} />);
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
  const openServicioModal = (id: string | null = null) =>
    openModal(<ServicioModal state={state} reload={reload} closeModal={closeModal} toast={toast} id={id} />);
  // ---------- PRODUCTOS ----------
  const openProductoModal = (id: string | null = null) =>
    openModal(<ProductoModal state={state} reload={reload} closeModal={closeModal} toast={toast} id={id} />);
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
  const openVentaModal = (presetClienteId: string | null = null, presetBarberoId: string | null = null, presetCitaId: string | null = null) =>
    openModal(<VentaModal state={state} reload={reload} closeModal={closeModal} toast={toast} presetClienteId={presetClienteId} presetBarberoId={presetBarberoId} presetCitaId={presetCitaId} />);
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

  const openCreateUserModal = () =>
    openModal(<CreateUserModal state={state} closeModal={closeModal} />);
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
            <button type="button" className="btn btn-ghost btn-icon" aria-label="Día anterior" onClick={() => shiftDate(-1)}><ChevronLeft  /></button>
            <button type="button" className="date-display" aria-label={`Cambiar fecha: ${fmtDateLong(agendaDate)}`} onClick={() => (document.getElementById("dateInput") as HTMLInputElement)?.showPicker?.()}>
              <CalendarDays  />
              {fmtDateLong(agendaDate)}
            </button>
            <input type="date" id="dateInput" aria-label="Seleccionar fecha de agenda" value={agendaDate} className="u1r0qtlw" onChange={(e) => setAgendaDate(e.target.value)} />
            <button type="button" className="btn btn-ghost btn-icon" aria-label="Día siguiente" onClick={() => shiftDate(1)}><ChevronRight  /></button>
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
          <div className="u1dc42t3">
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
            <div className="screen-center u1douxru" aria-hidden="true" />
          ) : loadError && !hasLoaded ? (
            <div className="screen-center u1douxru" >
              <div className="auth-card ueav6lj" >
                <div className="auth-icon urom9te" >
                  <AlertTriangle />
                </div>
                <div className="auth-title">No se pudieron cargar los datos</div>
                <div className="auth-sub u37zs3a" >{loadError}</div>
                <button
                  className="btn btn-primary uy9skxh"
                  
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
                  <button className="btn btn-ghost btn-sm u1gi2b41"  onClick={() => void reload(true)}>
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
          <ModalDialog onClose={closeModal}>{modal}</ModalDialog>
        </div>
      )}

      <div className="toast-container" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={"toast " + t.type}>
            {t.type === "success" && <CheckCircle2 />}
            {t.type === "error" && <XCircle />}
            {t.type === "info" && <Info />}
            <span className="uqw2m0j">{t.msg}</span>
          </div>
        ))}
      </div>
    </div>
  );
}