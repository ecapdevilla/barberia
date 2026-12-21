import { describe, it, expect, beforeEach } from "vitest";
import { readAppCache, writeAppCache, clearAppCache, readSessionHint } from "@/lib/app-cache";
import type { AppState, Profile } from "@/lib/types";

const profile: Profile = {
  id: "u1",
  nombre: "Estiben",
  rol: "admin",
  barbero_id: null,
  organizacion_id: "o1",
  activo: true,
  master: false,
};

const state: AppState = {
  currentUser: { id: "u1", nombre: "Estiben", rol: "admin", organizacionId: "o1" },
  organizacion: { id: "o1", nombre: "Barbería Demo", slug: "demo" },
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

describe("caché local de Barbería El Corte", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("guarda y lee el estado por usuario y organización, y lo borra al cerrar sesión", () => {
    expect(readAppCache()).toBeNull();
    writeAppCache(profile, state);
    const cached = readAppCache();
    expect(cached?.userId).toBe("u1");
    expect(cached?.orgId).toBe("o1");
    expect(cached?.profile.nombre).toBe("Estiben");
    expect(cached?.state.organizacion?.slug).toBe("demo");
    clearAppCache();
    expect(readAppCache()).toBeNull();
  });

  it("ignora caché corrupta sin romper la app", () => {
    window.localStorage.setItem("barberia_app_cache_v1", "{no-json");
    expect(readAppCache()).toBeNull();
    window.localStorage.setItem("barberia_app_cache_v1", JSON.stringify({ userId: "u1", profile, state: {} }));
    expect(readAppCache()).toBeNull();
  });

  it("detecta la pista de sesión de Supabase solo si existe token de usuario", () => {
    expect(readSessionHint()).toBeNull();
    window.localStorage.setItem(
      "sb-proyecto-auth-token",
      JSON.stringify({ user: { id: "u1", email: "demo@barberiaelcorte.co" }, expires_at: 9999999999, refresh_token: "r" })
    );
    expect(readSessionHint()).toEqual({ id: "u1", email: "demo@barberiaelcorte.co" });
    window.localStorage.setItem("sb-proyecto-auth-token", JSON.stringify({ expires_at: 1 }));
    expect(readSessionHint()).toBeNull();
  });
});
