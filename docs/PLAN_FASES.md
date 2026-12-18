# Plan de fases — Barbería El Corte

Basado en el Playbook de Desarrollo de Software de Alto Nivel v2 (Parte 4: auditoría de 15 dimensiones).
Proyecto: `ecapdevilla/barberia` · **Nivel 2 — Profesional / comercial** (sistema en producción con autenticación, datos de clientes y operación real).
Fecha de inicio: 2026-12-17.

> **Regla de trabajo:** cada fase se cierra solo con evidencia verificable (comando, captura, medición o resultado de herramienta) registrada en la bitácora. Lo que no aplique se marca **N/A con justificación**.

## Resumen de fases

| Fase | Objetivo | Estado | Criterio de salida |
|---|---|---|---|
| **F0 · Gobierno y documentación base** | Repo operable y entendible por cualquier persona/agente | ✅ Completada | AGENTS.md, plan, auditoría, operación, changelog, handoff y licencia |
| **F1 · Seguridad, privacidad y accesibilidad** | Cerrar brechas de seguridad, privacidad y accesibilidad detectadas | ✅ Completada | CSP activa, política de privacidad publicada, axe 0 violaciones en login, privacidad y reservas |
| **F2 · Pruebas y CI** | Red de seguridad automatizada en flujos críticos | ✅ Completada | Vitest + Playwright (login, reserva pública) + GitHub Actions (lint, tsc, build, tests, secretos, axe) en verde |
| **F3 · Rendimiento, observabilidad y operación** | Operar el sistema con métricas, backups y límites confiables | ✅ Completada (con drill de restore pendiente en F4) | Backups/RPO-RTO documentados + respaldo probado, rate limit compartido + timeouts, monitoreo/alertas, presupuesto de rendimiento, `app-shell` dividido, SAST/SBOM/auditoría en CI |
| **F4 · Release y mejora continua** | Ciclo de vida gestionado | ✅ Completada | Release `v1.0.0` etiquetado, drill de restore/RLS local, rollback ensayado en Vercel, reauditoría y política de mantenimiento |
| **F5 · Endurecimiento continuo (backlog post-v1.0.0)** | Reducir deuda residual con pruebas, contratos y automatización | 🔄 En curso | E2E autenticado/venta, OpenAPI, matriz de requisitos y Dependabot; pendientes Upstash, nonces, modales y restore remoto |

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
- [x] Integración con commit remoto `4cdca24` (crédito de desarrollo): se corrigió la codificación/BOM que había dañado el título/descripción en `layout.tsx` y se reubicó el crédito como pie fijo discreto sin romper el layout (`5a24b72`).

**Evidencia de cierre:** ver bitácora y `docs/AUDITORIA_PLAYBOOK.md`.

## Fase 2 · Pruebas y CI — ✅ Completada (2026-12-17, commits `d8d5d4d` y `1edd516`)

- [x] **Vitest + Testing Library** (`web/tests/unit/`): 17 pruebas — utilidades de agenda/formato, `LoginScreen` (h1, etiquetas, enlace privacidad, validación y credenciales inválidas), validación de entrada de `POST /api/reservar` (JSON inválido, faltantes, UUID, teléfono, fecha pasada/imposible) y control de acceso de `POST /api/admin/create-user` (500 sin config, 401 sin token).
- [x] **Playwright + axe-core** (`web/tests/e2e/public.spec.ts`): login accesible, validación de campos vacíos, política de privacidad accesible y flujo completo de reserva pública con API simulada + `AxeBuilder` sin violaciones en cada estado. 4/4 E2E en verde local.
- [x] **GitHub Actions** (`.github/workflows/ci.yml`): `npm ci`, lint, typecheck, escaneo de secretos (`web/scripts/check-secrets.mjs`), tests unitarios, build de producción, E2E con Chromium y artefacto de reporte en fallos. Variables de CI simuladas (sin secretos reales).
- [x] Scripts `verify`, `typecheck`, `test`, `test:watch`, `test:e2e`, `check:secrets` en `web/package.json`; plantilla de Pull Request en `.github/`.
- [x] Evidencia local: `npm run lint` ✅, `npm run typecheck` ✅, `npm run check:secrets` ✅, `npm run test` 17/17 ✅, `npm run build` ✅, `npm run test:e2e` 4/4 ✅.
- [x] **Evidencia de CI en verde sobre `main`:** GitHub Actions run `50185275767` (commit `1edd516`) — instalación reproducible `npm ci`, lint, tipos, secretos, Vitest (17/17), build de producción, Chromium y Playwright + axe (4/4) completados en verde. Se corrigió en `1edd516` una desincronización inicial de `package.json` vs `package-lock.json` detectada por `npm ci` en CI (`d8d5d4d` introdujo las pruebas).
- Nota: las pruebas de aislamiento RLS real entre organizaciones requieren credenciales de prueba de Supabase; quedan planificadas para F4 junto con el entorno de pruebas (no se ejecutan contra producción).

## Fase 3 · Rendimiento, observabilidad y operación — ✅ Completada (2026-12-17, commits `5c75de2`, `dd5f355` y cierre documental)

- [x] **Backups, RPO/RTO y recuperación:** `docs/BACKUPS_Y_RECUPERACION.md` con objetivos RPO/RTO (RPO ≤ 24 h; RTO ≤ 4 h para datos; ≤ 8 h para pérdida de proyecto), fuentes de respaldo, procedimientos de restore (Dashboard/PITR, `pg_dump`, JSON lógico), plan de incidentes y checklist periódica. Script `web/scripts/backup-supabase.mjs` (`npm run backup`) exporta las 14 tablas de `barberia` con verificación de checksum. **Prueba ejecutada:** 14 tablas, 144 filas, 42 KB, checksum verificado; archivo temporal eliminado. **Pendiente declarado:** drill de restauración real en proyecto de pruebas (F4, requiere credenciales o aprobación; no se toca la producción compartida).
- [x] **Rate limit compartido + resiliencia Supabase:** `web/src/lib/rate-limit.ts` usa Upstash Redis REST (`SET key 0 EX window NX` + `INCR`) si `UPSTASH_REDIS_REST_URL`/`UPSTASH_REDIS_REST_TOKEN` existen, con fallback a memoria por instancia si falta o falla (probado en unitarias). `web/src/lib/fetch-timeout.ts`: timeout 8 s (`SUPABASE_TIMEOUT_MS`) y `supabaseFetch` con reintento acotado solo GET/HEAD (`SUPABASE_RETRIES=1`); POST/PATCH/DELETE nunca se reintentan. Aplicado en `/api/reservar`, `/api/reservar/info`, `/api/reservar/slots` y `/api/admin/create-user`.
- [x] **Monitoreo, alertas y observabilidad:** `GET /api/health` (estado, commit de Vercel, uptime, sin datos ni secretos, `no-store`); `.github/workflows/monitor.yml` cada 30 min + manual ejecutando `web/scripts/check-production.mjs` (health, login, privacidad, reservas; HTTP 200, texto esperado, CSP, `frame-ancestors 'self'`, nosniff) con reintentos ante fallos transitorios; `web/src/lib/logger.ts` con logs JSON de una línea y denylist de secretos/PII integrado en API routes; runbook en `docs/OPERACION.md`.
- [x] **Presupuesto de rendimiento y métricas:** `web/scripts/check-budget.mjs` integrado en `verify` y CI con límites `/` 850 KB raw / 240 KB gzip (medido 791/220), `/reservar/[slug]` 500/150 (458/137), `/privacidad` 500/150 (456/137), `/_not-found` 500/150 (448/134). `docs/RENDIMIENTO.md` con mediciones de producción (TTFB 392–608 ms, LCP 832–2312 ms, CLS ≤ 0,0053 en todas las rutas). Se corrigió el CLS del portal de reservas (`0,3131` mobile → `0,0053`; `0,0726` desktop → `0,0012`) con skeleton alineado en `dd5f355`.
- [x] **División de `app-shell.tsx`:** 13 vistas extraídas a `web/src/components/views/*View.tsx`; Reportes, Análisis, Configuración, Gastos y Liquidación con `next/dynamic`. `app-shell.tsx` pasa de ~134 KB / 2.776 líneas a ~73 KB / 1.692 líneas; primer render de `/` de 831.935 a 810.287 bytes raw (-21,6 KB). ADR-004 en `docs/ADRS.md`; los modales permanecen en el contenedor como trabajo futuro.
- [x] **Privacidad y seguridad en CI:** `docs/PRIVACIDAD.md` (inventario de datos, finalidades, proveedores, controles, conservación, checklist de cambio); `npm audit --omit=dev --audit-level=high` (0 vulnerabilidades); SBOM CycloneDX generado y publicado como artefacto; workflow CodeQL (`.github/workflows/codeql.yml`, `security-extended`) en push/PR/semanal; se corrigió el único aviso de CodeQL (`js/file-system-race` en `check-secrets.mjs`) leyendo el archivo antes de validar tamaño.
- [x] **Evidencia local:** `npm run verify` ✅ (lint, typecheck, secretos, Vitest 26/26, build, presupuesto de bundle), `npm run test:e2e` 4/4 ✅, `npm run check:prod` ✅.
- [x] **Evidencia CI/CD:** CI `50187836343` (commit `5c75de2`) ✅ y CodeQL `50187836229` ✅; CI `50188331413` (commit `dd5f355`) ✅ y CodeQL `50188331498` ✅; monitor manual `50188489116` ✅ sobre `dd5f355`. Todos los pasos de CI en verde (incluye auditoría, SBOM, 26 tests, build, presupuesto y E2E).
- [x] **Evidencia en producción:** `check:prod` OK en `/api/health`, `/`, `/privacidad`, `/reservar/default`; axe en vivo 0 violaciones en login (37 pases), privacidad (32) y reservas (37), `h1`/`main` y enlace de privacidad presentes, consola sin errores; `dd5f355` desplegado en Vercel.

**Riesgos residuales de F3:** Upstash aún no está configurado en Vercel (rate limit activo con fallback por instancia; configurar `UPSTASH_REDIS_REST_URL`/`TOKEN` para límite global); drill de restore real pendiente (F4); el monitor depende de GitHub Actions (puede retrasarse y el cron se pausa tras 60 días sin actividad); LCP desktop en `/reservar/default` 2,31 s (dentro de 2,5 s de campo, sobre objetivo de laboratorio 2,0 s); CSP mantiene `'unsafe-inline'` por requisito de Next.js; E2E no cubre aún panel autenticado/venta.

## Fase 4 · Release y mejora continua — ✅ Completada (2026-12-17, commits `48ff80f` + cierre documental/tag `v1.0.0`)

- [x] **Drill de restore real:** cluster temporal PostgreSQL 17 local (puerto 55432, base `barberia_drill`), stubs de Auth, migraciones `0001`–`0013`, respaldo lógico (`npm run backup`: 14 tablas, 144 filas, 42 KB, checksum verificado), `restore-supabase.mjs` en dry-run y `--apply --local-auth-stub`; conteos restaurados idénticos en las 14 tablas; cluster detenido y eliminado. Script `web/scripts/restore-supabase.mjs` (`npm run restore`) con dry-run por defecto, transacción y bloqueo de destino de producción compartida (verificado: exit 1 al apuntar a `uprtvwsmxtrdjnwimiux`). Evidencia en `docs/BACKUPS_Y_RECUPERACION.md`.
- [x] **Aislamiento RLS automatizado:** `web/supabase/tests/local_auth_stub.sql` y `rls_isolation.sql` (2 organizaciones, 2 admins, 1 fila por tabla en cada org): usuario A/B solo ven su organización en las 14 tablas; UPDATE/DELETE/INSERT cruzados bloqueados; UPDATE propio permitido; ROLLBACK final. Job `rls` en CI con PostgreSQL 17 aplica migraciones y ejecuta la prueba (run `50191683782` en verde, 43 s).
- [x] **Hallazgos corregidos con migración `0013`:** helper RLS sin `EXECUTE` para `authenticated` por 0009 y `UNIQUE` globales de `clientes.telefono`/`cierres_caja.fecha`; `0013_fix_rls_helpers_and_tenant_uniques.sql` re-otorga EXECUTE y crea `clientes_org_telefono_key`/`cierres_caja_org_fecha_key`; verificado en local (mismo teléfono y fecha permitidos en 2 orgs) y **aplicado en Supabase producción el 2026-12-17** vía SQL Editor con backup previo (`backups/barberia-backup-2026-12-18T00-51-42.json`, 144 filas). Verificación en producción: `authenticated` con EXECUTE, `anon` sin EXECUTE, constraints compuestos activos; `check:prod` OK y `/api/reservar/info?slug=default` 200.
- [x] **Versión `v1.0.0`:** `web/package.json`/lock a 1.0.0; `CHANGELOG.md` depurado a `[1.0.0]`; `docs/RELEASE.md` con notas, checklist, SemVer y política de mantenimiento; tag anotado `v1.0.0` y GitHub Release.
- [x] **Rollback ensayado en Vercel:** promoción de `dpl_DQL5LnAUWeoD6ZY8ggCwMpvDcgWk` (`a057aa5`, F3) → health `a057aa5` y `check:prod` OK; re-promoción de `dpl_8vgLJ4VPQ9ZJvyTyxgvt4hkdGeJf` (`48ff80f`, F4) → health `48ff80f` y `check:prod` OK. Registrado en `docs/RELEASE.md`.
- [x] **Reauditoría:** scorecard final **43/60 = 71,7 % (Sólido)**; D5 3→4 (release + rollback), D13 3→4 (restore drill + scripts + RLS), D15 2→3 (release, changelog, política de mantenimiento). Ver `docs/AUDITORIA_PLAYBOOK.md`.
- [ ] **Backlog posterior a v1.0.0 (no bloqueante):** configurar Upstash en Vercel; E2E autenticado del panel/venta; drill de restore en proyecto Supabase remoto de pruebas; nonces CSP; extraer modales de `app-shell.tsx`; matriz de requisitos/trazabilidad (D1) y contratos OpenAPI (D9).

## Fase 5 · Endurecimiento continuo (posterior a v1.0.0) — 🔄 En curso

- [x] **E2E autenticado del panel y venta POS** (`web/tests/e2e/panel.spec.ts`): intercepta Supabase Auth/PostgREST/RPC con un mock de red (sin tocar datos reales); cubre login, dashboard con datos, vista dinámica Reportes y venta de producto verificando payload RPC `crear_venta` y fila en Ventas. Incluye `AxeBuilder` sin violaciones en dashboard, Reportes y modal de venta. Suite E2E: **5/5** local.
- [x] **Accesibilidad del panel autenticado:** `--text-3` a `#8f9bb0` (contraste ≥ 6:1), `contrastTextColor()` para iniciales de avatar, 48 etiquetas de modales asociadas, 13 botones de cierre con `aria-label`/`type="button"`, títulos de modal `h2` + `role="dialog"`/`aria-modal`/`aria-labelledby`, jerarquía `h2` en vistas y filtros de Reportes etiquetados; axe 0 violaciones en dashboard, Reportes y modal de venta.
- [x] **Contrato OpenAPI 3.1** (`docs/openapi.yaml`): 5 endpoints (`/api/health`, `/api/reservar/info`, `/api/reservar/slots`, `/api/reservar`, `/api/admin/create-user`), esquemas, errores, rate limit y bearer auth; YAML validado con PyYAML (`openapi 3.1.0`, 5 paths, 5 schemas); **5 pruebas de contrato** automatizadas (`web/tests/unit/openapi.test.ts`) verifican rutas/métodos exportados, `$ref`, descripciones de respuestas, bearer y rate limit.
- [x] **Matriz de requisitos y trazabilidad** (`docs/REQUISITOS.md`): 13 RF + 7 RNF con criterios de aceptación, implementación/evidencia y cobertura de pruebas.
- [x] **Dependabot** (`.github/dependabot.yml`): npm en `/web` y GitHub Actions, semanal, agrupado (minor/patch); validado con PyYAML y primer PR abierto con CI en verde.
- [x] **Rate limit compartido en producción (Upstash/Vercel):** base Upstash Redis `upstash-kv-coffee-bell` (plan Free, región iad1) creada y conectada al proyecto Vercel `barberia` (Production y Preview); variables `KV_REST_API_URL`/`KV_REST_API_TOKEN` verificadas en Vercel; `rate-limit.ts` acepta alias `KV_REST_API_*` y `UPSTASH_REDIS_REST_*` (prueba unitaria añadida).
- [x] **Axe en las 13 vistas del panel:** recorrido E2E con `AxeBuilder` sin violaciones en Dashboard, Agenda, Clientes, Ventas, Caja, Gastos, Barberos, Liquidación, Servicios, Productos, Reportes, Análisis y Configuración, más el modal de venta; controles de fecha/agenda con nombre accesible, encabezados «Acciones» en tablas y filtro de Análisis etiquetado.
- [x] **Extracción de modales:** 10 de 13 modales movidos a `web/src/components/modals/` (Barbero, Gasto, Org, Cliente, Servicio, Producto, Venta, Pago, CierreCaja, CreateUser); `app-shell.tsx` queda en ~41 KB / 947 líneas (antes ~73 KB / 1.692). Quedan cita, atención directa y detalle de cita en el contenedor.
- [x] **Validación de contrato en runtime:** `openapi.test.ts` ejecuta las 5 API routes reales y valida los cuerpos contra los esquemas OpenAPI (health 200; info/slots/reservar/admin 400/401); total **34 tests Vitest**.
- [x] **CSP con nonce por petición:** `web/src/proxy.ts` emite `script-src 'self' 'nonce-…' 'strict-dynamic'` (sin `'unsafe-inline'`) y nonce único por petición; `style-src` conserva `'unsafe-inline'` por atributos `style` inline de React/Next; CSP fuera de `next.config.mjs`; `/`, `/privacidad` y `not-found.tsx` con `await connection()` (render dinámico); 2 pruebas unitarias de proxy + verificación E2E del header y nonce en scripts; nonce CSP verificado en producción (`3993717`).
- [x] **Modales 13/13 extraídos:** los 3 restantes (Cita, CitaDetail, WalkIn) se movieron a `web/src/components/modals/`; `app-shell.tsx` queda en **29,1 KB / 682 líneas** (desde ~73 KB / 1.692) y conserva solo estado, sesión, sidebar, topbar y acciones.
- [x] **Axe en los 13 modales:** E2E que abre cada modal y lo analiza con `AxeBuilder` → **0 violaciones**; se añadió `role="status"` + `aria-live="polite"` al contenedor de toasts. Suite E2E: **7/7**.
- [x] **Contrato runtime completo de reservas:** `openapi.test.ts` (7 pruebas) valida health 200, errores 400/401 de las 5 rutas, y con Supabase simulado info 200, slots 200, reservar 200, 409 (cruce) y 429 (rate limit) contra los esquemas OpenAPI. Total **37 tests Vitest**.
- [ ] **Pendiente (no bloqueante):** retirar `'unsafe-inline'` de `style-src` (requiere migrar estilos inline a clases/CSS); drill de restore/E2E en proyecto Supabase real de pruebas; revisión de accesibilidad con usuarios y pentest externo.
- **Evidencia local:** `npm run lint` ✅, `npm run typecheck` ✅, `npm run test` **37/37** ✅, `npm run test:e2e` **7/7** ✅ (Chrome local), `npm run verify` ✅, PyYAML OK. **CI:** run `50198065279` ✅ y CodeQL `50198065318` ✅ sobre `6db332a`; iteraciones posteriores en la bitácora.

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
| 2026-12-17 | F3 | Resiliencia (rate limit Upstash/fallback, timeout/retry seguro), health, monitor, logger, backups, presupuesto, vistas por módulo y SAST/SBOM/audit | `5c75de2` | Local: verify (26 tests, build, budget) y E2E 4/4; backup 14 tablas/144 filas/42 KB checksum OK; CI `50187836343` y CodeQL `50187836229` en verde |
| 2026-12-17 | F3 | Skeleton de carga en reservas (CLS) y reintentos en `check-production` | `dd5f355` | check:prod OK; axe en vivo 0/37, 0/32, 0/37; CLS mobile 0,3131→0,0053 y desktop 0,0726→0,0012; CI `50188331413`, CodeQL `50188331498`, monitor `50188489116` en verde |
| 2026-12-17 | F3 | Cierre documental: auditoría, rendimiento, backups, privacidad, ADR, handoff y fix CodeQL en `check-secrets` | `a057aa5` | CodeQL sin alertas abiertas; documentación actualizada con evidencia de producción |
| 2026-12-17 | F4 | Drill de restore/RLS local, script `restore-supabase.mjs`, migración `0013`, tests SQL y job `rls` en CI; versión 1.0.0 | `48ff80f` | CI `50191683782` verde (quality + rls PostgreSQL 17) y CodeQL `50191683734` verde; restore 14/14 tablas (144 filas) y RLS aislado OK; guard de producción verificado |
| 2026-12-17 | F4 | Rollback ensayado en Vercel: `a057aa5` → `48ff80f` | `48ff80f` | Promote a `dpl_DQL5...` OK (health `a057aa5`, check:prod OK); re-promote a `dpl_8vgL...` OK (health `48ff80f`, check:prod OK); registrado en `docs/RELEASE.md` |
| 2026-12-17 | F4 | Release `v1.0.0`: changelog depurado, notas/checklist, reauditoría 71,7 % y cierre documental | tag `v1.0.0` (`89a56e5`) | `CHANGELOG.md`, `docs/RELEASE.md`, `docs/AUDITORIA_PLAYBOOK.md`, handoff F4; tag y GitHub Release publicados |
| 2026-12-17 | F4 (post-release) | Migración `0013` aplicada en Supabase producción vía SQL Editor con backup lógico previo | `dc777c5` | Backup `backups/barberia-backup-2026-12-18T00-51-42.json` (144 filas, checksum OK); editor `Success. No rows returned`; verificación: `auth_cur_org=true`, `anon_cur_org=false`, constraints `clientes_org_telefono_key`/`cierres_caja_org_fecha_key`; `check:prod` OK e `/api/reservar/info?slug=default` 200 |
| 2026-12-17 | F5 | E2E autenticado del panel y venta POS, OpenAPI 3.1, matriz de requisitos y Dependabot | `6db332a` | Local: lint/typecheck/26 tests/5 E2E/verify OK; CI `50198065279` ✅ (quality + rls), CodeQL `50198065318` ✅ (0 alertas); PyYAML OK; Dependabot abrió su primer PR con CI en verde |
| 2026-12-17 | F5 (iteración 2) | Axe del panel (0 violaciones) + correcciones WCAG + 5 pruebas de contrato OpenAPI | `198c478` | Local: 32 tests, 5 E2E, verify ✅; CI `50200243079` ✅ (quality + rls), CodeQL `50200243076` ✅ (0 alertas) |
| 2026-12-17 | F5 (iteración 3) | Upstash Redis `upstash-kv-coffee-bell` conectado a Vercel Production/Preview y alias `KV_REST_API_*` en `rate-limit.ts` | `32f58dd` | `vercel env ls production` muestra `KV_REST_API_URL`/`KV_REST_API_TOKEN` (+ `KV_URL`, `REDIS_URL`, read-only); 33 tests; CI `50201236169` ✅ (quality + rls), CodeQL `50201236029` ✅ (0 alertas); deploy `32f58dd` y `check:prod` OK |
| 2026-12-17 | F5 (iteración 4) | Axe en las 13 vistas + validación runtime OpenAPI + extracción de 10 modales | `e94fb2d` | Local: 34 tests, 6 E2E, verify ✅; axe 0 violaciones en todas las vistas; `app-shell` 40,9 KB / 947 líneas; CI `50203509136` ✅ (quality + rls), CodeQL `50203509104` ✅ (0 alertas); deploy `e94fb2d` y `check:prod` OK |
| 2026-12-17 | F5 (iteración 5) | CSP con nonce por petición + `strict-dynamic` sin `unsafe-inline` en scripts; `not-found` dinámico; merge PR Dependabot #1 | `3993717` + `cf1d68c` | Local: 36 tests, 6 E2E, verify ✅, nonce en script y header coincidentes; CI `50204430866` ✅, CodeQL `50204430839` ✅ (0 alertas); deploy `3993717` con `check:prod` OK; perf live TTFB 280–480 ms / LCP 836–2080 ms / CLS ≤0,0012 |
| 2026-12-17 | F5 (iteración 6) | 3 modales restantes extraídos (13/13), axe de los 13 modales y contrato runtime de reservas 200/409/429 | (commit de esta iteración) | Local: 37 tests, 7 E2E, verify ✅; axe 0 violaciones en 13 vistas y 13 modales; `app-shell` 29,1 KB / 682 líneas; CI/CodeQL en cierre |

## Riesgos abiertos / backlog posterior a v1.0.0
- **Migración `0013`:** aplicada y verificada en local, CI y Supabase producción (2026-12-17); sin pendientes.
- **Rate limit:** compartido activo con Upstash Redis (`upstash-kv-coffee-bell`, plan Free) conectado a Vercel Production/Preview vía `KV_REST_API_URL`/`KV_REST_API_TOKEN`; el fallback por instancia permanece como resiliencia. Monitorear la cuota Free (500.000 comandos/mes).
- **CSP:** `script-src` con nonce por petición + `strict-dynamic` (sin `'unsafe-inline'`); `style-src` conserva `'unsafe-inline'` por atributos `style` inline (migrar a clases/CSS para retirarlo). Las páginas son dinámicas por el nonce (sin optimización estática); el rendimiento medido en producción se mantiene (TTFB 280–480 ms, LCP 836–2080 ms).
- **Rendimiento:** LCP desktop de `/reservar/default` 2,08 s (aceptable < 2,5 s, ligeramente sobre el objetivo de laboratorio 2,0 s); los modales ya están fuera de `app-shell.tsx` (~29 KB) pero siguen importados estáticamente.
- **Pruebas:** E2E del panel usa Supabase simulado (no un proyecto Supabase real de pruebas); RLS está cubierto por SQL en CI (PostgreSQL 17) pero no hay drill remoto en proyecto Supabase de pruebas.
- **Monitoreo:** depende de GitHub Actions (retrasos de cron y pausa tras 60 días sin actividad); revisar mensualmente.
- **Accesibilidad:** axe cubre login, privacidad, portal público, 13 vistas y 13 modales del panel; falta revisión manual con usuarios y pentest externo.
- **Estilos:** `style-src` conserva `'unsafe-inline'` por atributos `style` inline (migrar a clases/CSS para retirarlo).
