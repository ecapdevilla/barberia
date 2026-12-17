# Changelog

Todos los cambios relevantes de Barbería El Corte se documentan en este archivo.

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
