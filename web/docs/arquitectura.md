# Arquitectura técnica

## Stack actual

- **Frontend:** Next.js 16.5.2 (App Router) + React 19 + TypeScript + Tailwind CSS 3 + lucide-react.
- **Backend/Auth:** Supabase (PostgreSQL 17 + PostgREST + GoTrue + RLS), esquema `barberia` dentro del proyecto compartido `uprtvwsmxtrdjnwimiux`.
- **Despliegue:** Vercel (root directory `web`), URL de producción https://barberia-three-sigma.vercel.app.
- **Rate limit / resiliencia:** Upstash Redis REST opcional con fallback a memoria; timeout y reintento seguro solo para GET/HEAD.

## Rutas y capas

- `/` → `src/app/page.tsx` renderiza `AppShell`, que resuelve sesión/perfil y muestra login, onboarding o la app de gestión. Las 13 vistas viven en `src/components/views/*View.tsx` (Reportes, Análisis, Configuración, Gastos y Liquidación con `next/dynamic`) y los 13 modales en `src/components/modals/*Modal.tsx`; el contenedor conserva estado, sesión, sidebar, topbar y acciones (~29 KB).
- `/privacidad` → página estática de política de privacidad.
- `/reservar/[slug]` → portal público de reservas de una organización (client component que consume `/api/reservar/*`).
- `/api/health` → health check de disponibilidad (sin datos ni secretos), usado por el monitor programado.
- `supabase/tests/` → `local_auth_stub.sql` y `rls_isolation.sql`; el job `rls` de CI levanta PostgreSQL 17, aplica migraciones `0001`–`0013` y verifica aislamiento entre dos organizaciones.
- `scripts/backup-supabase.mjs` y `scripts/restore-supabase.mjs` → respaldo lógico JSON con checksum y restauración transaccional (dry-run por defecto, guard de producción).
- `/api/reservar/*` → API pública (info, slots, crear reserva). Usa `SUPABASE_SERVICE_ROLE_KEY` solo en servidor, valida fechas/horarios/teléfono, aplica rate limit y timeout/reintento seguro.
- `/api/admin/create-user` → crea usuario en Auth + perfil + membresía; exige JWT válido de un perfil `master`.
- `src/lib/data.ts` → capa de acceso a datos del cliente Supabase (schema `barberia`), CRUD y RPCs.
- `src/lib/rate-limit.ts`, `src/lib/fetch-timeout.ts`, `src/lib/logger.ts` → rate limit compartido/fallback, fetch resiliente y logs JSON sin PII.
- `src/proxy.ts` → detecta subdominios y escribe cookie `org_slug` para resolución de organización.

## Modelo de seguridad

- RLS activo en las 14 tablas de `barberia`; las políticas exigen `organizacion_id = current_org_id()` y rol (`is_admin()` / `is_staff()` / `master`).
- Helpers `SECURITY DEFINER` con `search_path = barberia, pg_temp` y permisos revocados para `anon`/`authenticated` salvo RPCs públicas necesarias.
- Perfiles e invitaciones: escritura solo para `master`; trigger `trg_profiles_guard` impide que un no-master asigne `master=true`.
- El portal público y la creación de usuarios dependen de `SUPABASE_SERVICE_ROLE_KEY`, configurada solo en Vercel/servidor.
- `anon` no tiene permisos de esquema sobre `barberia`; el acceso público pasa por las API routes.

## Operación y calidad
- CI (`.github/workflows/ci.yml`): lint, tipos, secretos, `npm audit --omit=dev`, SBOM CycloneDX, Vitest, build, presupuesto de bundle y Playwright + axe (4 E2E públicas + 1 E2E del panel autenticado con Supabase simulado y venta POS); job `rls` con PostgreSQL 17 y migraciones `0001`–`0013`.
- SAST (`.github/workflows/codeql.yml`): CodeQL JavaScript/TypeScript en push/PR/semanal.
- Monitor (`.github/workflows/monitor.yml`): `scripts/check-production.mjs` cada 30 min contra producción.
- Dependabot (`.github/dependabot.yml`): actualizaciones semanales agrupadas de npm (`/web`) y GitHub Actions.
- Backups/RPO/RTO: `docs/BACKUPS_Y_RECUPERACION.md`; rendimiento: `docs/RENDIMIENTO.md`; privacidad: `docs/PRIVACIDAD.md`; decisiones: `docs/ADRS.md`; requisitos: `docs/REQUISITOS.md`; contrato API: `docs/openapi.yaml`; release: `docs/RELEASE.md`.

## Convenciones

- Fechas `YYYY-MM-DD`, horas `HH:MM` (bloques de 30 min, atención 09:00–20:00).
- Estados de cita: `pendiente`, `confirmada`, `atendida`, `no_show`, `cancelada`.
- Migraciones SQL incrementales en `supabase/migrations/` (última: `0013_fix_rls_helpers_and_tenant_uniques.sql`, aplicada en Supabase producción el 2026-12-17).
