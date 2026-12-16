# Arquitectura técnica

## Stack actual

- **Frontend:** Next.js 16.5.2 (App Router) + React 19 + TypeScript + Tailwind CSS 3 + lucide-react.
- **Backend/Auth:** Supabase (PostgreSQL 17 + PostgREST + GoTrue + RLS), esquema `barberia` dentro del proyecto compartido `uprtvwsmxtrdjnwimiux`.
- **Despliegue:** Vercel (root directory `web`), URL de producción https://barberia-three-sigma.vercel.app.

## Rutas y capas

- `/` → `src/app/page.tsx` renderiza `AppShell`, que resuelve sesión/perfil y muestra login, onboarding o la app de gestión (vistas por estado interno: dashboard, agenda, clientes, ventas, caja, gastos, barberos, liquidación, servicios, productos, reportes, análisis, configuración).
- `/reservar/[slug]` → portal público de reservas de una organización (client component que consume `/api/reservar/*`).
- `src/app/api/reservar/*` → API pública (info, slots, crear reserva). Usa `SUPABASE_SERVICE_ROLE_KEY` solo en servidor y valida fechas/horarios/teléfono.
- `src/app/api/admin/create-user` → crea usuario en Auth + perfil + membresía; exige JWT válido de un perfil `master`.
- `src/lib/data.ts` → capa de acceso a datos del cliente Supabase (schema `barberia`), CRUD y RPCs.
- `src/proxy.ts` → detecta subdominios y escribe cookie `org_slug` para resolución de organización.

## Modelo de seguridad

- RLS activo en las 14 tablas de `barberia`; las políticas exigen `organizacion_id = current_org_id()` y rol (`is_admin()` / `is_staff()` / `master`).
- Helpers `SECURITY DEFINER` con `search_path = barberia, pg_temp` y permisos revocados para `anon`/`authenticated` salvo RPCs públicas necesarias.
- Perfiles e invitaciones: escritura solo para `master`; trigger `trg_profiles_guard` impide que un no-master asigne `master=true`.
- El portal público y la creación de usuarios dependen de `SUPABASE_SERVICE_ROLE_KEY`, configurada solo en Vercel/servidor.
- `anon` no tiene permisos de esquema sobre `barberia`; el acceso público pasa por las API routes.

## Convenciones

- Fechas `YYYY-MM-DD`, horas `HH:MM` (bloques de 30 min, atención 09:00–20:00).
- Estados de cita: `pendiente`, `confirmada`, `atendida`, `no_show`, `cancelada`.
- Migraciones SQL incrementales en `supabase/migrations/` (última: `0012_profiles_master_hardening.sql`).
