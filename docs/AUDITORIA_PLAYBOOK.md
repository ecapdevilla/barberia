# Auditoría Playbook v2 — Barbería El Corte

- **Proyecto:** `ecapdevilla/barberia` · https://barberia-three-sigma.vercel.app
- **Fecha:** 2026-12-17 · **Nivel:** **Nivel 2 — Profesional / comercial** (app con autenticación, datos personales de clientes, multi-tenant y operación real).
- **Alcance:** repositorio `barberia/` (raíz + `web/`), producción (`/`, `/privacidad`, `/reservar/default`, `/api/health`), Supabase (migraciones y modelo documentado), release `v1.0.0`.

## 1. Resultado global

| Momento | Puntaje | Ajustado | Estado playbook |
|---|---|---|---|
| Línea base (auditoría inicial 2026-12-17) | 19 / 60 | **31,7 %** | Básico con deuda riesgosa (31–60 %) |
| Tras Fases 0–1 | 21 / 60 | **35,0 %** | Básico con deuda riesgosa |
| Tras Fases 0–2 | 27 / 60 | **45,0 %** | Básico con deuda riesgosa |
| Tras Fases 0–3 | 40 / 60 | **66,7 %** | Sólido (61–80 %) |
| Tras Fases 0–4 (release `v1.0.0`) | 43 / 60 | **71,7 %** | Sólido |
| Tras aplicar `0013` en producción (2026-12-17) | 44 / 60 | **73,3 %** | Sólido |
| Post v1.0.0: E2E panel/venta, OpenAPI, requisitos y Dependabot (2026-12-17) | 48 / 60 | **80,0 %** | Sólido |
| Post v1.0.0 iteración 2: axe del panel y pruebas de contrato (2026-12-17) | 49 / 60 | **81,7 %** | Avanzado (81–100 %) |
| Post v1.0.0 iteración 3: Upstash compartido activo en producción (2026-12-17) | 50 / 60 | **83,3 %** | Avanzado (81–100 %) |
| **Post v1.0.0 iteración 4: axe 13 vistas, contrato runtime y 10 modales extraídos (2026-12-17)** | **51 / 60** | **85,0 %** | **Avanzado (81–100 %)** |

Máximo aplicable 60 (15 dimensiones × 4).
- Cambios F2: D3 2→3, D4 0→3, D5 2→3, D14 2→3.
- Cambios F3: D2 2→3, D6 1→3, D7 0→3, D8 2→3, D9 1→2, D12 2→3, D13 0→3, D15 1→2.
- Cambios F4: D5 3→4 (release `v1.0.0` etiquetado + rollback ensayado), D13 3→4 (drill de restore real + script + RLS en CI), D15 2→3 (changelog depurado, checklist de release y política de mantenimiento).
- Cambios post-release v1.0.0: D8 3→4 (`0013` aplicada y verificada en producción), D1 1→2 (matriz de requisitos/trazabilidad), D4 3→4 (E2E autenticado del panel y venta POS), D9 2→3 (contrato OpenAPI 3.1 + pruebas de contrato y validación runtime), D11 2→4 (axe del panel en las 13 vistas + modal de venta y correcciones WCAG), D15 3→4 (Dependabot semanal + política de mantenimiento), D6 3→4 (Upstash Redis compartido conectado a Vercel Production/Preview con alias `KV_REST_API_*` y fallback).

## 2. Scorecard (15 dimensiones)

| # | Dimensión | Base | F0–F2 | F0–F3 | **Post-v1** | Evidencia y brecha principal |
|---|---|---:|---:|---:|---:|---|
| D1 | Requisitos y trazabilidad | 1 | 1 | 1 | **2** | `docs/REQUISITOS.md`: 13 RF + 7 RNF con criterios de aceptación, implementación/evidencia y cobertura de pruebas; brecha: sin integración automática con issues (no aplica a proyecto unipersonal) |
| D2 | Diseño y arquitectura | 2 | 2 | 3 | **3** | Capas claras, multi-tenant/RLS, ADR-001..005, `app-shell` dividido en 13 vistas (5 dinámicas) y 10 modales extraídos a `components/modals/`; `app-shell` ~41 KB / 947 líneas; brecha: quedan 3 modales (cita, atención directa, detalle) |
| D3 | Código y control de versiones | 2 | 3 | 3 | **3** | Commits descriptivos, TypeScript + ESLint, repo limpio, AGENTS/LICENSE, CI con gates, tag `v1.0.0`; revisión obligatoria no aplica a proyecto unipersonal |
| D4 | Pruebas y verificación | 0 | 3 | 3 | **4** | 26 Vitest + **5 E2E** Playwright/axe (4 públicas + panel autenticado con Supabase simulado: login, dashboard, vista dinámica y venta POS vía RPC `crear_venta`) + job `rls` con migraciones y aislamiento RLS en PostgreSQL 17; brecha: E2E contra un proyecto Supabase real de pruebas |
| D5 | CI/CD, releases y entornos | 2 | 3 | 3 | **4** | Vercel + GitHub Actions (lint, tipos, secretos, audit, SBOM, tests, build, budget, E2E, RLS), CodeQL, monitor, release `v1.0.0`, changelog y rollback ensayado en producción |
| D6 | Errores y resiliencia | 1 | 1 | 3 | **4** | Rate limit compartido **activo en producción con Upstash Redis** (`upstash-kv-coffee-bell`, integración Vercel Production/Preview, env `KV_REST_API_*` aceptadas como alias) + fallback a memoria probado; timeout 8 s, reintento seguro GET/HEAD, mutaciones sin reintento, logs JSON sanitizados |
| D7 | Observabilidad y operación | 0 | 0 | 3 | **3** | `/api/health`, monitor cada 30 min con alerta por fallo, logs JSON en Vercel, runbook `docs/OPERACION.md`; brecha: sin APM/RUM de terceros (decisión de privacidad) |
| D8 | Datos, migraciones y calidad | 2 | 2 | 3 | **4** | 13 migraciones incrementales con RLS/hardening (0013 corrige EXECUTE de helpers y unicidad por org, **aplicada y verificada en producción el 2026-12-17** con backup previo); migraciones y aislamiento RLS automatizados en CI (PostgreSQL 17) y drill de restore/RLS local; brecha: drill remoto en proyecto Supabase de pruebas |
| D9 | Integraciones y contratos | 1 | 1 | 2 | **3** | Contrato **OpenAPI 3.1** (`docs/openapi.yaml`) para las 5 API routes + **6 pruebas de contrato** en Vitest (`openapi.test.ts`: rutas/métodos exportados, `$ref`, respuestas, bearer, rate limit y **validación runtime** de respuestas reales health 200 / info, slots, reservar y admin 400/401 contra los esquemas); brecha: respuestas exitosas de info/slots/reservar con Supabase simulado |
| D10 | Seguridad, privacidad y cumplimiento | 2 | 3 | 3 | **3** | CSP, HSTS Vercel, service key solo servidor, JWT + master, RLS verificada en SQL, 0 secretos; CI con audit/SBOM/CodeQL (0 alertas); `/privacidad` + `docs/PRIVACIDAD.md`; brecha: CSP con `'unsafe-inline'` (nonces pendientes) |
| D11 | UX y accesibilidad | 1 | 2 | 2 | **4** | 0 violaciones axe en login, privacidad y reservas (local y producción) **y en las 13 vistas del panel autenticado + modal de venta** (dashboard, agenda, clientes, ventas, caja, gastos, barberos, liquidación, servicios, productos, reportes, análisis, configuración); contraste `--text-3` #8f9bb0, avatares con texto legible, 48 etiquetas de modal, cierres con `aria-label`, diálogo `role`/`aria-modal`/`aria-labelledby`, jerarquía h1→h2, controles de agenda con nombre accesible y encabezados «Acciones»; brecha: revisión manual con usuarios y axe de los modales no abiertos en el E2E |
| D12 | Rendimiento, escalabilidad y FinOps | 2 | 2 | 3 | **3** | Presupuesto de bundle en CI (`/` 791 KB raw/220 gzip, límite 850/240), split de `app-shell` (-21,6 KB en primer render), LCP 0,83–2,31 s, CLS ≤0,0053, TTFB ≤608 ms; brecha: LCP desktop 2,31 s sobre objetivo de laboratorio y sin pruebas de carga |
| D13 | Backups y recuperación (DR) | 0 | 0 | 3 | **4** | `docs/BACKUPS_Y_RECUPERACION.md` con RPO/RTO; `npm run backup` y `npm run restore` (dry-run por defecto, guard de producción); drill de restore real local: 14/14 tablas y 144 filas idénticas + RLS aislado; brecha: repetir en proyecto Supabase remoto de pruebas (recomendado) |
| D14 | Documentación, contexto y agentes IA | 2 | 3 | 3 | **3** | README raíz + `web/README.md` + `docs/` (plan, auditoría, operación, backups, privacidad, rendimiento, release, ADR, handoffs, changelog), AGENTS.md, scripts y CI documentados; brecha: banco formal de evaluación de agentes |
| D15 | Mantenimiento, soporte y ciclo de vida | 1 | 1 | 2 | **4** | Release `v1.0.0` etiquetado, changelog depurado, política de versionado/mantenimiento y revisión trimestral en `docs/RELEASE.md`, monitor, contacto visible y **Dependabot semanal** (`.github/dependabot.yml`) para npm y GitHub Actions; brecha: sin SLA/ventana de soporte formal |

## 3. Hallazgos priorizados

| # | Hallazgo | Severidad | Estado |
|---|---|---|---|
| 1 | Sin pruebas automatizadas ni CI para app con auth/RLS/ventas | Alta | **Corregido en F2/F4 y post-v1.0.0**: 26 Vitest + 5 E2E (públicas y panel autenticado/venta) + job `rls` con migraciones y aislamiento RLS; CI verde |
| 2 | Login sin `main`/`h1` y contraste insuficiente en textos secundarios | Alta (accesibilidad) | **Corregido** en F1: axe 0 violaciones en login, privacidad y reservas |
| 3 | Sin política de privacidad para datos de clientes/reservas | Alta (privacidad) | **Corregido** en F1: `/privacidad` + enlaces; revisión en `docs/PRIVACIDAD.md` (F3) |
| 4 | Sin CSP | Media | **Corregido** en F1 en `web/next.config.mjs` (verificada en producción); nonces evaluados a futuro |
| 5 | Rate limit de reservas solo en memoria por instancia | Media | **Corregido F3 y activado en producción (post-v1.0.0)**: Upstash Redis REST `upstash-kv-coffee-bell` conectado a Vercel Production/Preview con `KV_REST_API_URL`/`KV_REST_API_TOKEN`; alias soportados y probados (33 tests) + fallback |
| 6 | Sin backups/restore documentados ni RPO/RTO de Supabase | Alta | **Corregido en F4**: documentación RPO/RTO, backup y restore probados en drill local (14 tablas/144 filas, checksum), scripts `backup`/`restore`; falta drill en proyecto Supabase remoto de pruebas (recomendado, no bloqueante) |
| 7 | Sin monitoreo/alertas/health checks | Media | **Corregido en F3**: `/api/health`, workflow `monitor.yml` (run `50188489116` verde), logs estructurados y runbook |
| 8 | `app-shell.tsx` monolítico (~137 KB) y sin presupuesto de rendimiento | Media | **Corregido en F3**: 13 vistas por módulo, 5 con carga diferida, presupuesto en CI; `app-shell` ~73 KB |
| 9 | Botones “Cerrar sesión” dentro de formularios sin `type` | Baja (bug funcional) | **Corregido** en F1 (`type="button"`) |
| 10 | CLS alto en `/reservar/[slug]` (0,3131 mobile) por pantalla de carga centrada | Media (UX) | **Corregido en F3** (`dd5f355`): skeleton alineado, CLS 0,0053 mobile / 0,0012 desktop |
| 11 | Sin auditoría de dependencias, SAST ni SBOM en CI | Media (seguridad) | **Corregido en F3**: `npm audit` (0 vulnerabilidades), SBOM CycloneDX artefacto, CodeQL verde con 0 alertas; aviso `js/file-system-race` corregido |
| 12 | RLS no verificada en base limpia; migración 0005 con orden frágil, 0009 revocaba EXECUTE de helpers y `UNIQUE` globales impedían multi-org | Alta (datos/seguridad) | **Corregido en F4**: job `rls` en CI (migraciones + aislamiento 14 tablas), migración `0013` (EXECUTE + `UNIQUE` compuestos) **aplicada y verificada en Supabase producción el 2026-12-17** (`auth_cur_org=true`, `anon_cur_org=false`, constraints compuestos activos) |
| 13 | Sin release formal, changelog depurado ni rollback ensayado | Media | **Corregido en F4**: `v1.0.0` tag + GitHub Release, `CHANGELOG.md`, `docs/RELEASE.md`, rollback `a057aa5` ↔ `48ff80f` verificado en Vercel |
| 14 | Sin E2E autenticado del panel/venta ni drill remoto en Supabase de pruebas | Media | **Parcialmente corregido post-v1.0.0**: E2E autenticado del panel y venta POS con Supabase simulado (`panel.spec.ts`); queda drill remoto en proyecto Supabase de pruebas y E2E contra Supabase real (no bloqueante) |
| 15 | Sin matriz de requisitos, contrato API formal ni automatización de dependencias | Baja/Media | **Corregido post-v1.0.0**: `docs/REQUISITOS.md`, `docs/openapi.yaml` (OpenAPI 3.1) + 5 pruebas de contrato (`openapi.test.ts`) y `.github/dependabot.yml`; brecha: validación de esquemas en runtime y SLA formal |
| 16 | Panel autenticado sin auditoría axe: modales sin etiquetas asociadas, botón cerrar sin nombre, contraste insuficiente y jerarquía h3 | Media (accesibilidad) | **Corregido post-v1.0.0 iteración 2**: axe 0 violaciones en dashboard, Reportes y modal de venta; ver `tests/e2e/panel.spec.ts` |

## 4. Evidencia de línea base
- `npm run lint` OK · `npx tsc --noEmit` OK · `npm run build` OK (Next.js 16.5.2, rutas `/`, `/reservar/[slug]`, `/api/*`).
- Producción: HTTP 200 en `/` y `/reservar/default`; cabeceras HSTS, X-Frame-Options SAMEORIGIN, nosniff, Referrer-Policy, Permissions-Policy; sin CSP antes de F1.
- `axe-core 4.10/4.14` login: 3 violaciones serias (`color-contrast` en `.auth-sub`), 3 moderadas (`landmark-one-main`, `page-has-heading-one`, `region` con 5 nodos).
- Historial Git limpio de secretos (solo `web/.env.local.example`); `.env*.local` y `.vercel` ignorados; sin tags ni workflows.

## 5. Evidencia tras Fases 0–1 (producción verificada)
- **Accesibilidad en vivo (Vercel, `axe-core 4.14.1`):** `/` login **0 violaciones** (37 pases), `/privacidad` **0 violaciones** (32 pases), `/reservar/default` **0 violaciones** (37 pases; antes 2 críticas de etiquetas + 2 moderadas de estructura); `h1` y `main` presentes, enlace a `/privacidad` visible en login y reservas, consola sin errores.
- **Cabecera `Content-Security-Policy` activa en producción** en `/`, `/privacidad` y `/reservar/default`: `default-src 'self'`; `script-src 'self' 'unsafe-inline'`; `style-src 'self' 'unsafe-inline'`; `img-src 'self' data: blob: https://*.supabase.co`; `connect-src 'self' https://*.supabase.co wss://*.supabase.co`; `frame-ancestors 'self'`; `object-src 'none'`; `upgrade-insecure-requests`. Se mantienen HSTS, X-Frame-Options SAMEORIGIN, nosniff, Referrer-Policy y Permissions-Policy.
- `/privacidad` publicada (HTTP 200, título correcto) y enlazada desde login y pie del portal de reservas.
- Se integró el commit remoto `4cdca24` (crédito de desarrollo) y se corrigieron regresiones de codificación/BOM en `layout.tsx` (`5a24b72`).
- Lint, tipos y build en verde tras todos los cambios; commits `8773dbc`, `5a24b72`, `31ab754` desplegados en Vercel.

## 6. Evidencia Fase 2 (pruebas y CI)
- **Local:** `npm run lint` ✅, `npm run typecheck` ✅, `npm run check:secrets` ✅, `npm run test` 17/17 ✅, `npm run build` ✅, `npm run test:e2e` 4/4 ✅.
- **CI (GitHub Actions):** workflow `CI` verde en `main`, run `50185275767` (commit `1edd516`): `npm ci` reproducible, lint, tipos, secretos, Vitest 17/17, build de producción, Chromium + Playwright/axe 4/4. El propio CI detectó y corrigió una desincronización de `package-lock.json` (`d8d5d4d` → `1edd516`).
- **Cobertura de pruebas:** utilidades de agenda/formato, LoginScreen (accesibilidad, validación, credenciales inválidas), validación de `POST /api/reservar` y control de acceso de `POST /api/admin/create-user`; E2E de login, privacidad y flujo completo de reserva pública con API simulada y axe sin violaciones.

## 7. Evidencia Fase 3 (rendimiento, observabilidad y operación)
- **Local (`dd5f355`):** `npm run verify` ✅ (lint, typecheck, secretos, Vitest **26/26**, build, presupuesto de bundle), `npm run test:e2e` **4/4** ✅, `npm run check:prod` ✅.
- **CI/CD:** CI `50187836343` (commit `5c75de2`) ✅ — incluye `npm audit --omit=dev` (0 vulnerabilidades), generación/validación de SBOM CycloneDX y publicación como artefacto, build, presupuesto y E2E; CodeQL `50187836229` ✅. CI `50188331413` (commit `dd5f355`) ✅, CodeQL `50188331498` ✅ y monitor manual `50188489116` ✅ sobre `dd5f355`.
- **Respaldo lógico:** `npm run backup` → 14 tablas, 144 filas, 42 KB, checksum SHA-256 verificado tras releer el archivo; archivo temporal eliminado. Procedimiento y RPO/RTO en `docs/BACKUPS_Y_RECUPERACION.md`.
- **Monitoreo:** `GET /api/health` → `{"status":"ok","service":"barberia","commit":"...",...}` con `no-store`; `npm run check:prod` OK en health, login, privacidad y reservas; monitor programado cada 30 min con reintentos.
- **Rendimiento (producción, Playwright/Chromium):** TTFB 392–608 ms; LCP 832–2312 ms; CLS 0 en `/` y `/privacidad`, 0,0012 desktop / 0,0053 mobile en `/reservar/default` (antes 0,0726 / 0,3131; corregido con skeleton en `dd5f355`). Presupuesto de bundle: `/` 791 KB raw / 220 KB gzip (límite 850/240), `/reservar/[slug]` 458/137 (límite 500/150), `/privacidad` 456/137, `/_not-found` 448/134.
- **División de `app-shell`:** 13 vistas en `web/src/components/views/`; 5 con `next/dynamic`; `app-shell.tsx` 134 KB → ~73 KB; primer render de `/` 831.935 → 810.287 bytes raw (-21,6 KB).
- **Seguridad/privacidad:** `docs/PRIVACIDAD.md` con inventario de datos y proveedores; `logger.ts` con denylist de PII/secretos; aviso CodeQL `js/file-system-race` corregido en `check-secrets.mjs`.
- **Accesibilidad en vivo tras `dd5f355`:** axe 0 violaciones en login (37 pases), privacidad (32) y reservas (37); consola sin errores.

## 8. Evidencia Fase 4 (release `v1.0.0`, restore/RLS y rollback)
- **Drill de restore local (PostgreSQL 17, cluster temporal):** stubs de Auth + migraciones `0001`–`0013`; `npm run backup` → 42 KB, 144 filas, checksum `27e7f18e…a66b9`; `restore-supabase.mjs` en dry-run y `--apply --local-auth-stub` → **14/14 tablas con conteos idénticos** (organizaciones 7, barberos 22, servicios 35, productos 35, clientes 12, citas 13, pagos 3, ventas 2, venta_items 3, cierres_caja 1, gastos 2, profiles 4, membresias 4, invitaciones 1). Guard de producción verificado: el script bloquea `uprtvwsmxtrdjnwimiux` (exit 1). Cluster detenido y eliminado.
- **RLS y multi-tenant (drill local):** `rls_isolation.sql` → usuarios A y B solo ven su organización en las 14 tablas; UPDATE/DELETE/INSERT cruzados bloqueados; UPDATE propio permitido; `ROLLBACK` sin residuos. Tras `0013`: mismo teléfono de cliente y misma fecha de cierre permitidos en 2 organizaciones (`clientes_org_telefono_key`, `cierres_caja_org_fecha_key`) y helpers RLS ejecutables por `authenticated` (anon revocado).
- **CI (`48ff80f`):** run `50191683782` ✅ con dos jobs: `quality` (lint, tipos, secretos, audit, SBOM, 26 tests, build, budget, E2E 4/4) y `rls` (PostgreSQL 17, migraciones `0001`–`0013`, `rls_isolation.sql`, 43 s). CodeQL `50191683734` ✅; 0 alertas abiertas.
- **Rollback ensayado en Vercel:** promote de `dpl_DQL5LnAUWeoD6ZY8ggCwMpvDcgWk` (`a057aa5`) → health `a057aa5` y `check:prod` OK; re-promote de `dpl_8vgLJ4VPQ9ZJvyTyxgvt4hkdGeJf` (`48ff80f`) → health `48ff80f` y `check:prod` OK. Sin rebuild ni cambios de datos.
- **Release:** `web/package.json`/lock `1.0.0`, `CHANGELOG.md` depurado, `docs/RELEASE.md` (notas, checklist, SemVer, mantenimiento), tag anotado `v1.0.0` (commit `89a56e5`) y GitHub Release; scorecard al release **43/60 = 71,7 %**.
- **Migración `0013` aplicada en producción (post-release, 2026-12-17):** backup lógico previo en `backups/barberia-backup-2026-12-18T00-51-42.json` (144 filas, checksum `27e7f18e…a66b9`, ignorado por Git); ejecución en SQL Editor de Supabase (cuenta EstibenCapdevilla, proyecto `uprtvwsmxtrdjnwimiux`, org `drogueria`) → `Success. No rows returned`; verificación: `auth_cur_org=true`, `anon_cur_org=false`, `clientes_org_telefono_key UNIQUE (organizacion_id, telefono)`, `cierres_caja_org_fecha_key UNIQUE (organizacion_id, fecha)`; `npm run check:prod` OK y `/api/reservar/info?slug=default` HTTP 200. Scorecard tras release + `0013`: **44/60 = 73,3 %**.
- **Pendiente opcional:** configurar Upstash en Vercel para rate limit global; el fallback por instancia sigue activo.

## 9. Evidencia endurecimiento continuo posterior a `v1.0.0` (2026-12-17)
- **E2E autenticado del panel (`web/tests/e2e/panel.spec.ts`):** red simulada de Supabase (Auth `/auth/v1/*`, PostgREST `/rest/v1/*` y RPC `crear_venta`) sin tocar producción; el test inicia sesión, verifica Dashboard con datos (1 cita hoy, Ana Barbera), navega a Reportes (chunk `next/dynamic`) y registra una venta de “Cera capilar” por `$15.000` con método `nequi`; valida el payload RPC `p_items/p_metodo/p_cliente_id/p_barbero_id/p_cita_id`, el toast “Venta registrada” y la fila en Ventas. Suite completa: **5/5 E2E en verde local** (`PW_CHANNEL=chrome npm run test:e2e`).
- **Contrato API:** `docs/openapi.yaml` (OpenAPI 3.1.0) con 5 paths y 5 schemas; validado sintácticamente con PyYAML.
- **Requisitos:** `docs/REQUISITOS.md` con 13 RF + 7 RNF, criterios de aceptación, evidencia y cobertura de pruebas.
- **Dependabot:** `.github/dependabot.yml` con 2 ecosistemas (npm en `/web`, GitHub Actions), actualización semanal agrupada; validado con PyYAML.
- **Local (`6db332a`):** `npm run lint` ✅, `npm run typecheck` ✅, `npm run test` 26/26 ✅, `npm run test:e2e` 5/5 ✅, `npm run verify` ✅.
- **CI/CodeQL:** run `50198065279` ✅ (quality con 26 tests + 5 E2E, build, budget y job `rls` PostgreSQL 17) y CodeQL `50198065318` ✅ (0 alertas abiertas) sobre `6db332a`; Dependabot abrió su primer PR (`dependabot/github_actions/github-actions-c923ae5b31`) con CI en PR `50198236890` ✅.
- **Iteración 2 (axe del panel + contrato, commit `198c478`):** `AxeBuilder` sin violaciones en dashboard, Reportes y modal de venta dentro de `panel.spec.ts`; se corrigieron contraste (`--text-3` #8f9bb0, `contrastTextColor` en avatares), 48 etiquetas de modales, 13 cierres con `aria-label`/`type="button"`, `role="dialog"`/`aria-modal`/`aria-labelledby`, jerarquía h2 y filtros de Reportes. Nuevas pruebas `openapi.test.ts` (5) y `contrastTextColor` (1): **32 tests Vitest + 5 E2E** en verde local; `verify` ✅. CI `50200243079` ✅ (quality con 32 tests + 5 E2E + job `rls`) y CodeQL `50200243076` ✅ (0 alertas abiertas).
- **Iteración 3 (Upstash en producción, commit `32f58dd`):** base Redis `upstash-kv-coffee-bell` (plan Free, región iad1) creada y conectada al proyecto Vercel `barberia` (Production y Preview) mediante la integración de Upstash Marketplace; `vercel env ls production` muestra `KV_REST_API_URL`, `KV_REST_API_TOKEN`, `KV_REST_API_READ_ONLY_TOKEN`, `KV_URL` y `REDIS_URL`. `rate-limit.ts` acepta `KV_REST_API_*` como alias de `UPSTASH_REDIS_REST_*` (prueba unitaria añadida, **33 tests**). Nota: los valores se marcan como Sensitive en Vercel y no se exponen en `env pull`; el deploy `32f58dd` quedó activo con `check:prod` OK y health reportando `32f58dd`. CI `50201236169` ✅ (quality + rls) y CodeQL `50201236029` ✅ (0 alertas).
- **Iteración 4 (axe 13 vistas, contrato runtime y modales):** recorrido E2E con axe en las 13 vistas del panel y modal de venta → 0 violaciones; se añadieron nombres accesibles a fecha/agenda (botones día anterior/siguiente, selector de fecha, slots vacíos), encabezados «Acciones» en Clientes/Gastos y `aria-label` al filtro de Análisis. `openapi.test.ts` incorpora validación runtime de respuestas reales de las 5 API routes contra los esquemas YAML (6 pruebas de contrato; 34 tests Vitest + 6 E2E). Se extrajeron 10 modales a `web/src/components/modals/` (Barbero, Gasto, Org, Cliente, Servicio, Producto, Venta, Pago, CierreCaja, CreateUser); `app-shell.tsx` pasa de ~73 KB/1.692 líneas a **40,9 KB/947 líneas** (quedan 3 modales de cita/atención directa/detalle).
- **CI/CodeQL iteración 4 (`e94fb2d`):** CI `50203509136` ✅ (quality con 34 tests + 6 E2E, build, budget y job `rls` PostgreSQL 17) y CodeQL `50203509104` ✅ (0 alertas abiertas); deploy `e94fb2d` en producción y `check:prod` OK (health reporta `e94fb2d`).
- **Scorecard:** **51/60 = 85,0 % (Avanzado)**; brechas restantes: nonces CSP, 3 modales restantes, axe de modales no abiertos/revisión con usuarios, respuestas exitosas de info/slots/reservar con Supabase simulado, drill remoto en proyecto Supabase de pruebas y SLA formal.

## 10. Próxima reauditoría
Revisión trimestral (próxima: 2027-03-17) o al cerrar el backlog posterior a `v1.0.0` (nonces CSP, 3 modales restantes, axe de modales y revisión con usuarios, respuestas exitosas de contrato con Supabase simulado, drill remoto). Objetivo: mantener ≥ 85 % y cerrar D2/D7/D9/D12.
