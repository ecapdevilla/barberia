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

> `.env*` está en `.gitignore`: nunca subas llaves al repositorio.

## Scripts

```bash
npm run dev      # servidor de desarrollo
npm run build    # build de producción
npm run start    # servir build de producción
npm run lint     # ESLint (flat config)
npx tsc --noEmit # verificación de tipos
```

## Estructura

```text
web/
├── src/
│   ├── app/                 # layout, página principal, /reservar/[slug], API routes
│   ├── components/          # app-shell.tsx (UI principal), auth-screens.tsx
│   ├── lib/                 # data.ts (acceso Supabase), types, utils, seed
│   └── proxy.ts             # middleware de subdominios -> cookie org_slug
├── supabase/migrations/     # 0001..0012 (esquema, RLS, RPCs, hardening)
├── docs/                    # arquitectura y modelo de datos
├── eslint.config.mjs
└── next.config.mjs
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
- Rate limit básico en memoria para reservas públicas; para escalar se recomienda un almacén compartido (Redis/Upstash).

### Migraciones

Los archivos están en `supabase/migrations/` y se aplican en orden (`0001` → `0012`) desde el SQL Editor de Supabase o con `psql` usando la cadena de conexión del proyecto. La migración `0012_profiles_master_hardening.sql` incluye el endurecimiento de perfiles/invitaciones.

## Despliegue en Vercel

- Proyecto Vercel: `barberia` (root directory `web`, framework Next.js).
- Variables en Production/Preview: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_APP_NAME`.
- Deploy manual desde la raíz del repo: `vercel deploy --prod`.

## Notas para mantenimiento

- `docs/migracion-supabase.md` y `docs/supabase-barberia.md` son guías históricas de la migración a Supabase; el estado actual está documentado en `docs/arquitectura.md` y `docs/modelo-datos.md`.
- La UI principal está concentrada en `src/components/app-shell.tsx`; una mejora futura recomendable es dividirla por vistas/módulos y añadir pruebas automatizadas (unitarias/E2E).
