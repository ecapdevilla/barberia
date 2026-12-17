# Auditoría Playbook v2 — Barbería El Corte

- **Proyecto:** `ecapdevilla/barberia` · https://barberia-three-sigma.vercel.app
- **Fecha:** 2026-12-17 · **Nivel:** **Nivel 2 — Profesional / comercial** (app con autenticación, datos personales de clientes, multi-tenant y operación real).
- **Alcance:** repositorio `barberia/` (raíz + `web/`), producción (`/` login y `/reservar/default`), Supabase (migraciones y modelo documentado).

## 1. Resultado global

| Momento | Puntaje | Ajustado | Estado playbook |
|---|---|---|---|
| Línea base (auditoría inicial 2026-12-17) | 19 / 60 | **31,7 %** | Básico con deuda riesgosa (31–60 %) |
| Tras Fases 0–1 | 21 / 60 | **35,0 %** | Básico con deuda riesgosa |
| Tras Fases 0–2 | **27 / 60** | **45,0 %** | Básico con deuda riesgosa (avanzando a Sólido con F3) |

Máximo aplicable 60 (15 dimensiones × 4). Cambios F2: D3 2→3, D4 0→3, D5 2→3, D14 2→3 (pruebas unitarias/E2E, axe en CI, workflow verde y documentación verificable).

## 2. Scorecard (15 dimensiones)

| # | Dimensión | Base | Tras F0–F1 | Evidencia observada | Brecha principal |
|---|---|---:|---:|---|---|
| D1 | Requisitos y trazabilidad | 1 | 1 | README + docs arquitectura/modelo datos describen funciones; sin requisitos numerados ni matriz | Requisitos/criterios y trazabilidad en F2 |
| D2 | Diseño y arquitectura | 2 | 2 | Capas claras (app/components/lib/supabase), multi-tenant y RLS documentados; sin ADR formal | ADR de arquitectura; `app-shell.tsx` ~137 KB monolítico |
| D3 | Código y control de versiones | 2 | 3 | 25+ commits descriptivos, TypeScript + ESLint, repo limpio, sin secretos; AGENTS/LICENSE; CI con gates en cada push/PR | Ramas protegidas/revisión obligatoria (no aplica a proyecto unipersonal) |
| D4 | Pruebas y verificación | 0 | 3 | 17 pruebas Vitest (utilidades, LoginScreen, validaciones API reservar, control de acceso API admin) + 4 E2E Playwright con axe accesibles en CI; run `50185275767` verde | Pruebas de aislamiento RLS con Supabase de pruebas y flujo de venta autenticado (F3) |
| D5 | CI/CD, releases y entornos | 2 | 3 | Deploy automático Vercel + GitHub Actions `ci.yml` (npm ci, lint, tipos, secretos, tests, build, E2E, artefacto) verde; sin tags aún | Release etiquetado y rollback ensayado (F4) |
| D6 | Errores y resiliencia | 1 | 1 | API routes validan entradas y devuelven errores claros; rate limit en memoria por instancia; sin timeouts/retries explícitos a Supabase | Rate limit compartido + timeouts/retries (F3) |
| D7 | Observabilidad y operación | 0 | 0 | Sin monitoreo, alertas, health checks ni analítica de errores | Monitoreo + alertas en F3 |
| D8 | Datos, migraciones y calidad | 2 | 2 | 12 migraciones incrementales con RLS, hardening de perfiles e invitaciones; sin backups/restore documentados ni RPO/RTO | Backups/restore probados y RPO/RTO (F3) |
| D9 | Integraciones y contratos | 1 | 1 | Supabase PostgREST/RPC como contrato implícito; API routes propias validadas; sin OpenAPI/pruebas de contrato | Documentar contratos y pruebas en F2/F3 |
| D10 | Seguridad, privacidad y cumplimiento | 2 | 3 | Cabeceras de seguridad (incl. **CSP** nueva), HSTS Vercel, service key solo servidor, JWT + perfil `master` en API admin, RLS activa, 0 secretos en repo; nueva `/privacidad` y enlaces | SAST/SBOM/escaneo dependencias en CI, revisión de rate limit y nonces CSP (F2/F3) |
| D11 | UX y accesibilidad | 1 | 2 | Línea base axe login: 3 serios de contraste + 3 moderados (sin h1/main/landmarks); tras F1: **0 violaciones** en login (35 pases) y privacidad (29 pases), `h1` y `role="main"`, contraste corregido | Pruebas E2E/axe en CI y revisión con usuarios (F2) |
| D12 | Rendimiento, escalabilidad y FinOps | 2 | 2 | Producción: TTFB ~361 ms, FCP ~552 ms, carga ~814 ms, 72 KB, 59 nodos DOM; sin presupuesto ni pruebas de carga | Presupuesto de rendimiento y bundle de `app-shell` (F3) |
| D13 | Backups y recuperación (DR) | 0 | 0 | Sin procedimiento documentado ni prueba de restore de Supabase; respaldo JSON manual en Configuración | Backup/restore probado y RPO/RTO (F3) |
| D14 | Documentación, contexto y agentes IA | 2 | 3 | README raíz + `web/README.md` + `docs/` técnicos; AGENTS.md, plan de fases, auditoría, operación, changelog, handoff, scripts `verify`/E2E y CI documentados | Banco formal de evaluación de agentes (futuro) |
| D15 | Mantenimiento, soporte y ciclo de vida | 1 | 1 | Responsable y contacto visibles; sin política de dependencias, tags/changelog ni monitoreo | Política de mantenimiento, release y monitoreo (F3/F4) |

## 3. Hallazgos priorizados

| # | Hallazgo | Severidad | Estado |
|---|---|---|---|
| 1 | Sin pruebas automatizadas ni CI para app con auth/RLS/ventas | Alta | **Corregido en F2**: 17 pruebas unitarias + 4 E2E con axe; GitHub Actions verde (run `50185275767`) |
| 2 | Login sin `main`/`h1` y contraste insuficiente en textos secundarios (axe 3 serios + 3 moderados) | Alta (accesibilidad) | **Corregido** en F1: axe 0 violaciones en login y privacidad |
| 3 | Sin política de privacidad para datos de clientes/reservas | Alta (privacidad) | **Corregido** en F1: `/privacidad` y enlaces en login y portal |
| 4 | Sin CSP | Media | **Corregido** en F1 en `web/next.config.mjs` (verificada en servidor local) |
| 5 | Rate limit de reservas solo en memoria por instancia | Media | Pendiente (F3): almacén compartido |
| 6 | Sin backups/restore documentados ni RPO/RTO de Supabase | Alta | Pendiente (F3) |
| 7 | Sin monitoreo/alertas/health checks | Media | Pendiente (F3) |
| 8 | `app-shell.tsx` monolítico (~137 KB) y sin presupuesto de rendimiento | Media | Pendiente (F3) |
| 9 | Botones “Cerrar sesión” dentro de formularios sin `type` | Baja (bug funcional) | **Corregido** en F1 (`type="button"`) |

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

## 7. Próxima reauditoría
Al cerrar F3 (backups/RPO-RTO, rate limit compartido, monitoreo y rendimiento) y luego trimestralmente. Objetivo: superar 61 % (Sólido) cerrando D7, D12 y D13.
