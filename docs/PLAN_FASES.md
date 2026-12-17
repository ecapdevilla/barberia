# Plan de fases — Barbería El Corte

Basado en el Playbook de Desarrollo de Software de Alto Nivel v2 (Parte 4: auditoría de 15 dimensiones).
Proyecto: `ecapdevilla/barberia` · **Nivel 2 — Profesional / comercial** (sistema en producción con autenticación, datos de clientes y operación real).
Fecha de inicio: 2026-12-17.

> **Regla de trabajo:** cada fase se cierra solo con evidencia verificable (comando, captura, medición o resultado de herramienta) registrada en la bitácora. Lo que no aplique se marca **N/A con justificación**.

## Resumen de fases

| Fase | Objetivo | Estado | Criterio de salida |
|---|---|---|---|
| **F0 · Gobierno y documentación base** | Repo operable y entendible por cualquier persona/agente | ✅ Completada | AGENTS.md, plan, auditoría, operación, changelog, handoff y licencia |
| **F1 · Seguridad, privacidad y accesibilidad** | Cerrar brechas de seguridad, privacidad y accesibilidad detectadas | ✅ Completada | CSP activa, política de privacidad publicada, axe 0 violaciones en login y privacidad |
| **F2 · Pruebas y CI** | Red de seguridad automatizada en flujos críticos | ✅ Completada | Vitest + Playwright (login, reserva pública) + GitHub Actions (lint, tsc, build, tests, secretos, axe) en verde |
| **F3 · Rendimiento, observabilidad y operación** | Operar el sistema con métricas, backups y límites confiables | Pendiente | Backups/restore y RPO/RTO documentos + rate limit compartido + monitoreo/alertas + presupuesto de rendimiento + división de `app-shell` |
| **F4 · Release y mejora continua** | Ciclo de vida gestionado | Pendiente | Release etiquetado, reauditoría, rollback ensayado y mantenimiento |

---

## Fase 0 · Gobierno y documentación base — ✅ Completada (2026-12-17)

- [x] `AGENTS.md` con reglas de seguridad (service role, RLS, migraciones, secretos), accesibilidad y verificación.
- [x] `LICENSE` (aviso de autoría) y `CHANGELOG.md`.
- [x] `docs/PLAN_FASES.md`, `docs/AUDITORIA_PLAYBOOK.md`, `docs/OPERACION.md` y handoff en `docs/handoffs/`.
- [x] README existente verificado: levantar en local, variables, scripts, despliegue en Vercel, arquitectura y seguridad.

## Fase 1 · Seguridad, privacidad y accesibilidad — ✅ Completada (2026-12-17)

- [x] **CSP** en `web/next.config.mjs`: `default-src 'self'`, scripts/estilos inline de Next, `connect-src`/`img-src` solo self + `*.supabase.co`, `frame-ancestors 'self'`, `base-uri 'self'`, `form-action 'self'`, `object-src 'none'`, `upgrade-insecure-requests` en producción.
- [x] **Política de privacidad** `/privacidad` (datos de personal, clientes y reservas; finalidad, seguridad, conservación y derechos) y enlaces desde login y footer del portal público.
- [x] **Accesibilidad login/auth:** `role="main"`, `h1` en títulos de pantallas, contraste de `.auth-sub`/`.auth-footer` corregido, títulos del panel en `<h1>`, `type="button"` en botones de cierre de sesión.
- [x] **Portal de reservas (`/reservar/[slug]`):** `role="main"` en todas las ramas, etiquetas asociadas (`htmlFor`/`id`) a servicio, barbero, fecha, nombre y teléfono, contraste de textos secundarios corregido.
- [x] Evidencia local: `npm run lint` OK, `npx tsc --noEmit` OK, `npm run build` OK; `axe-core 4.14.1` local: login 0 violaciones, privacidad 0 violaciones.
- [x] Evidencia en producción (Vercel): CSP presente en `/`, `/privacidad` y `/reservar/default`; `axe-core 4.14.1` en vivo: login 0 violaciones (37 pases), privacidad 0 (32 pases), portal de reservas 0 (37 pases); sin errores de consola; enlace a `/privacidad` visible en login y reservas.
- [x] Integración con commit remoto `4cdca24` (crédito de desarrollo): se corrigió la codificación/BOM que había dañado título/descripción y se reubicó el crédito como pie fijo discreto sin romper el layout (`5a24b72`).

**Evidencia de cierre:** ver bitácora y `docs/AUDITORIA_PLAYBOOK.md`.

## Fase 2 · Pruebas y CI — ✅ Completada (2026-12-17, commits `d8d5d4d` y `1edd516`)

- [x] **Vitest + Testing Library** (`web/tests/unit/`): 17 pruebas — utilidades de agenda/formato, `LoginScreen` (h1, etiquetas, enlace privacidad, validación y credenciales inválidas), validación de entrada de `POST /api/reservar` (JSON inválido, faltantes, UUID, teléfono, fecha pasada/imposible) y control de acceso de `POST /api/admin/create-user` (500 sin config, 401 sin token).
- [x] **Playwright + axe-core** (`web/tests/e2e/public.spec.ts`): login accesible, validación de campos vacíos, política de privacidad accesible y flujo completo de reserva pública con API simulada + `AxeBuilder` sin violaciones en cada estado. 4/4 E2E en verde local.
- [x] **GitHub Actions** (`.github/workflows/ci.yml`): `npm ci`, lint, typecheck, escaneo de secretos (`web/scripts/check-secrets.mjs`), tests unitarios, build de producción, E2E con Chromium y artefacto de reporte en fallos. Variables de CI simuladas (sin secretos reales).
- [x] Scripts `verify`, `typecheck`, `test`, `test:watch`, `test:e2e`, `check:secrets` en `web/package.json`; plantilla de Pull Request en `.github/`.
- [x] Evidencia local: `npm run lint` ✅, `npm run typecheck` ✅, `npm run check:secrets` ✅, `npm run test` 17/17 ✅, `npm run build` ✅, `npm run test:e2e` 4/4 ✅.
- [x] **Evidencia de CI en verde sobre `main`:** GitHub Actions run `50185275767` (commit `1edd516`) — instalación reproducible `npm ci`, lint, tipos, secretos, Vitest (17/17), build de producción, Chromium y Playwright + axe (4/4) completados en verde. Se corrigió en `1edd516` una desincronización inicial de `package.json` vs `package-lock.json` detectada por `npm ci` en CI (`d8d5d4d` introdujo las pruebas).
- Nota: las pruebas de aislamiento RLS real entre organizaciones requieren credenciales de prueba de Supabase; quedan planificadas para F3 junto con el entorno de pruebas (no se ejecutan contra producción).

## Fase 3 · Rendimiento, observabilidad y operación (pendiente)
- [ ] Documentar y probar backups/restore de Supabase, RPO/RTO y plan de recuperación.
- [ ] Reemplazar rate limit en memoria por almacén compartido (Upstash Redis) y timeouts/retries explícitos en Supabase.
- [ ] Monitoreo de disponibilidad + alertas + observabilidad de errores (logs/métricas) y presupuesto de rendimiento (LCP/CLS/bundle).
- [ ] Dividir `app-shell.tsx` (~137 KB) en módulos por vista y evaluar menor JS cliente.
- [ ] Revisión de privacidad y SAST/dependencias/ SBOM en CI.

## Fase 4 · Release y mejora continua (pendiente)
- [ ] Versión `v1.0.0` etiquetada + changelog depurado y checklist de release.
- [ ] Rollback ensayado en Vercel (promote/revert) y runbook de incidentes validado.
- [ ] Reauditoría trimestral del scorecard, deuda priorizada y política de mantenimiento.

---

## Bitácora de avance

| Fecha | Fase | Hito | Commit | Evidencia |
|---|---|---|---|---|
| 2026-12-17 | F0–F1 | Documentación base, CSP, `/privacidad` y accesibilidad login/auth/panel (integrado sobre `4cdca24`) | `8773dbc` | lint/tsc/build OK; axe local login 0 (35 pases) y privacidad 0 (29); CSP local verificada |
| 2026-12-17 | F1 | Corrección de codificación/BOM del layout remoto, crédito fijo accesible y paddings | `5a24b72` | Título/descripción UTF-8 correctos; build OK |
| 2026-12-17 | F1 | Accesibilidad del portal de reservas: `role="main"`, etiquetas asociadas y contraste | `31ab754` | axe en vivo `/reservar/default`: 0 violaciones, 37 pases, `h1`/`main` y enlace a privacidad OK |
| 2026-12-17 | F0–F1 | Verificación en producción (Vercel) | `0867d8b` | CSP activa en `/`, `/privacidad`, `/reservar/default`; axe en vivo: login 0 (37 pases), privacidad 0 (32), reservas 0 (37); consola sin errores |
| 2026-12-17 | F2 | Pruebas unitarias (Vitest 17), E2E (Playwright + axe 4), workflow CI y plantilla PR | `d8d5d4d` | Local: lint/typecheck/secretos/tests/build/E2E en verde |
| 2026-12-17 | F2 | Sincronización `package.json` ↔ `package-lock.json` para `npm ci` | `1edd516` | CI en verde en `main`: run `50185275767` (lint, tipos, secretos, 17 tests, build, 4 E2E) |

## Riesgos abiertos
- Sin pruebas automatizadas ni CI (F2) y sin monitoreo/backups documentados (F3).
- `app-shell.tsx` monolítico (~137 KB) y rate limit en memoria por instancia.
- Dependencia de Supabase compartido; requiere política de backups y RPO/RTO formal.
- CSP usa `'unsafe-inline'` para scripts/estilos por requisito de Next.js; evaluar nonces en F3.
