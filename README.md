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
- Tutorial completo en video (YouTube, no listado): https://youtu.be/AZzxJQzMz8A — disponible en el menú lateral («Tutorial en video») y en Configuración.
- Instalable en el celular como PWA (Android Chrome: «Instalar aplicación»; iPhone Safari: Compartir → Agregar a pantalla de inicio), sin cambiar la versión web ni cerrar sesiones.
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
    ├── supabase/migrations/     # 0001..0013 (esquema, RLS, hardening y fix 0013)
    ├── supabase/tests/          # stubs Auth local + prueba SQL de aislamiento RLS
    ├── scripts/                 # backup/restore, check de secretos, presupuesto y producción
    ├── tests/                   # Vitest (unit) + Playwright/axe (e2e)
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

- **Release vigente:** `v1.0.0` — ver `CHANGELOG.md` y `docs/RELEASE.md` (notas, checklist, versionado, rollback y mantenimiento).
- Plan de fases, auditoría Playbook v2, operación, backups, privacidad, rendimiento, release y handoffs: `docs/PLAN_FASES.md`, `docs/AUDITORIA_PLAYBOOK.md`, `docs/OPERACION.md`, `docs/BACKUPS_Y_RECUPERACION.md`, `docs/PRIVACIDAD.md`, `docs/RENDIMIENTO.md`, `docs/RELEASE.md`, `docs/ADRS.md`, `docs/handoffs/`.
- Requisitos y contratos: `docs/REQUISITOS.md` (matriz RF/RNF con evidencia) y `docs/openapi.yaml` (OpenAPI 3.1 de las API routes).
- Seguridad: `SECURITY.md` (divulgación responsable y alcance) y `docs/SEGURIDAD.md` (modelo de amenazas, OWASP Top 10, CSP y checklist de pentest).
- E2E contra producción: `cd web && npm run test:e2e:prod` ejecuta Playwright + axe contra https://barberia-three-sigma.vercel.app con backend simulado (sin escrituras reales).
- Pruebas: 51 unitarias/componente/contrato (Vitest, incluidos los validadores de `check-production`, `cerrarCaja` y regresiones de mostrador) + 9 E2E (Playwright + axe): públicas (incluye enforcement CSP y cabeceras) y panel autenticado con Supabase simulado, venta POS, recorrido axe de las 13 vistas y los 13 modales y teclado/foco (`web/tests/e2e/panel.spec.ts`).
- Resiliencia: error boundaries accesibles en `web/src/app/error.tsx` y `global-error.tsx` (solo registran el digest del error).
- UI modular: 13 vistas en `web/src/components/views/` y 13 modales en `web/src/components/modals/`; `app-shell.tsx` ~29 KB.
- CSP estricta: `web/src/proxy.ts` emite `script-src 'self' 'nonce-…' 'strict-dynamic'` y `style-src 'self'`, sin `'unsafe-inline'` ni `style-src-attr`; los estilos dinámicos usan CSSOM/refs y los estáticos `web/src/app/migrated.css`. `next.config.mjs` añade `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin` y `X-Permitted-Cross-Domain-Policies: none`; `npm run check:prod` y el monitor verifican CSP estricta, 0 estilos inline, HSTS y todas las cabeceras. `/` y `/privacidad` se renderizan dinámicamente (`await connection()`); los 13 modales usan `next/dynamic`.
- Reglas de trabajo para personas y agentes: `AGENTS.md`.
- Política de privacidad pública del sistema y portal de reservas: `/privacidad`.
- Cabecera `Content-Security-Policy` con nonce por petición emitida en `web/src/proxy.ts`; `web/next.config.mjs` mantiene HSTS/X-Frame-Options/nosniff/Referrer-Policy/Permissions-Policy.
- Verificación mínima antes de publicar (en `web/`): `npm run verify` (lint, tipos, secretos, tests unitarios, build y presupuesto de bundle) y `npm run test:e2e` (Playwright + axe). En local sin Chromium: `PW_CHANNEL=chrome npm run test:e2e`. Verificación de producción: `npm run check:prod`.
- CI: `.github/workflows/ci.yml` ejecuta lint, tipos, secretos, auditoría de dependencias, SBOM, pruebas, build, presupuesto de bundle y E2E (incluye job `rls` con PostgreSQL 17); CodeQL (`.github/workflows/codeql.yml`) hace SAST; el monitor (`.github/workflows/monitor.yml`) verifica disponibilidad y cabeceras de producción cada 30 minutos; Dependabot (`.github/dependabot.yml`) propone actualizaciones semanales de npm y GitHub Actions.
- Rate limit compartido: Upstash Redis (`upstash-kv-coffee-bell`, plan Free) conectado a Vercel Production/Preview (`KV_REST_API_URL`/`KV_REST_API_TOKEN`), con fallback a memoria si falla.
- Respaldos: `cd web && npm run backup` exporta las 14 tablas del esquema `barberia` con checksum verificado (salida en `backups/`, ignorada por Git); `npm run restore` restaura en PostgreSQL (dry-run por defecto, bloquea el proyecto de producción compartida). Drill de restore/RLS local documentado en `docs/BACKUPS_Y_RECUPERACION.md`.
- Migraciones: `web/supabase/migrations/0001`–`0013`; `0013_fix_rls_helpers_and_tenant_uniques.sql` está probada en local/CI y **aplicada en Supabase producción el 2026-12-17** (SQL Editor con backup lógico previo; constraints compuestos y EXECUTE de helpers verificados).
