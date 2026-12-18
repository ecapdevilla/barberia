# Operación — Barbería El Corte

Runbook para desplegar, verificar, monitorear, revertir y recuperar el sistema.

## Arquitectura operativa
- **App:** `web/` — Next.js 16 (App Router) + React 19 + TypeScript, desplegada en Vercel (proyecto `barberia`, root directory `web`): https://barberia-three-sigma.vercel.app
- **Datos/Auth:** Supabase (PostgreSQL + RLS + Auth), esquema `barberia` en proyecto compartido (`uprtvwsmxtrdjnwimiux`). 13 migraciones SQL en `web/supabase/migrations/` (última `0013_fix_rls_helpers_and_tenant_uniques.sql`, aplicada y verificada en producción el 2026-12-17 con backup previo).
- **Rate limit:** Upstash Redis REST compartido en producción (base `upstash-kv-coffee-bell`, integración Vercel `KV_REST_API_*`) con fallback a memoria por instancia si el almacén falla.
- **Monitoreo:** `/api/health` + workflow `.github/workflows/monitor.yml` cada 30 min (GitHub Actions); logs estructurados JSON en Vercel Runtime Logs.
- **Costo:** Vercel + Supabase (+ Upstash free tier si se configura) según plan vigente del titular.

## Variables de entorno
| Variable | Entorno | Uso |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Cliente/servidor | URL del proyecto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Cliente/servidor | Anon key protegida por RLS |
| `SUPABASE_SERVICE_ROLE_KEY` | **Solo servidor** | Portal de reservas y API admin; nunca en `NEXT_PUBLIC_*` |
| `NEXT_PUBLIC_APP_URL` | Cliente | URL pública de la app |
| `NEXT_PUBLIC_APP_NAME` | Cliente | Nombre visible |
| `KV_REST_API_URL` / `UPSTASH_REDIS_REST_URL` | Servidor (producción configurada) | URL REST de Upstash para rate limit compartido; la integración de Vercel inyecta `KV_REST_API_URL` y el código la acepta como alias |
| `KV_REST_API_TOKEN` / `UPSTASH_REDIS_REST_TOKEN` | Servidor (producción configurada) | Token REST de Upstash (alias aceptados) |
| `SUPABASE_TIMEOUT_MS` | Servidor (opcional) | Timeout de llamadas a Supabase (por defecto 8000 ms) |
| `SUPABASE_RETRIES` | Servidor (opcional) | Reintentos de GET/HEAD (por defecto 1; mutaciones nunca se reintentan) |

`.env.local` es local y está ignorado por Git; en Vercel se configuran en Production/Preview.

## Desarrollo local
1. Requisitos: Node.js 22+ y acceso al proyecto Supabase.
2. `cd web && npm ci` (o `npm install`).
3. Copiar `web/.env.local.example` a `web/.env.local` y completar variables (nunca commitear).
4. `npm run dev` → http://localhost:3000.
5. Verificación: `npm run verify` (lint, tipos, secretos, tests, build y presupuesto de bundle) y `npm run test:e2e` (en local sin Chromium: `PW_CHANNEL=chrome npm run test:e2e`).

## Desplegar y verificar
- **Despliegue:** push a `main` (Vercel construye `web/`) o `vercel deploy --prod` desde la raíz del repo.
- **Verificación automática post-despliegue:** `cd web && npm run check:prod` comprueba `/api/health`, `/`, `/privacidad` y `/reservar/default`: HTTP 200, texto esperado, health `no-store`, **CSP estricta** (nonce + `strict-dynamic`, `style-src 'self'` sin `'unsafe-inline'` ni `style-src-attr`, `frame-ancestors 'self'`, `object-src 'none'`, `base-uri`/`form-action`), **0 atributos `style`/etiquetas `<style>` inline** en el HTML y cabeceras (`nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `COOP: same-origin`, `CORP: same-origin`, `X-Permitted-Cross-Domain-Policies: none`, HSTS `max-age≥31536000` con `includeSubDomains`, sin `X-Powered-By`). Sus validadores tienen 4 pruebas unitarias. Se ejecuta manualmente o en cualquier momento.
- **E2E contra producción (sin escrituras reales):** `cd web && npm run test:e2e:prod` ejecuta Playwright + axe contra el dominio de producción con Supabase y `/api/reservar` simulados en el navegador (9 pruebas: públicas con enforcement CSP/cabeceras, panel autenticado/venta, axe de 13 vistas y 13 modales, teclado/foco). En local sin Chromium: `PW_CHANNEL=chrome npm run test:e2e:prod`.
- **Seguridad:** política de divulgación en `SECURITY.md`; modelo de amenazas, OWASP y checklist de pentest en `docs/SEGURIDAD.md`.
- **Verificación manual:** abrir `/` (login), `/privacidad`, `/reservar/default`; revisar consola sin errores; probar login y una reserva de prueba si hay datos de prueba disponibles.
- **Migraciones Supabase:** aplicar en orden desde el SQL Editor o `psql`; antes de cambios destructivos, backup lógico (`npm run backup`) + backup de Supabase y aprobación humana.

## Monitoreo y alertas
- **Health check:** `GET /api/health` responde `{ status: "ok", service: "barberia", commit, uptime_sec, timestamp }` con `Cache-Control: no-store`; no consulta datos ni expone secretos.
- **Monitor programado:** `.github/workflows/monitor.yml` se ejecuta cada 30 minutos (`*/30 * * * *`) y por demanda; corre `node web/scripts/check-production.mjs` contra producción y valida disponibilidad, health `no-store`, CSP estricta, 0 estilos inline, HSTS y cabeceras de seguridad. Si falla, GitHub notifica al responsable por correo (notificación de workflow fallido) y muestra el resumen en el run.
- **Limitación:** GitHub puede retrasar cron en horas pico y desactiva workflows programados tras 60 días sin actividad del repositorio; revisar mensualmente. Si se requiere SLA estricto, conectar un monitor externo (Better Stack/UptimeRobot) apuntando a `/api/health` y `/`.
- **Logs de errores:** las API routes emiten líneas JSON con `{"ts","level","service":"barberia","event",...}` usando `web/src/lib/logger.ts`. Buscar en Vercel → proyecto `barberia` → Logs por eventos: `reserva.rate_limited`, `reserva.organizacion_fallida`, `reserva.cliente_fallido`, `reserva.cita_fallida`, `admin.config_incompleta`, `admin.usuario_no_creado`, `admin.perfil_fallido`. No se registran secretos, cuerpos ni datos personales.
- **Errores de cliente:** revisar consola del navegador y Vercel Web Analytics/Runtime Logs; E2E + axe cubren las rutas públicas.
- **Rendimiento:** presupuesto de bundle en `web/scripts/check-budget.mjs` (se ejecuta en `verify` y CI) y métricas en `docs/RENDIMIENTO.md`.

## Rollback
- **Código:** `git revert <sha>` + push a `main` (Vercel redespliega), o en Vercel promover el despliegue anterior desde Deployments → Promote to Production / Instant Rollback.
- **Base de datos:** las migraciones deben ser expand–contract; si una migración rompe, aplicar script de roll-forward documentado; restaurar backup solo con aprobación humana.
- **Rollback ensayado (2026-12-17):** promoción en Vercel de `a057aa5` (deployment `dpl_DQL5...`) y re-promoción a `48ff80f` (`dpl_8vgL...`), con health check y `check:prod` OK en ambos estados. Detalle y checklist en `docs/RELEASE.md`.

## Backups y recuperación
Ver `docs/BACKUPS_Y_RECUPERACION.md` (RPO/RTO, respaldo lógico `npm run backup`, procedimientos de restauración y estado del drill). Resumen:
- Respaldo lógico manual/programado: `cd web && npm run backup` (exporta 14 tablas, valida checksum; salida en `../backups/` ignorada por Git). **Contiene datos personales:** almacenar cifrado y fuera del repo.
- Antes de cualquier migración: ejecutar `npm run backup` y verificar backup de Supabase Dashboard.
- Restauración total: Supabase Dashboard → Backups/PITR a proyecto nuevo, actualizar variables en Vercel y verificar con `npm run check:prod` + login + reserva de prueba.

## Incidentes frecuentes
| Síntoma | Causa probable | Acción |
|---|---|---|
| Monitor falla en `health` | Deploy roto o caída de Vercel | Revisar último deployment en Vercel; rollback al anterior |
| Monitor falla en CSP/cabeceras | Cambio en `next.config.mjs` o proxy/CDN | Revisar cabeceras con `curl -sI`; comparar con configuración esperada; revertir |
| Login falla o sesión no carga | Variables Supabase o CSP bloqueando conexión | Revisar consola/red y cabecera CSP; confirmar `connect-src` a `*.supabase.co` |
| Reserva pública devuelve 429 | Rate limit alcanzado (10 reservas/hora por IP) | Revisar logs `reserva.rate_limited`; validar si es abuso o tráfico legítimo; ajustar límite si aplica |
| Reserva pública devuelve 500/404 | `SUPABASE_SERVICE_ROLE_KEY` ausente, organización inactiva o error de BD | Revisar logs `reserva.*` y variables de entorno en Vercel |
| No aparecen datos de una organización | RLS/membresía o cookie `org_slug` | Revisar perfil/membresía en Supabase y `proxy.ts` |
| Pantalla en blanco tras deploy | Error de build/JS | Revisar logs de Vercel y hacer rollback al deployment anterior |
| Lentitud o timeout en reservas | Supabase lento o Upstash caído | Revisar logs; el fallback a memoria mantiene el servicio; confirmar estado de Supabase/Upstash |

## Mantenimiento
- **Release y versionado:** ver `docs/RELEASE.md` (SemVer, checklist, notas `v1.0.0`, rollback y política de mantenimiento).
- **Revisión trimestral (próxima 2027-03-17):** dependencias (`npm outdated`, `npm audit`), revisión de RLS, rotación de llaves/variables, backups y scorecard del Playbook.
- **Semanal:** backup lógico (`npm run backup`) fuera del repositorio; revisar runs del monitor.
- **Mensual:** confirmar que el cron del monitor sigue activo; revisar hallazgos de CodeQL en Security.
- **Política de dependencias:** actualizar parches de seguridad en ≤ 7 días para severidad alta/crítica; `npm audit --omit=dev` bloquea CI ante vulnerabilidades altas; Dependabot (`.github/dependabot.yml`) abre PRs semanales agrupados para npm en `/web` y GitHub Actions (revisar con `verify` + E2E + CI antes de mergear); actualizaciones mayores se planifican en una ventana de mantenimiento.
- Responsable y soporte: Estiben Rafael Capdevilla Pacheco — estiben.capdevilla@gmail.com.
