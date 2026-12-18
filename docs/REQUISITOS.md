# Matriz de requisitos y trazabilidad — Barbería El Corte

Documento vivo (iniciado en el endurecimiento posterior a `v1.0.0`, 2026-12-17). Cada requisito tiene criterio de aceptación verificable y evidencia en código, pruebas o documentación.

## Requisitos funcionales (RF)

| ID | Requisito | Criterio de aceptación | Implementación / evidencia | Estado |
|---|---|---|---|---|
| RF-01 | Autenticación y roles | Un usuario con cuenta Supabase Auth inicia sesión; perfiles `admin`/`barbero`/`master` y usuarios inactivos son rechazados | `web/src/components/auth-screens.tsx`, `app-shell.tsx`, `web/src/components/views/*`, RLS `profiles`; E2E `panel.spec.ts` (login simulado), `public.spec.ts` (validación); RLS SQL | ✅ |
| RF-02 | Multi-organización aislada | Cada usuario solo ve datos de su organización; no puede leer ni escribir en otra; `master` gestiona perfiles/invitaciones | `web/supabase/migrations/0005`–`0012`, `0013`; `web/supabase/tests/rls_isolation.sql` en CI (14 tablas); `docs/ADRS.md` ADR-001 | ✅ |
| RF-03 | Agenda y citas | Crear/editar/cancelar citas, ver agenda por barbero y evitar cruces de horario | `app-shell.tsx` (modal citas, `hasOverlap`), `AgendaView.tsx`, `web/src/lib/utils.ts`; tests `utils.test.ts` (cruces) | ✅ |
| RF-04 | Clientes | Listar, buscar por nombre/teléfono, crear, editar y eliminar clientes | `ClientesView.tsx`, `openClienteModal`/`data.ts`; RLS `clientes`; E2E panel (cliente en dashboard) | ✅ |
| RF-05 | Servicios, productos e inventario | CRUD de servicios/productos, stock y alerta de stock bajo | `ServiciosView.tsx`, `ProductosView.tsx`, `data.ts`, RPC stock; E2E panel (producto con stock) | ✅ |
| RF-06 | Ventas POS | Venta de productos desde el panel con método de pago, descuento de stock y registro atómico | `app-shell.tsx` (`openVentaModal`), `crear_venta` (migraciones 0003/0005), `VentasView.tsx`; E2E `panel.spec.ts` verifica payload RPC y venta listada | ✅ |
| RF-07 | Caja, pagos y cierres | Registrar pagos de citas, calcular totales por método y cerrar caja diaria | `CajaView.tsx`, `openPagoModal`, `cerrarCaja` en `data.ts`; RLS `pagos`/`cierres_caja`; `0013` unicidad por org+fecha | ✅ |
| RF-08 | Gastos y compras | Registrar gastos por categoría, asociados a barbero/producto, y eliminarlos | `GastosView.tsx`, `openGastoModal`, `createGasto`/`deleteGasto`; RLS `gastos` | ✅ |
| RF-09 | Barberos y liquidación | Gestionar barberos con comisión; calcular comisiones y liquidar el periodo | `BarberosView.tsx`, `LiquidacionView.tsx`, `openBarberoModal`; RLS `barberos`/`gastos` | ✅ |
| RF-10 | Reportes y análisis | Métricas por rango/barbero/método, gráficos y exportación CSV | `ReportesView.tsx`, `AnalisisView.tsx` (carga dinámica); E2E `panel.spec.ts` abre Reportes y verifica «Ingresos del periodo» | ✅ |
| RF-11 | Portal público de reservas | Un cliente reserva en `/reservar/[slug]` con servicio, barbero, fecha, hora y datos de contacto; horario ocupado devuelve 409 | `web/src/app/reservar/[slug]/page.tsx`, `/api/reservar/*`; E2E `public.spec.ts` (flujo completo + axe); unit `api-reservar.test.ts`; `docs/openapi.yaml` | ✅ |
| RF-12 | Configuración, usuarios e invitaciones | Editar datos de la barbería, copiar enlace de reservas, exportar JSON/CSV; `master` crea usuarios e invitaciones | `ConfiguracionView.tsx`, `openOrgModal`, `/api/admin/create-user`; unit `api-admin.test.ts`; migraciones 0007/0012 | ✅ |
| RF-13 | Respaldo y exportación de datos | Descargar respaldo JSON/CSV desde la app; respaldo lógico completo y restauración verificada | `exportarRespaldo`/`exportarCSV` en `app-shell.tsx`; `scripts/backup-supabase.mjs`, `restore-supabase.mjs`; `docs/BACKUPS_Y_RECUPERACION.md` (drill 14/14 tablas) | ✅ |

## Requisitos no funcionales (RNF)

| ID | Requisito | Criterio de aceptación | Implementación / evidencia | Estado |
|---|---|---|---|---|
| RNF-01 | Seguridad de aplicación | CSP con nonce por petición y `strict-dynamic` en `script-src` (sin `'unsafe-inline'`) y `style-src 'self'` estricto (sin `'unsafe-inline'` ni `style-src-attr`; 0 estilos inline); cabeceras activas (`nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `COOP`, `CORP`, `X-Permitted-Cross-Domain-Policies`, HSTS) verificadas en producción por `check:prod`; `SUPABASE_SERVICE_ROLE_KEY` solo en servidor; entradas validadas; 0 secretos en repo; SAST/SBOM/audit en CI; divulgación y revisión OWASP | `proxy.ts`, `next.config.mjs`, `scripts/check-production.mjs`, API routes, `scripts/check-secrets.mjs`, CI/CodeQL, tests API/logger/proxy/check-production; `SECURITY.md`, `docs/SEGURIDAD.md`, `docs/OPERACION.md` | ✅ |
| RNF-02 | Privacidad y protección de datos | Política pública `/privacidad`; inventario de datos/proveedores; logs sin PII; retención y derechos documentados | `privacidad/page.tsx`, `docs/PRIVACIDAD.md`, `logger.test.ts`, `logger.ts` | ✅ |
| RNF-03 | Accesibilidad WCAG 2.2 AA | 0 violaciones axe en login, privacidad, portal de reservas, las 13 vistas del panel y los 13 modales; `h1`/`main`/etiquetas/contraste/diálogo/controles con nombre/toasts con `role="status"`; foco atrapado, Escape y restauración en modales; botones semánticos en agenda/sidebar; E2E axe/teclado en CI | `tests/e2e/public.spec.ts`, `tests/e2e/panel.spec.ts`, `ModalDialog.tsx`, `auth-screens.tsx`, `reservar/[slug]/page.tsx`, `components/views/*`, `components/modals/*`, `globals.css`; `docs/AUDITORIA_PLAYBOOK.md` D11 | ✅ |
| RNF-04 | Rendimiento | Presupuesto de bundle en CI (`/` 777 KB raw/223 gzip); LCP < 2,5 s y CLS < 0,1 en producción; 5 vistas y 13 modales con carga diferida | `scripts/check-budget.mjs`, `components/views/*`, `components/modals/*`, `next/dynamic`, `docs/RENDIMIENTO.md` | ✅ |
| RNF-05 | Disponibilidad, observabilidad y recuperación | `/api/health`; monitor cada 30 min; logs JSON; RPO/RTO definidos; backup/restore/RLS probados | `/api/health`, `.github/workflows/monitor.yml`, `docs/BACKUPS_Y_RECUPERACION.md`, `scripts/check-production.mjs` | ✅ |
| RNF-06 | Calidad y entrega continua | `verify` + E2E (local y contra producción con backend simulado) + job RLS + CodeQL + audit + SBOM en verde antes de integrar; versionado SemVer y rollback ensayado | `web/package.json`, `web/scripts/test-e2e-prod.mjs`, `.github/workflows/*`, `docs/RELEASE.md`, release `v1.0.0` | ✅ |
| RNF-07 | Mantenimiento y ciclo de vida | Dependabot semanal para npm y GitHub Actions; política de parches y revisión trimestral | `.github/dependabot.yml`, `docs/RELEASE.md` sección 5, `docs/OPERACION.md` | ✅ |

## Cobertura de pruebas por requisito
- **Unitarias/componente (Vitest, 41):** `utils.test.ts` (RF-03, RF-10, RNF-03), `auth-screens.test.tsx` (RF-01, RNF-03), `api-reservar.test.ts` (RF-11, RNF-01), `api-admin.test.ts` (RF-12, RNF-01), `rate-limit.test.ts` (RNF-01, RNF-04), `logger.test.ts` (RNF-02, RNF-05), `openapi.test.ts` (contrato D9: 7 pruebas, con validación runtime de health 200, errores 400/401 e info/slots/reservar 200/409/429), `proxy.test.ts` (CSP con nonce y cookie org_slug, 2 pruebas), `check-production.test.ts` (RNF-01, RNF-05: CSP estricta, cabeceras de seguridad/HSTS, HTML sin estilos inline, payload de health y `runChecks` con respuestas simuladas, 4 pruebas).
- **E2E (Playwright + axe, 9):** `public.spec.ts` (RF-01, RF-11, RNF-01, RNF-03; incluye verificación de CSP nonce y enforcement que bloquea script inline/onerror/style inline) y `panel.spec.ts` (RF-01, RF-04, RF-05, RF-06, RF-10, RNF-03; Supabase simulado sin tocar producción; axe en las 13 vistas y los 13 modales; teclado/foco con trampa Tab, Escape y restauración).
- **Datos/RLS (CI PostgreSQL 17):** `rls_isolation.sql` (RF-02, RNF-01).
- **Operación:** `check:prod` (RNF-01, RNF-05: disponibilidad, health `no-store`, CSP estricta, 0 estilos inline y cabeceras/HSTS en producción), `check:budget` (RNF-04), `check:secrets`/`audit`/SBOM/CodeQL (RNF-01, RNF-06).

## Brechas conocidas
- E2E contra un Supabase de pruebas real (hoy el panel usa Supabase simulado y el RLS se prueba en PostgreSQL local/CI).
- Revisión de accesibilidad con usuarios reales y pentest externo.
- El CSS migrado desde estilos inline (`migrated.css`) usa `!important` para preservar la prioridad original; una limpieza futura puede simplificarlo por componentes.
