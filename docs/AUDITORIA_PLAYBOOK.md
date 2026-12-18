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
| **Tras aplicar `0013` en producción (2026-12-17)** | **44 / 60** | **73,3 %** | **Sólido** |

Máximo aplicable 60 (15 dimensiones × 4).
- Cambios F2: D3 2→3, D4 0→3, D5 2→3, D14 2→3.
- Cambios F3: D2 2→3, D6 1→3, D7 0→3, D8 2→3, D9 1→2, D12 2→3, D13 0→3, D15 1→2.
- Cambios F4: D5 3→4 (release `v1.0.0` etiquetado + rollback ensayado), D13 3→4 (drill de restore real + script + RLS en CI), D15 2→3 (changelog depurado, checklist de release y política de mantenimiento).
- Cambio post-release: D8 3→4 (migración `0013` aplicada y verificada en Supabase producción, con backup previo y RLS/migraciones automatizadas en CI).

## 2. Scorecard (15 dimensiones)

| # | Dimensión | Base | F0–F2 | F0–F3 | **F0–F4** | Evidencia y brecha principal |
|---|---|---:|---:|---:|---:|---|
| D1 | Requisitos y trazabilidad | 1 | 1 | 1 | **1** | README + docs describen funciones; sin requisitos numerados ni matriz de trazabilidad (backlog) |
| D2 | Diseño y arquitectura | 2 | 2 | 3 | **3** | Capas claras, multi-tenant/RLS, ADR-001..005, `app-shell` dividido en 13 vistas con 5 módulos dinámicos; brecha: modales aún en el contenedor |
| D3 | Código y control de versiones | 2 | 3 | 3 | **3** | Commits descriptivos, TypeScript + ESLint, repo limpio, AGENTS/LICENSE, CI con gates, tag `v1.0.0`; revisión obligatoria no aplica a proyecto unipersonal |
| D4 | Pruebas y verificación | 0 | 3 | 3 | **3** | 26 Vitest + 4 E2E Playwright/axe + prueba SQL de aislamiento RLS/migraciones en CI (job `rls`, PostgreSQL 17); brecha: E2E autenticado del panel/venta |
| D5 | CI/CD, releases y entornos | 2 | 3 | 3 | **4** | Vercel + GitHub Actions (lint, tipos, secretos, audit, SBOM, tests, build, budget, E2E, RLS), CodeQL, monitor, release `v1.0.0`, changelog y rollback ensayado en producción |
| D6 | Errores y resiliencia | 1 | 1 | 3 | **3** | Rate limit Upstash con fallback probado, timeout 8 s, reintento seguro GET/HEAD, mutaciones sin reintento, logs JSON sanitizados; brecha: Upstash sin configurar en Vercel |
| D7 | Observabilidad y operación | 0 | 0 | 3 | **3** | `/api/health`, monitor cada 30 min con alerta por fallo, logs JSON en Vercel, runbook `docs/OPERACION.md`; brecha: sin APM/RUM de terceros (decisión de privacidad) |
| D8 | Datos, migraciones y calidad | 2 | 2 | 3 | **4** | 13 migraciones incrementales con RLS/hardening (0013 corrige EXECUTE de helpers y unicidad por org, **aplicada y verificada en producción el 2026-12-17** con backup previo); migraciones y aislamiento RLS automatizados en CI (PostgreSQL 17) y drill de restore/RLS local; brecha menor: D1/D9 sin formalizar |
| D9 | Integraciones y contratos | 1 | 1 | 2 | **2** | Rutas API, health y variables documentadas en `web/docs/arquitectura.md` y READMEs; sin OpenAPI ni pruebas de contrato formales |
| D10 | Seguridad, privacidad y cumplimiento | 2 | 3 | 3 | **3** | CSP, HSTS Vercel, service key solo servidor, JWT + master, RLS verificada en SQL, 0 secretos; CI con audit/SBOM/CodeQL (0 alertas); `/privacidad` + `docs/PRIVACIDAD.md`; brecha: CSP con `'unsafe-inline'` (nonces pendientes) |
| D11 | UX y accesibilidad | 1 | 2 | 2 | **2** | 0 violaciones axe en local y producción (login 37 pases, privacidad 32, reservas 37), h1/main, contraste corregido, skeleton de carga; brecha: revisión con usuarios y E2E del panel autenticado |
| D12 | Rendimiento, escalabilidad y FinOps | 2 | 2 | 3 | **3** | Presupuesto de bundle en CI (`/` 791 KB raw/220 gzip, límite 850/240), split de `app-shell` (-21,6 KB en primer render), LCP 0,83–2,31 s, CLS ≤0,0053, TTFB ≤608 ms; brecha: LCP desktop 2,31 s sobre objetivo de laboratorio y sin pruebas de carga |
| D13 | Backups y recuperación (DR) | 0 | 0 | 3 | **4** | `docs/BACKUPS_Y_RECUPERACION.md` con RPO/RTO; `npm run backup` y `npm run restore` (dry-run por defecto, guard de producción); drill de restore real local: 14/14 tablas y 144 filas idénticas + RLS aislado; brecha: repetir en proyecto Supabase remoto de pruebas (recomendado) |
| D14 | Documentación, contexto y agentes IA | 2 | 3 | 3 | **3** | README raíz + `web/README.md` + `docs/` (plan, auditoría, operación, backups, privacidad, rendimiento, release, ADR, handoffs, changelog), AGENTS.md, scripts y CI documentados; brecha: banco formal de evaluación de agentes |
| D15 | Mantenimiento, soporte y ciclo de vida | 1 | 1 | 2 | **3** | Release `v1.0.0` etiquetado, changelog depurado, política de versionado/mantenimiento y cadencia de revisión en `docs/RELEASE.md`, monitor y contacto visible; brecha: sin SLA formal ni automatización de dependencias (Dependabot/renovate) |

## 3. Hallazgos priorizados

| # | Hallazgo | Severidad | Estado |
|---|---|---|---|
| 1 | Sin pruebas automatizadas ni CI para app con auth/RLS/ventas | Alta | **Corregido en F2/F4**: 26 Vitest + 4 E2E con axe + job `rls` con migraciones y aislamiento RLS; CI verde (`50191683782`) |
| 2 | Login sin `main`/`h1` y contraste insuficiente en textos secundarios | Alta (accesibilidad) | **Corregido** en F1: axe 0 violaciones en login, privacidad y reservas |
| 3 | Sin política de privacidad para datos de clientes/reservas | Alta (privacidad) | **Corregido** en F1: `/privacidad` + enlaces; revisión en `docs/PRIVACIDAD.md` (F3) |
| 4 | Sin CSP | Media | **Corregido** en F1 en `web/next.config.mjs` (verificada en producción); nonces evaluados a futuro |
| 5 | Rate limit de reservas solo en memoria por instancia | Media | **Corregido en F3**: Upstash Redis REST + fallback probado; pendiente configurar variables en Vercel |
| 6 | Sin backups/restore documentados ni RPO/RTO de Supabase | Alta | **Corregido en F4**: documentación RPO/RTO, backup y restore probados en drill local (14 tablas/144 filas, checksum), scripts `backup`/`restore`; falta drill en proyecto Supabase remoto de pruebas (recomendado, no bloqueante) |
| 7 | Sin monitoreo/alertas/health checks | Media | **Corregido en F3**: `/api/health`, workflow `monitor.yml` (run `50188489116` verde), logs estructurados y runbook |
| 8 | `app-shell.tsx` monolítico (~137 KB) y sin presupuesto de rendimiento | Media | **Corregido en F3**: 13 vistas por módulo, 5 con carga diferida, presupuesto en CI; `app-shell` ~73 KB |
| 9 | Botones “Cerrar sesión” dentro de formularios sin `type` | Baja (bug funcional) | **Corregido** en F1 (`type="button"`) |
| 10 | CLS alto en `/reservar/[slug]` (0,3131 mobile) por pantalla de carga centrada | Media (UX) | **Corregido en F3** (`dd5f355`): skeleton alineado, CLS 0,0053 mobile / 0,0012 desktop |
| 11 | Sin auditoría de dependencias, SAST ni SBOM en CI | Media (seguridad) | **Corregido en F3**: `npm audit` (0 vulnerabilidades), SBOM CycloneDX artefacto, CodeQL verde con 0 alertas; aviso `js/file-system-race` corregido |
| 12 | RLS no verificada en base limpia; migración 0005 con orden frágil, 0009 revocaba EXECUTE de helpers y `UNIQUE` globales impedían multi-org | Alta (datos/seguridad) | **Corregido en F4**: job `rls` en CI (migraciones + aislamiento 14 tablas), migración `0013` (EXECUTE + `UNIQUE` compuestos) **aplicada y verificada en Supabase producción el 2026-12-17** (`auth_cur_org=true`, `anon_cur_org=false`, constraints compuestos activos) |
| 13 | Sin release formal, changelog depurado ni rollback ensayado | Media | **Corregido en F4**: `v1.0.0` tag + GitHub Release, `CHANGELOG.md`, `docs/RELEASE.md`, rollback `a057aa5` ↔ `48ff80f` verificado en Vercel |
| 14 | Sin E2E autenticado del panel/venta ni drill remoto en Supabase de pruebas | Media | **Backlog posterior a v1.0.0** (no bloqueante; RLS cubierta por SQL en CI) |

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
- **Migración `0013` aplicada en producción (post-release, 2026-12-17):** backup lógico previo en `backups/barberia-backup-2026-12-18T00-51-42.json` (144 filas, checksum `27e7f18e…a66b9`, ignorado por Git); ejecución en SQL Editor de Supabase (cuenta EstibenCapdevilla, proyecto `uprtvwsmxtrdjnwimiux`, org `drogueria`) → `Success. No rows returned`; verificación: `auth_cur_org=true`, `anon_cur_org=false`, `clientes_org_telefono_key UNIQUE (organizacion_id, telefono)`, `cierres_caja_org_fecha_key UNIQUE (organizacion_id, fecha)`; `npm run check:prod` OK y `/api/reservar/info?slug=default` HTTP 200. Scorecard final **44/60 = 73,3 %**.
- **Pendiente opcional:** configurar Upstash en Vercel para rate limit global; el fallback por instancia sigue activo.

## 9. Próxima reauditoría
Revisión trimestral (próxima: 2027-03-17) o al cerrar el backlog posterior a `v1.0.0` (Upstash, E2E autenticado, drill remoto en proyecto de pruebas, matriz de requisitos, OpenAPI, nonces CSP, extraer modales). Objetivo: superar 80 % manteniendo D5/D8/D13 y cerrando D1/D4/D7/D9/D11/D12/D15.
