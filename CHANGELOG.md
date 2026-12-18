# Changelog

Todos los cambios relevantes de Barbería El Corte se documentan en este archivo.

## [Sin publicar] — 2026-12-17 · Fase 3: rendimiento, observabilidad y operación

### Añadido
- **Rate limit compartido y resiliencia:** `web/src/lib/rate-limit.ts` usa Upstash Redis REST (`SET ... EX NX` + `INCR`) si está configurado y cae a memoria local si falta o falla; `web/src/lib/fetch-timeout.ts` añade timeout de 8 s y reintento seguro solo para GET/HEAD (`supabaseFetch`); nunca se reintentan mutaciones. Nuevas variables `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `SUPABASE_TIMEOUT_MS`, `SUPABASE_RETRIES`.
- **Health check y monitoreo:** `GET /api/health` (sin datos ni secretos) y `.github/workflows/monitor.yml` cada 30 min con `scripts/check-production.mjs` (HTTP 200, health, texto esperado, CSP, `frame-ancestors`, nosniff).
- **Observabilidad de errores:** `web/src/lib/logger.ts` emite logs JSON de una línea con denylist de campos sensibles/datos personales; integrado en API routes de reservas y admin.
- **Presupuesto de rendimiento:** `web/scripts/check-budget.mjs` verifica JS cliente por ruta tras el build (integrado en `verify` y CI); límites documentados en `docs/RENDIMIENTO.md`.
- **División de `app-shell.tsx`:** 13 vistas movidas a `web/src/components/views/*View.tsx`; Reportes, Análisis, Configuración, Gastos y Liquidación con `next/dynamic`. `app-shell.tsx` pasa de ~134 KB / 2.776 líneas a ~73 KB / 1.692 líneas; primer render de `/` de 831.935 a 810.287 bytes raw.
- **Backups y recuperación:** `web/scripts/backup-supabase.mjs` (`npm run backup`) exporta las 14 tablas de `barberia` con verificación de checksum; `docs/BACKUPS_Y_RECUPERACION.md` con RPO/RTO, procedimientos de restore y plan de recuperación. Prueba de respaldo: 14 tablas, 144 filas, 42 KB, checksum OK.
- **Seguridad y privacidad en CI:** pasos de `npm audit --omit=dev --audit-level=high` y SBOM CycloneDX (artefacto); workflow CodeQL (SAST) en push/PR/semanal; `docs/PRIVACIDAD.md` con inventario de datos, proveedores y controles.
- **Documentación:** `docs/RENDIMIENTO.md`, `docs/OPERACION.md` actualizado, `docs/ADRS.md` con 5 decisiones de arquitectura; READMEs actualizados.

### Pruebas
- Nuevas pruebas unitarias de `rate-limit` (memoria, Upstash y fallback), `fetchWithTimeout`/`supabaseFetch` (timeout, reintento GET, no reintento POST) y `logger` (sanitización y `/api/health`): total 26 pruebas Vitest.

### Rendimiento y operación (evidencia de cierre)
- Portal de reservas: skeleton de carga alineado con el formulario para eliminar el layout shift; CLS baja de 0,3131 a 0,0053 en mobile y de 0,0726 a 0,0012 en desktop (`dd5f355`). Producción: TTFB 392–608 ms, LCP 832–2312 ms, CLS ≤ 0,0053.
- CI en verde: `50187836343` (commit `5c75de2`) y `50188331413` (commit `dd5f355`); CodeQL `50187836229` y `50188331498`; monitor manual `50188489116`. Se corrigió el aviso CodeQL `js/file-system-race` en `check-secrets.mjs`.
- `npm run check:prod` OK en `/api/health`, `/`, `/privacidad` y `/reservar/default`; axe en vivo 0 violaciones (37/32/37 pases).
- Documentación de cierre: `docs/BACKUPS_Y_RECUPERACION.md`, `docs/PRIVACIDAD.md`, `docs/RENDIMIENTO.md`, `docs/ADRS.md`, `docs/OPERACION.md`, `docs/PLAN_FASES.md`, `docs/AUDITORIA_PLAYBOOK.md` (40/60 = 66,7 %, Sólido) y handoff de Fase 3.

## [Sin publicar] — 2026-12-17 · Fases 0 y 1 del plan de madurez (Playbook v2)

### Añadido
- Documentación base del repositorio: `AGENTS.md`, `docs/PLAN_FASES.md`, `docs/AUDITORIA_PLAYBOOK.md`, `docs/OPERACION.md`, `docs/handoffs/` y `LICENSE`.
- Página pública de privacidad `/privacidad` con política de tratamiento de datos del sistema y del portal de reservas; enlaces desde el login y el pie del portal `/reservar/[slug]`.

### Seguridad
- Cabecera `Content-Security-Policy` en `web/next.config.mjs` (self, inline de Next, Supabase como `connect-src`/`img-src`, `frame-ancestors 'self'`, `object-src 'none'`, `upgrade-insecure-requests` en producción).
- Endurecimiento de eventos de formulario: botones “Cerrar sesión” con `type="button"` para evitar envíos accidentales.

### Accesibilidad (WCAG 2.2 AA)
- Login y pantallas de autenticación con landmark `role="main"`, un único `h1` por pantalla y contraste corregido en textos secundarios (`.auth-sub`, `.auth-footer`).
- Título de vista del panel principal convertido en `h1` (`.topbar-title`).
- Portal de reservas `/reservar/[slug]`: `role="main"` en todas las ramas, etiquetas asociadas (`htmlFor`/`id`) a los campos de servicio, barbero, fecha, nombre y teléfono, y contraste de textos secundarios corregido.
- Resultado `axe-core` en producción: **0 violaciones** en login (37 pases), privacidad (32) y reservas (37); antes había 3 fallos serios de contraste, 3 moderados de estructura en login y 2 críticas + 2 moderadas en reservas.

### Correcciones
- Integración del crédito de desarrollo del commit remoto `4cdca24`: se corrigió la codificación/BOM que dañaba título y descripción en `layout.tsx` y se ubicó como pie fijo discreto y accesible sin romper el layout (`5a24b72`).

### Pruebas y CI (Fase 2)
- Vitest + Testing Library (17 pruebas unitarias/componente/API) y Playwright + axe-core (4 E2E: login, privacidad y flujo completo de reserva con API simulada).
- Scripts `web/npm run verify`, `typecheck`, `test`, `test:watch`, `test:e2e`, `check:secrets`; configuraciones `vitest.config.mts`, `playwright.config.ts`.
- GitHub Actions `.github/workflows/ci.yml` (lint, tipos, secretos, tests, build, E2E y artefacto de reporte) y plantilla de Pull Request.

### Versión base (0.x)
- Sistema de gestión multi-organización con Supabase Auth + RLS, agenda, clientes, servicios, productos, ventas POS, caja, gastos, barberos, liquidación, reportes, análisis, portal público `/reservar/[slug]` y 12 migraciones SQL de esquema/seguridad.
