// @vitest-environment node
import { describe, it, expect, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { parse } from "yaml";

const supa = vi.hoisted(() => ({ overlap: false }));

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => {
    let table = "";
    const ORG = { id: "33333333-3333-4333-8333-333333333333", nombre: "Barbería Demo", slug: "demo", telefono: "3000000000", direccion: "Calle 1", activo: true };
    const BARBERO = { id: "11111111-1111-4111-8111-111111111111", nombre: "Ana", color: "#8b5cf6", activo: true };
    const SERVICIO = { id: "22222222-2222-4222-8222-222222222222", nombre: "Corte clásico", precio: 20000, duracion: 30, activo: true };
    const builder: Record<string, unknown> = {
      schema: () => builder,
      from: (t: string) => { table = t; return builder; },
      select: () => builder,
      eq: () => builder,
      not: () => builder,
      order: () => builder,
      insert: () => builder,
      update: () => builder,
      delete: () => builder,
      maybeSingle: () => {
        if (table === "organizaciones") return Promise.resolve({ data: ORG, error: null });
        if (table === "barberos") return Promise.resolve({ data: BARBERO, error: null });
        if (table === "servicios") return Promise.resolve({ data: SERVICIO, error: null });
        if (table === "clientes") return Promise.resolve({ data: null, error: null });
        return Promise.resolve({ data: null, error: null });
      },
      single: () => Promise.resolve({ data: table === "clientes" ? { id: "cli-1" } : { id: "44444444-4444-4444-8444-444444444444" }, error: null }),
      then: (resolve: (v: unknown) => unknown, reject?: (e: unknown) => unknown) => {
        let result: unknown = { data: [], error: null };
        if (table === "citas") result = { data: supa.overlap ? [{ hora: "10:00", hora_fin: "10:30" }] : [], error: null };
        if (table === "barberos") result = { data: [BARBERO], error: null };
        if (table === "servicios") result = { data: [SERVICIO], error: null };
        return Promise.resolve(result).then(resolve, reject);
      },
    };
    return builder;
  },
}));

const DOCS = path.resolve(process.cwd(), "..", "docs", "openapi.yaml");
const APP = path.resolve(process.cwd(), "src", "app");

type Schema = Record<string, unknown>;
type MediaType = { schema?: Schema };
type ResponseDoc = { description?: string; headers?: Record<string, unknown>; content?: Record<string, MediaType> };
type Operation = { responses?: Record<string, ResponseDoc>; security?: unknown[]; requestBody?: unknown };
type OpenApiDoc = {
  openapi: string;
  info: { title: string; version: string };
  paths: Record<string, Record<string, Operation>>;
  components: { schemas: Record<string, Schema>; parameters: Record<string, unknown>; securitySchemes: Record<string, unknown> };
};

function loadDoc(): OpenApiDoc {
  return parse(fs.readFileSync(DOCS, "utf8")) as OpenApiDoc;
}

function resolveSchema(doc: OpenApiDoc, schema: Schema): Schema {
  let current = schema;
  while (typeof current.$ref === "string" && current.$ref.startsWith("#/components/schemas/")) {
    current = doc.components.schemas[current.$ref.split("/").pop() as string];
  }
  return current;
}

/** Validador mínimo del subconjunto JSON Schema usado por docs/openapi.yaml. */
function validateSchema(doc: OpenApiDoc, input: Schema, value: unknown, at = "$"): string[] {
  const schema = resolveSchema(doc, input);
  const errors: string[] = [];
  if (schema.const !== undefined && value !== schema.const) errors.push(`${at}: se esperaba ${JSON.stringify(schema.const)}`);
  if (Array.isArray(schema.enum) && !schema.enum.includes(value)) errors.push(`${at}: valor fuera de enum`);

  if (schema.type !== undefined) {
    const types = Array.isArray(schema.type) ? (schema.type as string[]) : [schema.type as string];
    const ok = types.some((t) => {
      if (t === "null") return value === null;
      if (t === "array") return Array.isArray(value);
      if (t === "object") return typeof value === "object" && value !== null && !Array.isArray(value);
      if (t === "integer") return typeof value === "number" && Number.isInteger(value);
      if (t === "number") return typeof value === "number" && Number.isFinite(value);
      if (t === "string") return typeof value === "string";
      if (t === "boolean") return typeof value === "boolean";
      return true;
    });
    if (!ok) return [`${at}: tipo ${types.join("|")} esperado, recibido ${value === null ? "null" : Array.isArray(value) ? "array" : typeof value}`];
  }

  if (typeof value === "string") {
    if (typeof schema.minLength === "number" && value.length < schema.minLength) errors.push(`${at}: longitud menor a ${schema.minLength}`);
    if (typeof schema.maxLength === "number" && value.length > schema.maxLength) errors.push(`${at}: longitud mayor a ${schema.maxLength}`);
    if (typeof schema.pattern === "string" && !new RegExp(schema.pattern).test(value)) errors.push(`${at}: no cumple patrón ${schema.pattern}`);
    if (schema.format === "date" && !/^\d{4}-\d{2}-\d{2}$/.test(value)) errors.push(`${at}: fecha inválida`);
    if (schema.format === "date-time" && Number.isNaN(Date.parse(value))) errors.push(`${at}: date-time inválido`);
    if (schema.format === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) errors.push(`${at}: email inválido`);
    if (schema.format === "uuid" && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) errors.push(`${at}: uuid inválido`);
  }

  if (Array.isArray(value) && schema.items && typeof schema.items === "object") {
    value.forEach((item, i) => errors.push(...validateSchema(doc, schema.items as Schema, item, `${at}[${i}]`)));
  }

  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    const obj = value as Record<string, unknown>;
    for (const req of (schema.required as string[] | undefined) ?? []) {
      if (!(req in obj)) errors.push(`${at}: falta campo requerido "${req}"`);
    }
    const props = (schema.properties as Record<string, Schema> | undefined) ?? {};
    for (const [key, propSchema] of Object.entries(props)) {
      if (key in obj) errors.push(...validateSchema(doc, propSchema, obj[key], `${at}.${key}`));
    }
  }
  return errors;
}

function responseSchema(doc: OpenApiDoc, route: string, method: string, status: string): Schema {
  const schema = doc.paths[route][method].responses?.[status]?.content?.["application/json"]?.schema;
  if (!schema) throw new Error(`Sin esquema application/json para ${method.toUpperCase()} ${route} ${status}`);
  return schema;
}

describe("Contrato OpenAPI (docs/openapi.yaml)", () => {
  const doc = loadDoc();

  it("es OpenAPI 3.1 con info y componentes", () => {
    expect(doc.openapi).toBe("3.1.0");
    expect(doc.info.title).toContain("Barbería El Corte");
    expect(Object.keys(doc.components.schemas).length).toBeGreaterThanOrEqual(5);
    expect(doc.components.securitySchemes.bearerAuth).toBeTruthy();
  });

  it("documenta cada API route existente y al menos un método por ruta", () => {
    for (const [routePath, methods] of Object.entries(doc.paths)) {
      const routeFile = path.join(APP, routePath.replace(/^\//, ""), "route.ts");
      expect(fs.existsSync(routeFile), `Falta ${routeFile} para ${routePath}`).toBe(true);
      const source = fs.readFileSync(routeFile, "utf8");
      const documented = Object.keys(methods).filter((m) => ["get", "post", "put", "patch", "delete"].includes(m));
      expect(documented.length, routePath).toBeGreaterThan(0);
      for (const method of documented) {
        const exportRe = new RegExp(`export\\s+(async\\s+)?function\\s+${method.toUpperCase()}\\b`);
        expect(exportRe.test(source), `${routePath} no exporta ${method.toUpperCase()}`).toBe(true);
      }
    }
  });

  it("todas las referencias $ref locales apuntan a componentes existentes", () => {
    const raw = fs.readFileSync(DOCS, "utf8");
    const refs = [...raw.matchAll(/\$ref:\s*"#\/components\/(schemas|parameters|securitySchemes)\/([A-Za-z0-9_]+)"/g)];
    expect(refs.length).toBeGreaterThan(10);
    for (const [, section, name] of refs) {
      const bucket = (doc.components as unknown as Record<string, Record<string, unknown>>)[section];
      expect(bucket?.[name], `$ref inexistente: ${section}/${name}`).toBeTruthy();
    }
  });

  it("todas las operaciones documentan respuestas con descripción", () => {
    for (const [routePath, methods] of Object.entries(doc.paths)) {
      for (const [method, op] of Object.entries(methods)) {
        expect(op.responses, `${method.toUpperCase()} ${routePath}`).toBeTruthy();
        for (const [status, response] of Object.entries(op.responses || {})) {
          expect(/^[1-5]\d\d$/.test(status), `${method.toUpperCase()} ${routePath} estado ${status}`).toBe(true);
          expect(response, `${method.toUpperCase()} ${routePath} ${status}`).toBeTruthy();
        }
      }
    }
  });

  it("protege /api/admin/create-user con bearerAuth y documenta rate limit en /api/reservar", () => {
    expect(doc.paths["/api/admin/create-user"].post.security).toEqual([{ bearerAuth: [] }]);
    const reservar = doc.paths["/api/reservar"].post;
    expect(reservar.responses?.["429"]).toBeTruthy();
    expect(reservar.responses?.["409"]).toBeTruthy();
  });

  it("las respuestas reales de las API routes cumplen el esquema OpenAPI documentado", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-demo";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-demo";
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
    delete process.env.KV_REST_API_URL;
    delete process.env.KV_REST_API_TOKEN;
    const { NextRequest } = await import("next/server");

    const health = await (await import("@/app/api/health/route")).GET();
    expect(health.status).toBe(200);
    expect(validateSchema(doc, responseSchema(doc, "/api/health", "get", "200"), await health.json())).toEqual([]);

    const info = await (await import("@/app/api/reservar/info/route")).GET(new NextRequest("http://localhost/api/reservar/info"));
    expect(info.status).toBe(400);
    expect(validateSchema(doc, responseSchema(doc, "/api/reservar/info", "get", "400"), await info.json())).toEqual([]);

    const slots = await (await import("@/app/api/reservar/slots/route")).GET(new NextRequest("http://localhost/api/reservar/slots"));
    expect(slots.status).toBe(400);
    expect(validateSchema(doc, responseSchema(doc, "/api/reservar/slots", "get", "400"), await slots.json())).toEqual([]);

    const reservar = await (await import("@/app/api/reservar/route")).POST(
      new NextRequest("http://localhost/api/reservar", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{no-json" })
    );
    expect(reservar.status).toBe(400);
    expect(validateSchema(doc, responseSchema(doc, "/api/reservar", "post", "400"), await reservar.json())).toEqual([]);

    const admin = await (await import("@/app/api/admin/create-user/route")).POST(
      new NextRequest("http://localhost/api/admin/create-user", { method: "POST" })
    );
    expect(admin.status).toBe(401);
    expect(validateSchema(doc, responseSchema(doc, "/api/admin/create-user", "post", "401"), await admin.json())).toEqual([]);
  });

  it("valida respuestas exitosas y 409/429 de reservas contra OpenAPI con Supabase simulado", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-demo";
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
    delete process.env.KV_REST_API_URL;
    delete process.env.KV_REST_API_TOKEN;
    const { NextRequest } = await import("next/server");
    const barbero = "11111111-1111-4111-8111-111111111111";
    const servicio = "22222222-2222-4222-8222-222222222222";

    // info 200
    const info = await (await import("@/app/api/reservar/info/route")).GET(new NextRequest("http://localhost/api/reservar/info?slug=demo"));
    expect(info.status).toBe(200);
    expect(validateSchema(doc, responseSchema(doc, "/api/reservar/info", "get", "200"), await info.json())).toEqual([]);

    // slots 200
    const slots = await (await import("@/app/api/reservar/slots/route")).GET(
      new NextRequest(`http://localhost/api/reservar/slots?slug=demo&barbero_id=${barbero}&fecha=2099-01-15`)
    );
    expect(slots.status).toBe(200);
    expect(validateSchema(doc, responseSchema(doc, "/api/reservar/slots", "get", "200"), await slots.json())).toEqual([]);

    const post = async (ip: string, body: unknown = {
      slug: "demo", barbero_id: barbero, servicio_id: servicio, fecha: "2099-01-15", hora: "10:00", nombre: "Cliente Prueba", telefono: "3001234567",
    }) => {
      const mod = await import("@/app/api/reservar/route");
      return mod.POST(new NextRequest("http://localhost/api/reservar", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-forwarded-for": ip },
        body: typeof body === "string" ? body : JSON.stringify(body),
      }));
    };

    // reserva 200
    supa.overlap = false;
    const created = await post("203.0.113.10");
    expect(created.status).toBe(200);
    expect(validateSchema(doc, responseSchema(doc, "/api/reservar", "post", "200"), await created.json())).toEqual([]);

    // cruce de horario 409
    supa.overlap = true;
    const conflict = await post("203.0.113.11");
    expect(conflict.status).toBe(409);
    expect(validateSchema(doc, responseSchema(doc, "/api/reservar", "post", "409"), await conflict.json())).toEqual([]);
    supa.overlap = false;

    // rate limit 429 tras 10 solicitudes de la misma IP
    const ip = "203.0.113.77";
    for (let i = 0; i < 10; i++) {
      const res = await post(ip, "{no-json");
      expect(res.status).toBe(400);
    }
    const limited = await post(ip, "{no-json");
    expect(limited.status).toBe(429);
    expect(validateSchema(doc, responseSchema(doc, "/api/reservar", "post", "429"), await limited.json())).toEqual([]);
  });
});
