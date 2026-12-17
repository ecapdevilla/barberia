// @vitest-environment node
import { describe, it, expect, vi, afterEach } from "vitest";
import { logServer } from "@/lib/logger";
import { GET as healthGET } from "@/app/api/health/route";

describe("logServer", () => {
  afterEach(() => vi.restoreAllMocks());

  it("emite una línea JSON y descarta campos sensibles o datos personales", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    logServer("error", "reserva.crear_fallida", {
      step: "cita",
      code: "PGRST000",
      serviceKey: "no-debe-salir",
      telefono: "3001234567",
      email: "persona@example.com",
      authorization: "Bearer xyz",
      detalle: "x".repeat(400),
    });
    expect(spy).toHaveBeenCalledTimes(1);
    const line = spy.mock.calls[0][0] as string;
    expect(line.split("\n")).toHaveLength(1);
    const parsed = JSON.parse(line);
    expect(parsed).toMatchObject({ level: "error", service: "barberia", event: "reserva.crear_fallida", step: "cita", code: "PGRST000" });
    expect(parsed.serviceKey).toBeUndefined();
    expect(parsed.telefono).toBeUndefined();
    expect(parsed.email).toBeUndefined();
    expect(parsed.authorization).toBeUndefined();
    expect(parsed.detalle).toHaveLength(300);
  });
});

describe("GET /api/health", () => {
  it("responde 200 con estado ok y sin caché", async () => {
    const res = await healthGET();
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toContain("no-store");
    const body = await res.json();
    expect(body).toMatchObject({ status: "ok", service: "barberia" });
    expect(typeof body.timestamp).toBe("string");
    expect(body).not.toHaveProperty("key");
  });
});
