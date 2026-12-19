import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { AppState } from "@/lib/types";
import { todayStr } from "@/lib/utils";
import { WalkInModal } from "@/components/modals/WalkInModal";
import { CitaDetailModal } from "@/components/modals/CitaDetailModal";
import { CitaModal } from "@/components/modals/CitaModal";
import { PagoModal } from "@/components/modals/PagoModal";

const api = vi.hoisted(() => ({
  createCita: vi.fn(),
  updateCita: vi.fn(),
  deleteCita: vi.fn(),
  registrarPago: vi.fn(),
}));

vi.mock("@/lib/data", () => ({
  createCita: api.createCita,
  updateCita: api.updateCita,
  deleteCita: api.deleteCita,
  registrarPago: api.registrarPago,
}));

const baseState: AppState = {
  currentUser: { id: "u1", nombre: "Admin Demo", rol: "admin", barberoId: "b1", organizacionId: "o1" },
  organizacion: { id: "o1", nombre: "Barbería Demo", slug: "demo" },
  barberos: [{ id: "b1", nombre: "Ana Barbera", color: "#8b5cf6", telefono: "3000000000", activo: true, comisionPct: 50 }],
  servicios: [{ id: "s1", nombre: "Corte clásico", precio: 25000, duracion: 30, activo: true }],
  productos: [],
  clientes: [{ id: "c1", nombre: "Cliente Uno", telefono: "3001234567", notas: "" }],
  citas: [],
  pagos: [],
  ventas: [],
  cierres: [],
  gastos: [],
};

const noopReload = async () => {};

function walkInState(overlap: boolean): AppState {
  return {
    ...baseState,
    citas: overlap
      ? [{ id: "c-existente", clienteId: "c1", barberoId: "b1", servicioId: "s1", fecha: todayStr(), hora: "00:00", horaFin: "23:59", estado: "pendiente" }]
      : [],
  };
}

describe("Atención directa sin cliente registrado", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.createCita.mockResolvedValue("cita-nueva");
    api.registrarPago.mockResolvedValue(undefined);
  });

  it("bloquea el cobro si el barbero ya tiene una cita que se cruza", async () => {
    const user = userEvent.setup();
    const toast = vi.fn();
    render(<WalkInModal state={walkInState(true)} reload={noopReload} closeModal={vi.fn()} toast={toast} />);
    await user.selectOptions(screen.getByLabelText("Servicio"), "s1");
    await user.click(screen.getByRole("button", { name: /Cobrar/i }));
    expect(toast).toHaveBeenCalledWith("Este horario ya está ocupado para este barbero", "error");
    expect(api.createCita).not.toHaveBeenCalled();
    expect(api.registrarPago).not.toHaveBeenCalled();
  });

  it("cobra sin cliente cuando el horario está libre", async () => {
    const user = userEvent.setup();
    const toast = vi.fn();
    render(<WalkInModal state={walkInState(false)} reload={noopReload} closeModal={vi.fn()} toast={toast} />);
    expect((screen.getByLabelText("Cliente (opcional)") as HTMLSelectElement).value).toBe("");
    await user.selectOptions(screen.getByLabelText("Servicio"), "s1");
    await user.click(screen.getByRole("button", { name: /Cobrar/i }));
    expect(api.createCita).toHaveBeenCalledWith(expect.objectContaining({ clienteId: null, barberoId: "b1", servicioId: "s1", estado: "atendida" }));
    expect(api.registrarPago).toHaveBeenCalledWith({ citaId: "cita-nueva", monto: 25000, metodo: "efectivo" });
  });
});

describe("Citas de mostrador con cliente nulo", () => {
  const citaMostrador = {
    id: "w1",
    clienteId: null,
    barberoId: "b1",
    servicioId: "s1",
    fecha: todayStr(),
    hora: "09:00",
    horaFin: "09:30",
    estado: "atendida",
  };
  const state: AppState = {
    ...baseState,
    citas: [citaMostrador],
    pagos: [{ id: "p1", citaId: "w1", monto: 25000, metodo: "efectivo", fecha: new Date().toISOString() }],
  };

  it("el detalle de la cita se renderiza como Cliente de mostrador sin fallar", () => {
    render(
      <CitaDetailModal
        state={state}
        id="w1"
        closeModal={vi.fn()}
        onPagar={vi.fn()}
        onVender={vi.fn()}
        onDelete={vi.fn()}
        onEdit={vi.fn()}
      />
    );
    expect(screen.getByRole("heading", { level: 2, name: "Cliente de mostrador" })).toBeInTheDocument();
    expect(screen.getByText(/Corte clásico/)).toBeInTheDocument();
    expect(screen.getByText(/Pagado/)).toBeInTheDocument();
  });

  it("el pago de una cita de mostrador no falla por cliente nulo", () => {
    render(<PagoModal state={state} reload={noopReload} closeModal={vi.fn()} toast={vi.fn()} citaId="w1" />);
    expect(screen.getByText(/Cliente de mostrador · Corte clásico/)).toBeInTheDocument();
  });

  it("al editar una cita de mostrador conserva Sin cliente / mostrador", () => {
    render(
      <CitaModal
        state={state}
        reload={noopReload}
        closeModal={vi.fn()}
        toast={vi.fn()}
        editId="w1"
        preselectBarbero={null}
        preselectFecha={todayStr()}
        preselectHora={null}
      />
    );
    expect((screen.getByLabelText("Cliente") as HTMLSelectElement).value).toBe("");
  });
});
