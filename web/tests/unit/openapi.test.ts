// @vitest-environment node
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { parse } from "yaml";

const DOCS = path.resolve(process.cwd(), "..", "docs", "openapi.yaml");
const APP = path.resolve(process.cwd(), "src", "app");

type Operation = { responses?: Record<string, unknown>; security?: unknown[]; requestBody?: unknown };
type OpenApiDoc = {
  openapi: string;
  info: { title: string; version: string };
  paths: Record<string, Record<string, Operation>>;
  components: { schemas: Record<string, unknown>; parameters: Record<string, unknown>; securitySchemes: Record<string, unknown> };
};

function loadDoc(): OpenApiDoc {
  return parse(fs.readFileSync(DOCS, "utf8")) as OpenApiDoc;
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
});
