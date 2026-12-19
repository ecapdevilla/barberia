import { describe, it, expect, vi, beforeEach } from "vitest";

const upsert = vi.hoisted(() => vi.fn());

vi.mock("@/lib/supabase/client", () => ({
  getSupabase: () => ({
    from: () => ({ upsert }),
  }),
}));

import { cerrarCaja } from "@/lib/data";

const cierre = {
  fecha: "2026-12-19",
  totalEfectivo: 25000,
  totalDigital: 130000,
  totalEsperado: 155000,
  diferencia: 0,
  notas: "Cierre QA",
};

describe("cerrarCaja", () => {
  beforeEach(() => {
    upsert.mockReset();
  });

  it("hace upsert usando la unicidad compuesta organización + fecha", async () => {
    upsert.mockResolvedValue({ error: null });
    await cerrarCaja(cierre);
    expect(upsert).toHaveBeenCalledTimes(1);
    const [row, options] = upsert.mock.calls[0];
    expect(options).toEqual({ onConflict: "organizacion_id,fecha" });
    expect(row).toMatchObject({
      fecha: "2026-12-19",
      total_efe: 25000,
      total_digital: 130000,
      total_esperado: 155000,
      diferencia: 0,
      notas: "Cierre QA",
    });
    expect(typeof row.cerrado_en).toBe("string");
  });

  it("propaga el error de Supabase", async () => {
    upsert.mockResolvedValue({ error: { message: "conflicto de cierre" } });
    await expect(cerrarCaja(cierre)).rejects.toThrow("conflicto de cierre");
  });
});
