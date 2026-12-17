# Barbería El Corte

Sistema de gestión para barberías (multi-organización): agenda, clientes, ventas, caja, inventario, barberos, reportes y portal público de reservas.

- **Producción:** https://barberia-three-sigma.vercel.app
- **Portal de reservas (ejemplo):** https://barberia-three-sigma.vercel.app/reservar/default
- **Repositorio:** https://github.com/ecapdevilla/barberia

## Stack

- **Web:** Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS 3 (`web/`)
- **Datos y Auth:** Supabase (PostgreSQL + RLS + Auth), esquema aislado `barberia` dentro del proyecto compartido
- **Despliegue:** Vercel

## Funcionalidades

- Login con Supabase Auth y perfiles por rol (`admin` / `barbero`), con protección de datos por organización mediante RLS.
- Agenda por barbero (citas, estados, prevención de cruces de horario).
- Clientes, servicios, productos/inventario con alerta de stock bajo.
- Ventas POS con descuento de stock y cierre de caja.
- Gastos, liquidación de barberos y reportes/análisis con exportación CSV.
- Portal público de reservas por slug: `/reservar/[slug]`.
- Multi-tenant: organizaciones, membresías, invitaciones (solo `master`) y cambio de organización activa.
- Configuración: datos de la barbería, respaldo JSON, exportación CSV y creación de usuarios (solo `master`, requiere `SUPABASE_SERVICE_ROLE_KEY` en servidor).

## Estructura del repositorio

```text
barberia/
├── README.md
└── web/
    ├── src/
    │   ├── app/                 # páginas y API routes (reservas, admin)
    │   ├── components/          # UI principal y pantallas de auth
    │   ├── lib/                 # acceso a datos, tipos, utilidades y cliente Supabase
    │   └── proxy.ts             # subdominios por organización
    ├── supabase/migrations/     # 0001..0012 (esquema, RLS y hardening)
    ├── docs/                    # arquitectura y modelo de datos
    └── .env.local.example       # variables de entorno
```

## Inicio rápido (desarrollo)

Requisitos: Node.js 22+, Git.

```bash
cd web
npm install
# Crear web/.env.local a partir de web/.env.local.example y completar:
# NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY,
# SUPABASE_SERVICE_ROLE_KEY (solo servidor), NEXT_PUBLIC_APP_URL, NEXT_PUBLIC_APP_NAME
npm run dev
```

Abrir http://localhost:3000. Ver `web/README.md` para más detalle (scripts, despliegue, seguridad y base de datos).

## Seguridad

- Las llaves sensibles (`SUPABASE_SERVICE_ROLE_KEY`) solo se usan en API routes del servidor y nunca se exponen al cliente.
- `.env*` está ignorado por Git; no se deben commitear credenciales.
- RLS activo en todas las tablas de `barberia`; escritura de perfiles y generación de invitaciones restringida al rol `master`.

## Calidad, privacidad y documentación

- Plan de fases, auditoría Playbook v2, operación, backups, privacidad, rendimiento y handoffs: `docs/PLAN_FASES.md`, `docs/AUDITORIA_PLAYBOOK.md`, `docs/OPERACION.md`, `docs/BACKUPS_Y_RECUPERACION.md`, `docs/PRIVACIDAD.md`, `docs/RENDIMIENTO.md`, `docs/ADRS.md`, `docs/handoffs/`.
- Reglas de trabajo para personas y agentes: `AGENTS.md`.
- Política de privacidad pública del sistema y portal de reservas: `/privacidad`.
- Cabecera `Content-Security-Policy` configurada en `web/next.config.mjs`.
- Verificación mínima antes de publicar (en `web/`): `npm run verify` (lint, tipos, secretos, tests unitarios, build y presupuesto de bundle) y `npm run test:e2e` (Playwright + axe). En local sin Chromium: `PW_CHANNEL=chrome npm run test:e2e`. Verificación de producción: `npm run check:prod`.
- CI: `.github/workflows/ci.yml` ejecuta lint, tipos, secretos, auditoría de dependencias, SBOM, pruebas, build, presupuesto de bundle y E2E; CodeQL (`.github/workflows/codeql.yml`) hace SAST; el monitor (`.github/workflows/monitor.yml`) verifica disponibilidad y cabeceras de producción cada 30 minutos.
- Respaldos: `cd web && npm run backup` exporta las 14 tablas del esquema `barberia` con checksum verificado (salida en `backups/`, ignorada por Git).
