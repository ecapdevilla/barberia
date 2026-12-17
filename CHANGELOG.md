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
- Resultado `axe-core` local: **0 violaciones** en login (35 pases) y privacidad (29 pases); antes 3 fallos serios de contraste y 3 moderados de estructura.

### Versión base (0.x)
- Sistema de gestión multi-organización con Supabase Auth + RLS, agenda, clientes, servicios, productos, ventas POS, caja, gastos, barberos, liquidación, reportes, análisis, portal público `/reservar/[slug]` y 12 migraciones SQL de esquema/seguridad.
