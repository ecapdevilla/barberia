# Changelog

Todos los cambios relevantes de Barbería El Corte se documentan en este archivo. Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y versionado [SemVer](https://semver.org/lang/es/).

## [Sin publicar] — 2026-12-19 · QA funcional de día normal y correcciones

### Añadido
- **Carga silenciosa (sin pantallas de “Cargando…”):** el panel pinta al instante el último estado guardado en el navegador por usuario y organización (`web/src/lib/app-cache.ts`) y sincroniza con Supabase por detrás; al cerrar sesión o cambiar de usuario se borra la caché. Se eliminaron los textos “Conectando con Supabase…”, “Cargando perfil…” y “Cargando datos…”, los esqueletos visibles de carga de vistas/modales y el skeleton de `/reservar/[slug]`, que ahora quedan en blanco mientras cargan. La sesión y el token de Supabase no se modifican.
- **PWA instalable (sin cambios visuales):** `web/public/manifest.webmanifest`, íconos 192/512/maskable y apple-touch-icon, service worker (`web/public/sw.js`) que cachea solo recursos estáticos y ofrece `/offline.html`, registro silencioso en producción (`PwaRegister`) y CSP con `worker-src 'self'` / `manifest-src 'self'`. La sesión y los datos de Supabase no se cachean ni se cierran. En Android Chrome aparece “Instalar aplicación”; en iPhone Safari: Compartir → Agregar a pantalla de inicio.
- **Tutorial completo en video:** `Tutorial completo de Barbería El Corte | Manejo paso a paso del sistema` (6:09, 1080p, voz ElevenLabs Mateo, subtítulos y capítulos) publicado en YouTube como **no listado**: https://youtu.be/AZzxJQzMz8A. Enlace agregado al menú lateral («Tutorial en video») y a la vista Configuración mediante `TUTORIAL_URL` (`web/src/lib/utils.ts`).

### Corregido
- **Cierre de caja en producción:** `cerrarCaja` ahora hace `upsert` con `onConflict: "organizacion_id,fecha"`, acorde a la unicidad compuesta creada por la migración `0013`. Antes fallaba siempre con `there is no unique or exclusion constraint matching the ON CONFLICT specification`.
- **Atención directa sin cliente registrado:** `CitaDetailModal`, `PagoModal` y `DashboardView` manejan `clienteId` nulo y muestran “Cliente de mostrador”; se acabó el error `Cannot read properties of undefined (reading 'nombre')` al abrir en Agenda una cita de mostrador. `CitaModal` permite editar citas sin cliente conservando “Sin cliente / mostrador”, y `Cita.clienteId` queda tipado como `string | null`.
- **Cruce de horarios en atención directa:** `WalkInModal` valida `hasOverlap` antes de crear la cita y bloquea con “Este horario ya está ocupado para este barbero”.
- **Horas pasadas en reservas públicas:** el portal oculta los horarios ya pasados cuando la fecha es hoy y `/api/reservar` los rechaza con HTTP 400; la validación usa la zona horaria `America/Bogota` (`bogotaNow`).
- **Ocupación del dashboard:** se calcula con la cantidad real de barberos activos y los bloques de 30 minutos (`occupancyPct`), sin asumir 3 barberos.

### Pruebas
- Nuevas pruebas unitarias/componente: `utils.test.ts` (hora Colombia y ocupación), `api-reservar.test.ts` (hora pasada 400), `data.test.ts` (`onConflict` de cierre de caja) y `panel-regressions.test.tsx` (mostrador sin cliente, pago, edición y cruce en atención directa). Total **51 Vitest**.
- QA real aislado contra Supabase (organización temporal eliminada al terminar): reserva pública anónima, bloqueo de doble reserva, venta POS sin cliente, atención directa sin cliente, cruce bloqueado, cita online atendida y cobrada, caja y cierre cuadrado. Evidencia en `C:\Users\capde\AppData\Local\Temp\opencode\barberia-qa\`.

## [Sin publicar] — 2026-12-17 · Endurecimiento continuo posterior a v1.0.0

### Añadido
- **E2E autenticado del panel** (`web/tests/e2e/panel.spec.ts`): Supabase simulado por intercepción de red (Auth `/auth/v1/*`, PostgREST `/rest/v1/*` y RPC `crear_venta`); cubre login, dashboard con datos, navegación a vista dinámica Reportes, venta de producto con método de pago y verificación del payload RPC y de la venta listada. Incluye **axe** sin violaciones en dashboard, Reportes y modal de venta. Suite E2E: **5 pruebas** (4 públicas + 1 panel autenticado).
- **Contrato OpenAPI 3.1** (`docs/openapi.yaml`) de las 5 API routes (`/api/health`, `/api/reservar/info`, `/api/reservar/slots`, `/api/reservar`, `/api/admin/create-user`) con esquemas, códigos de error, rate limit y seguridad bearer; **5 pruebas de contrato** en `web/tests/unit/openapi.test.ts` (cobertura de rutas/métodos, `$ref`, respuestas, bearer y rate limit).
- **Matriz de requisitos y trazabilidad** (`docs/REQUISITOS.md`): 13 requisitos funcionales (RF) y 7 no funcionales (RNF) con criterios de aceptación y evidencia en código/pruebas/documentación.
- **Dependabot** (`.github/dependabot.yml`): actualizaciones semanales agrupadas para npm en `/web` y GitHub Actions.
- **Rate limit compartido activo en producción:** Upstash Redis `upstash-kv-coffee-bell` (plan Free, región iad1) creado y conectado al proyecto Vercel `barberia` (Production y Preview) con variables `KV_REST_API_URL`/`KV_REST_API_TOKEN`; `rate-limit.ts` acepta los alias `KV_REST_API_*` además de `UPSTASH_REDIS_REST_*` (prueba unitaria añadida). El fallback en memoria se mantiene si el almacén falla.
- **Axe en todas las vistas del panel:** el E2E recorre Dashboard, Agenda, Clientes, Ventas, Caja, Gastos, Barberos, Liquidación, Servicios, Productos, Reportes, Análisis y Configuración con **0 violaciones axe**; se añadieron nombres accesibles a controles de fecha/agenda, encabezados «Acciones» en tablas y etiqueta al filtro de Análisis.
- **Modales extraídos (13/13):** todos los modales viven ahora en `web/src/components/modals/` (Cita, CitaDetail, WalkIn, Barbero, Gasto, Org, Cliente, Servicio, Producto, Venta, Pago, CierreCaja y CreateUser); `app-shell.tsx` baja de ~73 KB / 1.692 líneas a **29,1 KB / 682 líneas**.
- **Axe en los 13 modales:** nuevo E2E que abre cada modal (nueva cita, atención directa, detalle de cita, clientes, servicios, productos, barberos, gastos, pago, venta, cierre de caja, editar barbería y crear usuario) y los analiza con `AxeBuilder`: **0 violaciones**. Se añadió `role="status"` + `aria-live="polite"` al contenedor de toasts.
- **Validación de contrato en runtime:** `openapi.test.ts` ejecuta las 5 API routes reales y valida los cuerpos contra los esquemas de `docs/openapi.yaml`: health 200; errores 400/401; y con Supabase simulado info 200, slots 200, reservar 200, 409 y 429. Total **41 tests Vitest + 9 E2E**.
- **Verificación de producción endurecida y cabeceras adicionales:** `check-production.mjs` valida ahora CSP estricta (nonce + `strict-dynamic`, sin `'unsafe-inline'` ni `style-src-attr`), 0 estilos inline en el HTML, `Cache-Control: no-store` en health, HSTS y todas las cabeceras de seguridad; se refactorizó con validadores exportados y **4 pruebas unitarias** (`check-production.test.ts`, con `runChecks` ante respuestas simuladas). `next.config.mjs` añade `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin` y `X-Permitted-Cross-Domain-Policies: none`; el E2E público comprueba estas cabeceras y la CSP de estilos estricta.
- **Accesibilidad de teclado en modales:** nuevo `ModalDialog` (`role="dialog"`, `aria-modal`, `aria-labelledby`, foco inicial dentro del modal, trampa de `Tab`, cierre con `Escape` y restauración del foco al botón que abrió); `user-chip` y los bloques de cita de la agenda ahora son `<button type="button">` con `aria-label`/estilos equivalentes. E2E de teclado verifica foco atrapado, Escape y retorno de foco (suite **9/9**: 5 públicas + 4 panel).
- **Resiliencia y enforcement CSP:** nuevos `app/error.tsx` y `app/global-error.tsx` (boundaries accesibles con reintento, loguean solo el digest); E2E que sirve HTML con la CSP real de la app y verifica que un `<script>` inline y un `onerror` no se ejecutan (`window.__xss` queda `undefined`).
- **Eliminación total de estilos inline (CSP estricta):** los 363 estilos estáticos se migraron a 363 clases CSS en `web/src/app/migrated.css` (importado en `layout.tsx`); los 45 dinámicos restantes (avatares, timeline de agenda, barras de reportes/análisis, estados) pasaron a clases + refs con CSSOM (`ColorAvatar`, `AgendaView`, `ReportesView`, `AnalisisView`, etc.). Quedan **0 atributos `style` en TSX/HTML SSR** y la CSP emite **`style-src 'self'` sin `'unsafe-inline'` ni `style-src-attr`**; E2E verifica además que un `style="..."` inline es bloqueado. Bundle `/` 776 KB raw / 222 KB gzip.
- **CSP con nonce por petición:** `web/src/proxy.ts` genera un nonce por petición y emite `script-src 'self' 'nonce-…' 'strict-dynamic'` (sin `'unsafe-inline'`); `style-src 'self'` (sin `'unsafe-inline'`) y `style-src-attr 'unsafe-inline'` para los atributos `style` inline de React/Next (0 etiquetas `<style>` inline en `/` y `/privacidad`). La CSP sale del proxy (no de `next.config.mjs`, que mantiene las demás cabeceras); `/`, `/privacidad` y `not-found.tsx` usan `await connection()` para renderizado dinámico. Verificado en local y producción con nonce en los scripts y E2E en verde; 2 pruebas unitarias de `proxy.ts` (37 tests).
- **Modales con carga diferida:** los 13 modales de `components/modals/` se cargan con `next/dynamic` solo al abrirse; el JS de primer render de `/` baja de 804 KB a **770 KB raw** (224 KB → **219 KB gzip**), -34 KB raw (-4,2 %), dentro del presupuesto CI de 850/240 KB.
- **E2E contra producción:** `web/scripts/test-e2e-prod.mjs` (`npm run test:e2e:prod`) ejecuta la suite Playwright+axe contra `https://barberia-three-sigma.vercel.app` con Supabase y `/api/reservar` simulados en el navegador (sin escrituras reales): **8/8 en verde**. Documentado en `docs/OPERACION.md`.
- **Política y revisión de seguridad:** nuevo `SECURITY.md` (divulgación responsable y alcance) y `docs/SEGURIDAD.md` (activos, superficie de ataque, mapeo OWASP Top 10, CSP y excepciones, gestión de secretos, respuesta a incidentes y checklist previo a pentest).

### Accesibilidad y correcciones (panel autenticado)
- Contraste de textos secundarios: `--text-3` pasa de `#64748b` a `#8f9bb0` (≥ 6:1 sobre superficies oscuras); iniciales de avatar eligen blanco/negro según contraste WCAG con `contrastTextColor()` (`utils.ts`).
- 48 etiquetas de formularios de modales asociadas (`htmlFor`/`id`), 13 botones de cierre con `type="button"` y `aria-label="Cerrar"`, títulos de modal como `h2` con `role="dialog"`/`aria-modal`/`aria-labelledby`, y jerarquía `h2` en las vistas (antes `h3`).
- Filtros de Reportes (Desde, Hasta, Barbero, Método) con etiquetas asociadas.
- `axe-core` en panel: **0 violaciones** en dashboard, Reportes y modal de venta (antes 2 críticas, 2 serias y 2 moderadas).

### Documentación
- README raíz, `web/README.md`, `web/docs/arquitectura.md`, `docs/OPERACION.md`, `docs/PLAN_FASES.md` y `docs/AUDITORIA_PLAYBOOK.md` actualizados con el nuevo backlog y evidencias.

## [1.0.0] — 2026-12-17

Primera versión estable del sistema de gestión y portal de reservas, con el plan de madurez Playbook v2 (Fases 0–4) completado.

### Añadido
- **App de gestión multi-tenant:** login Supabase Auth, perfiles `admin`/`barbero`/`master`, agenda por barbero, clientes, servicios, productos/inventario, ventas POS, caja/cierres, gastos, barberos, liquidación, reportes/análisis con CSV y configuración con respaldo JSON/CSV.
- **Portal público de reservas** `/reservar/[slug]` con API routes `/api/reservar/*` (info, slots, crear reserva), validación de entradas y protección contra cruces de horario.
- **Privacidad:** página pública `/privacidad` enlazada desde login y portal; `docs/PRIVACIDAD.md` con inventario de datos, proveedores y controles.
- **Observabilidad y operación:** `GET /api/health`, monitor programado `.github/workflows/monitor.yml` cada 30 min con `scripts/check-production.mjs`, logs JSON sanitizados (`web/src/lib/logger.ts`) y runbook `docs/OPERACION.md`.
- **Resiliencia:** rate limit de reservas con Upstash Redis REST y fallback a memoria (`web/src/lib/rate-limit.ts`), timeout de 8 s y reintento solo GET/HEAD (`web/src/lib/fetch-timeout.ts`).
- **Backups y recuperación:** `docs/BACKUPS_Y_RECUPERACION.md` con RPO/RTO y procedimientos; `npm run backup` (14 tablas, checksum SHA-256) y `npm run restore` (dry-run por defecto, transacción con `ON CONFLICT DO NOTHING`, bloqueo de destino producción).
- **Pruebas de datos/RLS:** `web/supabase/tests/local_auth_stub.sql` y `rls_isolation.sql`; job `rls` en CI con PostgreSQL 17 que aplica migraciones `0001`–`0013` y verifica aislamiento entre dos organizaciones en las 14 tablas.
- **Migración `0013`:** re-otorga `EXECUTE` de helpers RLS a `authenticated/service_role` y reemplaza `UNIQUE` globales de `clientes.telefono` y `cierres_caja.fecha` por compuestos con `organizacion_id` (hallazgos del drill de restore/RLS). **Aplicada y verificada en Supabase producción el 2026-12-17** con backup lógico previo.
- **Documentación:** `AGENTS.md`, `docs/PLAN_FASES.md`, `docs/AUDITORIA_PLAYBOOK.md`, `docs/OPERACION.md`, `docs/BACKUPS_Y_RECUPERACION.md`, `docs/PRIVACIDAD.md`, `docs/RENDIMIENTO.md`, `docs/ADRS.md`, `docs/RELEASE.md`, handoffs, `LICENSE` y `CHANGELOG.md`.

### Seguridad
- Cabecera `Content-Security-Policy` en `web/next.config.mjs` (self, inline de Next, Supabase como `connect-src`/`img-src`, `frame-ancestors 'self'`, `object-src 'none'`, `upgrade-insecure-requests` en producción), junto a HSTS de Vercel, X-Frame-Options, nosniff, Referrer-Policy y Permissions-Policy.
- `SUPABASE_SERVICE_ROLE_KEY` solo en API routes del servidor; RLS activo en las 14 tablas del esquema `barberia`; perfiles/invitaciones restringidos a `master`.
- CI con escaneo de secretos, `npm audit --omit=dev --audit-level=high` (0 vulnerabilidades), SBOM CycloneDX como artefacto, CodeQL `security-extended` (0 alertas abiertas; corregido `js/file-system-race` en `check-secrets.mjs`).
- CSP mantiene `'unsafe-inline'` para scripts/estilos por requisito de Next.js; nonces evaluados para una versión futura.

### Accesibilidad (WCAG 2.2 AA)
- Login/auth con `role="main"`, un único `h1`, contraste corregido en textos secundarios, `type="button"` en cierre de sesión y enlace a privacidad.
- Portal de reservas con `role="main"` en todas las ramas, etiquetas asociadas (`htmlFor`/`id`) a servicio, barbero, fecha, nombre y teléfono, y contraste corregido.
- Resultado `axe-core` en producción: **0 violaciones** en login (37 pases), privacidad (32) y reservas (37).

### Rendimiento
- `app-shell.tsx` dividido en 13 vistas (`web/src/components/views/`), 5 con `next/dynamic`; el contenedor pasa de ~134 KB / 2.776 líneas a ~73 KB / 1.692 líneas y el primer render de `/` baja de 831.935 a 810.287 bytes raw.
- Presupuesto de bundle en CI (`web/scripts/check-budget.mjs`): `/` 791 KB raw / 220 KB gzip (límite 850/240), `/reservar/[slug]` 458/137, `/privacidad` 456/137.
- Portal de reservas con skeleton de carga alineado: CLS de 0,3131 a 0,0053 en mobile y de 0,0726 a 0,0012 en desktop. Producción: TTFB 392–608 ms, LCP 832–2312 ms.
- `docs/RENDIMIENTO.md` con metodología, límites y mediciones.

### Pruebas y CI/CD
- Vitest + Testing Library: 26 pruebas (utilidades de agenda/formato, `LoginScreen`, validación de `POST /api/reservar`, control de acceso de `POST /api/admin/create-user`, rate limit/Upstash/fallback, timeout/reintento seguro, logger sanitizado y `/api/health`).
- Playwright + axe-core: 4 E2E (login accesible, validación de login, privacidad y flujo completo de reserva con API simulada).
- GitHub Actions `ci.yml`: `npm ci`, lint, tipos, secretos, audit, SBOM, Vitest, build, presupuesto de bundle, Playwright + axe y job `rls` con PostgreSQL 17; artefactos de SBOM y reporte de fallos.
- `codeql.yml` (SAST en push/PR/semanal), `monitor.yml` (disponibilidad cada 30 min) y plantilla de Pull Request.
- Scripts en `web/`: `verify`, `typecheck`, `test`, `test:watch`, `test:e2e`, `check:secrets`, `check:budget`, `check:prod`, `audit:prod`, `backup`, `restore`.

### Operación y ciclo de vida
- `docs/RELEASE.md` con notas de `v1.0.0`, checklist de release, SemVer y política de mantenimiento.
- Rollback ensayado en Vercel: promoción de `a057aa5` (F3) y restauración a `48ff80f` (F4) con `check:prod` y health check verificados en ambos estados.
- Drill de restore local (PostgreSQL 17): 14/14 tablas restauradas con conteos idénticos (144 filas), RLS aislado en las 14 tablas, unicidad por organización verificada; cluster temporal eliminado.
- Migración `0013` aplicada en el drill local, en CI y **en Supabase producción el 2026-12-17** con backup lógico previo (`backups/barberia-backup-2026-12-18T00-51-42.json`, 144 filas); verificación en producción: `authenticated` con EXECUTE, `anon` sin EXECUTE y constraints compuestos activos (ver `docs/BACKUPS_Y_RECUPERACION.md`).

### Correcciones
- Integración del crédito de desarrollo del commit remoto `4cdca24`: se corrigió la codificación/BOM que dañaba título/descripción en `layout.tsx` y se ubicó como pie fijo discreto accesible (`5a24b72`).
- Sincronización `package.json` ↔ `package-lock.json` para `npm ci` reproducible (`1edd516`).
- `check-secrets.mjs`: lectura del archivo antes de validar tamaño para eliminar condición de carrera (`js/file-system-race` de CodeQL).

### Conocido / próximos pasos
- Configurar Upstash en Vercel para rate limit global (sin ello opera el fallback por instancia).
- E2E autenticado del panel/venta y drill de restore en un proyecto Supabase de pruebas remoto.
- CSP sin `'unsafe-inline'` (nonces) y extracción de modales fuera de `app-shell.tsx`.

## [0.1.0] — versión base inicial
- Sistema de gestión multi-organización con Supabase Auth + RLS, agenda, clientes, servicios, productos, ventas POS, caja, gastos, barberos, liquidación, reportes, análisis, portal público `/reservar/[slug]` y 12 migraciones SQL de esquema/seguridad.
## [Sin publicar] - 2026-12-21 - Integración WhatsApp para citas (WABridge)

### Añadido
- **Migración `0014_whatsapp_citas.sql`:** `organizaciones.whatsapp_admin_phone`, `origen='whatsapp'` en citas, tabla `whatsapp_operaciones` para idempotencia y RPCs `whatsapp_crear_cita`, `whatsapp_listar_citas`, `whatsapp_reagendar_cita`, `whatsapp_cancelar_cita` (solo `service_role`, con bloqueo por organización/fecha y validación de propiedad por teléfono).
- **Endpoints internos** `/api/whatsapp/catalogo`, `/api/whatsapp/disponibilidad`, `/api/whatsapp/citas` (GET/POST), `/api/whatsapp/citas/reagendar` y `/api/whatsapp/citas/cancelar`, protegidos con `BARBERIA_WHATSAPP_TOKEN`.
- **Configuración:** campo “WhatsApp del administrador” en Configuración/Editar barbería (`organizaciones.whatsapp_admin_phone`), editable por barbería.
- **Pruebas:** `web/tests/unit/api-whatsapp.test.ts` (auth y validación); verificación real de crear/consultar/reagendar/cancelar con idempotencia en producción; datos de prueba eliminados.

### Notas
- La integración no modifica el portal público `/reservar/[slug]`; se mantiene compatible.
- El número del administrador de la org `default` quedó en `573023233326` y se puede cambiar desde Configuración.
- Ver handoff `docs/handoffs/2026-12-21-whatsapp-citas.md`.

