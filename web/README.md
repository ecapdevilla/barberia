# Barbería El Corte — Web

Aplicación de gestión de barberías construida con **Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS 3**, con backend en **Supabase** (PostgreSQL + RLS + Auth).

- **App en producción:** https://barberia-three-sigma.vercel.app
- **Portal público de reservas:** `https://barberia-three-sigma.vercel.app/reservar/<slug>` (por ejemplo `/reservar/default`)

## Requisitos

- Node.js 22 (`node -v`; ver `.nvmrc`)
- Git
- Acceso al proyecto Supabase que contiene el esquema `barberia`

## Configuración local

```bash
npm install
cp .env.local.example .env.local   # en Windows: copy .env.local.example .env.local
npm run dev
```

Abrir http://localhost:3000.

Variables de `.env.local`:

| Variable | Uso |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto Supabase (pública) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Publishable/anon key (pública, protegida por RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Solo servidor**. Portal de reservas y creación de usuarios |
| `NEXT_PUBLIC_APP_URL` | URL de la app (ej. `http://localhost:3000` o la de producción) |
| `NEXT_PUBLIC_APP_NAME` | Nombre visible de la app |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` (o `KV_REST_API_URL` / `KV_REST_API_TOKEN` inyectadas por la integración Upstash de Vercel) | Rate limit compartido para `/api/reservar`; en producción está configurado con Upstash (`upstash-kv-coffee-bell`); si faltan o falla el almacén usa memoria local por instancia |
| `SUPABASE_TIMEOUT_MS` | Opcional. Timeout de llamadas a Supabase (por defecto 8000 ms) |
| `SUPABASE_RETRIES` | Opcional. Reintentos de GET/HEAD (por defecto 1; las mutaciones nunca se reintentan) |

> `.env*` está en `.gitignore`: nunca subas llaves al repositorio.

## Scripts

```bash
npm run dev           # servidor de desarrollo
npm run build         # build de producción
npm run start         # servir build de producción
npm run lint          # ESLint (flat config)
npm run typecheck     # tsc --noEmit
npm run test          # Vitest (51: unitarias/componente/API + contrato OpenAPI con validación runtime + proxy CSP + validadores de check-production + regresiones)
npm run test:e2e      # Playwright + axe (9: 5 públicas + panel autenticado/venta + axe de 13 vistas y 13 modales + teclado/foco; local sin Chromium: PW_CHANNEL=chrome npm run test:e2e)
npm run test:e2e:prod # Playwright + axe contra producción con backend simulado (sin escrituras reales)
npm run check:secrets # escaneo de secretos en el repo
npm run check:budget  # presupuesto de JS cliente tras el build
npm run check:prod    # disponibilidad, health no-store, CSP estricta, 0 estilos inline y cabeceras/HSTS de producción
npm run audit:prod    # npm audit --omit=dev --audit-level=high
npm run backup        # respaldo lógico JSON del esquema barberia (requiere .env.local)
npm run restore -- <backup.json> --database-url "postgresql://..." [--apply]  # dry-run por defecto; bloquea producción compartida
npm run verify        # lint + tipos + secretos + tests + build + presupuesto
```

## Estructura

```text
web/
├── src/
│   ├── app/                 # layout, página principal, /privacidad, /reservar/[slug], /api/*
│   ├── components/          # app-shell.tsx (contenedor ~29 KB), auth-screens.tsx, views/*View.tsx (13), modals/*Modal.tsx (13)
│   ├── lib/                 # data.ts, types, utils, rate-limit, fetch-timeout, logger, supabase/client
│   └── proxy.ts             # middleware de subdominios -> cookie org_slug
├── scripts/                 # check-secrets, check-budget, check-production, backup-supabase
├── tests/                   # unit/*.test.ts(x) y e2e/{public,panel}.spec.ts
├── supabase/migrations/     # 0001..0013 (esquema, RLS, RPCs, hardening, fix 0013)
├── supabase/tests/          # stubs Auth local + prueba SQL de aislamiento RLS
├── docs/                    # arquitectura y modelo de datos
├── eslint.config.mjs
├── next.config.mjs
└── playwright.config.ts
```

## Funcionalidades

- Dashboard, Agenda (citas por barbero), Clientes, Servicios, Productos (inventario/stock), Ventas POS, Caja/cierres, Gastos, Barberos, Liquidación, Reportes y Análisis con exportación CSV.
- Portal público de reservas por organización: `/reservar/[slug]`.
- Autenticación con Supabase Auth y perfiles por rol (`admin` / `barbero`).
- Multi-tenant: `organizaciones`, `membresias`, cambio de organización activa e invitaciones controladas por el rol `master`.
- Configuración: datos de la barbería, enlace de reservas, respaldo JSON, CSV y creación de usuarios (solo `master`).

## Seguridad y base de datos

- Todas las tablas viven en el esquema `barberia` y tienen **RLS activo**; las políticas filtran por `organizacion_id` y rol.
- El esquema debe estar expuesto en Supabase (PostgREST `db_schemas`: `..., barberia`).
- La creación de usuarios y las operaciones del portal público usan `SUPABASE_SERVICE_ROLE_KEY` **solo en el servidor** (API routes). Nunca debe llevar el prefijo `NEXT_PUBLIC_`.
- Las funciones `SECURITY DEFINER` tienen `search_path` fijo y permisos mínimos.
- Solo el perfil con `master = true` puede crear/editar/eliminar perfiles, generar invitaciones y usar `/api/admin/create-user` (reforzado en RLS + trigger + API).
- Rate limit de reservas públicas: 10 por hora e IP con almacén compartido Upstash Redis REST si está configurado, y fallback a memoria local por instancia si falta o falla el almacén.
- API routes con timeout de 8 s y reintento acotado solo en GET/HEAD; las mutaciones (POST/PATCH/DELETE) nunca se reintentan. Errores relevantes se registran como logs JSON estructurados sin datos personales (`src/lib/logger.ts`).
- `/api/health` para monitoreo de disponibilidad; `.github/workflows/monitor.yml` verifica producción cada 30 minutos.

### Migraciones

Los archivos están en `supabase/migrations/` y se aplican en orden (`0001` → `0013`) desde el SQL Editor de Supabase o con `psql` usando la cadena de conexión del proyecto. La migración `0012_profiles_master_hardening.sql` endurece perfiles/invitaciones; `0013_fix_rls_helpers_and_tenant_uniques.sql` re-otorga EXECUTE de helpers RLS a `authenticated/service_role` y corrige la unicidad por organización de `clientes.telefono` y `cierres_caja.fecha` (aplicada en producción el 2026-12-17). En PostgreSQL local limpio, aplicar las migraciones con `PGOPTIONS="-c check_function_bodies=off"` (ver `docs/BACKUPS_Y_RECUPERACION.md`).

## Despliegue en Vercel

- Proyecto Vercel: `barberia` (root directory `web`, framework Next.js).
- Variables en Production/Preview: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_APP_NAME`.
- Deploy manual desde la raíz del repo: `vercel deploy --prod`.

## Notas para mantenimiento

- `docs/migracion-supabase.md` y `docs/supabase-barberia.md` son guías históricas de la migración a Supabase; el estado actual está documentado en `docs/arquitectura.md` y `docs/modelo-datos.md`.
- La UI principal se dividió en `src/components/views/` (13 vistas) y `src/components/modals/` (13 modales); Reportes, Análisis, Configuración, Gastos, Liquidación y todos los modales se cargan con `next/dynamic`. `app-shell.tsx` (~29 KB) conserva estado, sesión, sidebar, topbar y acciones.
- Backups/RPO-RTO: `docs/BACKUPS_Y_RECUPERACION.md`; rendimiento: `docs/RENDIMIENTO.md`; privacidad: `docs/PRIVACIDAD.md`; decisiones: `docs/ADRS.md`; operación: `docs/OPERACION.md`; release/versionado: `docs/RELEASE.md`.
- Release vigente: `v1.0.0` (ver `CHANGELOG.md` y GitHub Releases).
