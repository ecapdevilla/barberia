# Auditoría Playbook v2 — Barbería El Corte

- **Proyecto:** `ecapdevilla/barberia` · https://barberia-three-sigma.vercel.app
- **Fecha:** 2026-12-17 · **Nivel:** **Nivel 2 — Profesional / comercial** (app con autenticación, datos personales de clientes, multi-tenant y operación real).
- **Alcance:** repositorio `barberia/` (raíz + `web/`), producción (`/`, `/privacidad`, `/reservar/default`, `/api/health`), Supabase (migraciones y modelo documentado).

## 1. Resultado global

| Momento | Puntaje | Ajustado | Estado playbook |
|---|---|---|---|
| Línea base (auditoría inicial 2026-12-17) | 19 / 60 | **31,7 %** | Básico con deuda riesgosa (31–60 %) |
| Tras Fases 0–1 | 21 / 60 | **35,0 %** | Básico con deuda riesgosa |
| Tras Fases 0–2 | 27 / 60 | **45,0 %** | Básico con deuda riesgosa |
| **Tras Fases 0–3** | **40 / 60** | **66,7 %** | **Sólido (61–80 %)** |

Máximo aplicable 60 (15 dimensiones × 4).
- Cambios F2: D3 2→3, D4 0→3, D5 2→3, D14 2→3 (pruebas unitarias/E2E, axe en CI, workflow verde y documentación verificable).
- Cambios F3: D2 2→3 (vistas por módulo + ADR), D6 1→3 (rate limit compartido/fallback + timeout/reintento seguro + logs), D7 0→3 (health + monitor + logs + runbook), D8 2→3 (backups/RPO-RTO + respaldo probado), D9 1→2 (contratos de API documentados), D12 2→3 (presupuesto en CI + split + CLS corregido), D13 0→3 (procedimientos de restore + respaldo con checksum; drill real pendiente), D15 1→2 (política de mantenimiento y monitoreo).

## 2. Scorecard (15 dimensiones)

| # | Dimensión | Base | F0–F2 | F0–F3 | Evidencia y brecha principal |
|---|---|---:|---:|---:|---|
| D1 | Requisitos y trazabilidad | 1 | 1 | 1 | README + docs describen funciones; sin requisitos numerados ni matriz de trazabilidad (brecha: matriz formal) |
| D2 | Diseño y arquitectura | 2 | 2 | 3 | Capas claras, multi-tenant/RLS, ADR-001..005 (`docs/ADRS.md`), `app-shell` dividido en 13 vistas con 5 módulos dinámicos; brecha: modales aún en el contenedor |
| D3 | Código y control de versiones | 2 | 3 | 3 | Commits descriptivos, TypeScript + ESLint, repo limpio, AGENTS/LICENSE, CI con gates; revisión obligatoria no aplica a proyecto unipersonal |
| D4 | Pruebas y verificación | 0 | 3 | 3 | 26 pruebas Vitest (utilidades, LoginScreen, API reservar/admin, rate limit/fetch, logger/health) + 4 E2E Playwright con axe; run `50188331413` verde; brecha: RLS de integración y E2E autenticado |
| D5 | CI/CD, releases y entornos | 2 | 3 | 3 | Vercel + GitHub Actions (npm ci, lint, tipos, secretos, audit, SBOM, tests, build, budget, E2E), CodeQL y monitor; falta release etiquetado y rollback ensayado (F4) |
| D6 | Errores y resiliencia | 1 | 1 | 3 | Rate limit Upstash con fallback a memoria (probado), timeout 8 s, reintento solo GET/HEAD, mutaciones sin reintento, logs estructurados sanitizados; brecha: Upstash sin configurar en Vercel |
| D7 | Observabilidad y operación | 0 | 0 | 3 | `/api/health`, monitor programado cada 30 min con alerta por fallo de workflow, logs JSON en Vercel, runbook `docs/OPERACION.md`; brecha: sin APM/RUM de terceros (decisión de privacidad) |
| D8 | Datos, migraciones y calidad | 2 | 2 | 3 | 12 migraciones incrementales con RLS/hardening; `docs/BACKUPS_Y_RECUPERACION.md` con RPO/RTO y backup lógico probado (14 tablas, 144 filas, checksum); brecha: drill de restore real |
| D9 | Integraciones y contratos | 1 | 1 | 2 | Rutas API, health y variables documentadas en `web/docs/arquitectura.md` y READMEs; sin OpenAPI ni pruebas de contrato formales |
| D10 | Seguridad, privacidad y cumplimiento | 2 | 3 | 3 | CSP, HSTS Vercel, service key solo servidor, JWT + perfil master, RLS, 0 secretos; CI con audit/SBOM/CodeQL (1 aviso corregido); `/privacidad` + `docs/PRIVACIDAD.md`; brecha: CSP con `'unsafe-inline'` (nonces pendientes) |
| D11 | UX y accesibilidad | 1 | 2 | 2 | 0 violaciones axe en local y producción (login 37 pases, privacidad 32, reservas 37), h1/main, contraste corregido, skeleton de carga; brecha: revisión con usuarios y E2E del panel autenticado |
| D12 | Rendimiento, escalabilidad y FinOps | 2 | 2 | 3 | Presupuesto de bundle en CI (`/` 791 KB raw/220 gzip, límite 850/240), split de `app-shell` (-21,6 KB en primer render), LCP 0,83–2,31 s, CLS ≤0,0053, TTFB ≤608 ms; brecha: LCP desktop 2,31 s sobre objetivo de laboratorio y sin pruebas de carga |
| D13 | Backups y recuperación (DR) | 0 | 0 | 3 | `docs/BACKUPS_Y_RECUPERACION.md` (RPO/RTO, restore Dashboard/PITR, pg_dump, JSON), script `npm run backup` probado con checksum verificado; brecha: restauración real en proyecto de pruebas (F4) |
| D14 | Documentación, contexto y agentes IA | 2 | 3 | 3 | README raíz + `web/README.md` + `docs/` (plan, auditoría, operación, backups, privacidad, rendimiento, ADR, handoff, changelog), AGENTS.md, scripts y CI documentados; brecha: banco formal de evaluación de agentes |
| D15 | Mantenimiento, soporte y ciclo de vida | 1 | 1 | 2 | Política de mantenimiento, monitor, changelog, contacto visible; falta release `v1.0.0` y cadencia de actualizaciones formalizada (F4) |

## 3. Hallazgos priorizados

| # | Hallazgo | Severidad | Estado |
|---|---|---|---|
| 1 | Sin pruebas automatizadas ni CI para app con auth/RLS/ventas | Alta | **Corregido en F2**: 17 pruebas unitarias + 4 E2E con axe; CI verde (`50185275767`) |
| 2 | Login sin `main`/`h1` y contraste insuficiente en textos secundarios | Alta (accesibilidad) | **Corregido** en F1: axe 0 violaciones en login, privacidad y reservas |
| 3 | Sin política de privacidad para datos de clientes/reservas | Alta (privacidad) | **Corregido** en F1: `/privacidad` + enlaces; revisión en `docs/PRIVACIDAD.md` (F3) |
| 4 | Sin CSP | Media | **Corregido** en F1 en `web/next.config.mjs` (verificada en producción); nonces evaluados a futuro |
| 5 | Rate limit de reservas solo en memoria por instancia | Media | **Corregido en F3**: Upstash Redis REST + fallback probado; pendiente configurar variables en Vercel |
| 6 | Sin backups/restore documentados ni RPO/RTO de Supabase | Alta | **Mitigado en F3**: documentación RPO/RTO + respaldo lógico probado con checksum; drill de restore real pendiente (F4) |
| 7 | Sin monitoreo/alertas/health checks | Media | **Corregido en F3**: `/api/health`, workflow `monitor.yml` (run `50188489116` verde), logs estructurados y runbook |
| 8 | `app-shell.tsx` monolítico (~137 KB) y sin presupuesto de rendimiento | Media | **Corregido en F3**: 13 vistas por módulo, 5 con carga diferida, presupuesto en CI; `app-shell` ~73 KB |
| 9 | Botones “Cerrar sesión” dentro de formularios sin `type` | Baja (bug funcional) | **Corregido** en F1 (`type="button"`) |
| 10 | CLS alto en `/reservar/[slug]` (0,3131 mobile) por pantalla de carga centrada | Media (UX) | **Corregido en F3** (`dd5f355`): skeleton alineado, CLS 0,0053 mobile / 0,0012 desktop |
| 11 | Sin auditoría de dependencias, SAST ni SBOM en CI | Media (seguridad) | **Corregido en F3**: `npm audit` (0 vulnerabilidades), SBOM CycloneDX artefacto, CodeQL verde; aviso `js/file-system-race` corregido en `check-secrets.mjs` |
| 12 | Sin drill de restauración real ni E2E autenticado/RLS | Media | **Pendiente F4**: requiere proyecto Supabase de pruebas o aprobación; no se ejecuta contra producción compartida |

## 4. Evidencia de línea base
- `npm run lint` OK · `npx tsc --noEmit` OK · `npm run build` OK (Next.js 16.5.2, rutas `/`, `/reservar/[slug]`, `/api/*`).
- Producción: HTTP 200 en `/` y `/reservar/default`; cabeceras HSTS, X-Frame-Options SAMEORIGIN, nosniff, Referrer-Policy, Permissions-Policy; sin CSP antes de F1.
- `axe-core 4.10/4.14` login: 3 violaciones serias (`color-contrast` en `.auth-sub`), 3 moderadas (`landmark-one-main`, `page-has-heading-one`, `region` con 5 nodos).
- Historial Git limpio de secretos (solo `web/.env.local.example`); `.env*.local` y `.vercel` ignorados; sin tags ni workflows.

## 5. Evidencia tras Fases 0–1 (producción verificada)
- **Accesibilidad en vivo (Vercel, `axe-core 4.14.1`):** `/` login **0 violaciones** (37 pases, 1 incompleto por gradiente), `/privacidad` **0 violaciones** (32 pases), `/reservar/default` **0 violaciones** (37 pases, antes 2 críticas de etiquetas + 2 moderadas de estructura); `h1` y `main` presentes, enlace a `/privacidad` visible en login y reservas, consola sin errores.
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
- **Respaldo lógico:** `npm run backup` → 14 tablas, 144 filas, 42 KB, checksum SHA-256 verificado tras releer el archivo; archivo temporal eliminado. Procedimiento y RPO/RTO en `docs/BACKUPS_Y_RECUPERACION.md`; drill de restore real pendiente en F4.
- **Monitoreo:** `GET /api/health` → `{"status":"ok","service":"barberia","commit":"dd5f355",...}` con `no-store`; `npm run check:prod` OK en health, login, privacidad y reservas (HTTP 200, texto esperado, CSP, `frame-ancestors`, nosniff); monitor programado cada 30 min con reintentos.
- **Rendimiento (producción, Playwright/Chromium):** TTFB 392–608 ms; LCP 832–2312 ms; CLS 0 en `/` y `/privacidad`, 0,0012 desktop / 0,0053 mobile en `/reservar/default` (antes 0,0726 / 0,3131; corregido con skeleton en `dd5f355`). Presupuesto de bundle: `/` 791 KB raw / 220 KB gzip (límite 850/240), `/reservar/[slug]` 458/137 (límite 500/150), `/privacidad` 456/137, `/_not-found` 448/134.
- **División de `app-shell`:** 13 vistas en `web/src/components/views/`; 5 con `next/dynamic`; `app-shell.tsx` 134 KB → ~73 KB; primer render de `/` 831.935 → 810.287 bytes raw (-21,6 KB).
- **Seguridad/privacidad:** `docs/PRIVACIDAD.md` con inventario de datos y proveedores; `logger.ts` con denylist de PII/secretos y prueba unitaria; `rate-limit.ts`/`fetch-timeout.ts` con 7 pruebas unitarias nuevas; aviso CodeQL `js/file-system-race` corregido en `check-secrets.mjs` (lectura antes de validar tamaño) en el commit de cierre.
- **Accesibilidad en vivo tras `dd5f355`:** axe 0 violaciones en login (37 pases), privacidad (32) y reservas (37); consola sin errores.

## 8. Próxima reauditoría
Al cerrar F4 (release `v1.0.0`, drill de restore, rollback ensayado y E2E autenticado/RLS) y luego trimestralmente. Objetivo: superar 75 % manteniendo D6/D7/D8/D12/D13 y cerrando D1/D9/D11/D15.
