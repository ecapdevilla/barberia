import { describe, it, expect } from "vitest";
import { fmtMoney, toMin, toHHMM, initials, byId, hasOverlap, contrastTextColor, bogotaNow, occupancyPct, START_HOUR, END_HOUR, SLOT_MIN } from "@/lib/utils";

describe("utilidades de agenda y formato", () => {
  it("formatea montos en pesos colombianos", () => {
    const out = fmtMoney(20000);
    expect(out.startsWith("$")).toBe(true);
    expect(out.replace(/[^\d]/g, "")).toBe("20000");
  });

  it("convierte horas HH:MM a minutos y viceversa", () => {
    expect(toMin("09:00")).toBe(START_HOUR * 60);
    expect(toMin("20:00")).toBe(END_HOUR * 60);
    expect(toHHMM(9 * 60 + 30)).toBe("09:30");
    expect(toHHMM(END_HOUR * 60)).toBe("20:00");
    expect(SLOT_MIN).toBe(30);
  });

  it("genera iniciales de hasta dos palabras", () => {
    expect(initials("juan pérez")).toBe("JP");
    expect(initials("Ana María López")).toBe("AM");
    expect(initials("Carlos")).toBe("C");
  });

  it("busca elementos por id", () => {
    const arr = [{ id: "a", v: 1 }, { id: "b", v: 2 }];
    expect(byId(arr, "b")).toEqual({ id: "b", v: 2 });
    expect(byId(arr, null)).toBeUndefined();
  });

  it("elige texto blanco o negro con contraste suficiente para avatares", () => {
    expect(contrastTextColor("#111111")).toBe("#ffffff");
    expect(contrastTextColor("#475569")).toBe("#ffffff");
    expect(contrastTextColor("#8b5cf6")).toBe("#000000");
    expect(contrastTextColor("#10b981")).toBe("#000000");
    expect(contrastTextColor("linear-gradient(135deg,#6366f1,#8b5cf6)")).toBe("#000000");
    expect(contrastTextColor("no-es-color")).toBe("#ffffff");
  });
});

describe("hora de Colombia y ocupación diaria", () => {
  it("convierte un instante UTC a fecha y minutos locales de Colombia (UTC-5)", () => {
    expect(bogotaNow(new Date("2026-12-20T01:30:00.000Z"))).toEqual({ fecha: "2026-12-19", minutos: 20 * 60 + 30 });
    expect(bogotaNow(new Date("2026-12-20T05:00:00.000Z"))).toEqual({ fecha: "2026-12-20", minutos: 0 });
  });

  it("calcula ocupación con la cantidad real de barberos activos", () => {
    expect(occupancyPct(2, 2)).toBe(5);
    expect(occupancyPct(66, 3)).toBe(100);
    expect(occupancyPct(5, 0)).toBe(0);
    expect(occupancyPct(100, 2)).toBe(100);
  });
});

describe("detección de cruces de citas", () => {
  const base = { barberoId: "b1", fecha: "2026-12-20", estado: "pendiente" };
  const citas = [
    { id: "c1", ...base, hora: "10:00", horaFin: "11:00" },
    { id: "c2", ...base, barberoId: "b2", hora: "10:00", horaFin: "11:00" },
    { id: "c3", ...base, estado: "cancelada", hora: "12:00", horaFin: "13:00" },
  ];

  it("detecta cruce con cita activa del mismo barbero y fecha", () => {
    expect(hasOverlap(citas, "b1", "2026-12-20", "10:30", "11:30")).toBe(true);
    expect(hasOverlap(citas, "b1", "2026-12-20", "09:30", "10:30")).toBe(true);
  });

  it("ignora citas de otro barbero, otra fecha, canceladas o la propia cita al editar", () => {
    expect(hasOverlap(citas, "b3", "2026-12-20", "10:00", "11:00")).toBe(false);
    expect(hasOverlap(citas, "b1", "2026-12-21", "10:00", "11:00")).toBe(false);
    expect(hasOverlap(citas, "b1", "2026-12-20", "12:00", "13:00")).toBe(false);
    expect(hasOverlap(citas, "b1", "2026-12-20", "10:00", "11:00", "c1")).toBe(false);
  });
});
