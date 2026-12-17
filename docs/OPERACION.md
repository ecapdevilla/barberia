# Operación — Barbería El Corte

Runbook corto para desplegar, verificar, revertir y recuperar el sistema.

## Arquitectura operativa
- **App:** `web/` — Next.js 16 (App Router) + React 19 + TypeScript, desplegada en Vercel (proyecto `barberia`, root directory `web`): https://barberia-three-sigma.vercel.app
- **Datos/Auth:** Supabase (PostgreSQL + RLS + Auth), esquema `barberia` en proyecto compartido. 12 migraciones SQL en `web/supabase/migrations/`.
- **Variables de entorno (Vercel Production/Preview):** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (solo servidor), `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_APP_NAME`.
- **Costo:** Vercel + Supabase según plan vigente del titular.

## Desarrollo local
1. Requisitos: Node.js 22+ y acceso al proyecto Supabase.
2. `cd web && npm ci` (o `npm install`).
3. Copiar `web/.env.local.example` a `web/.env.local` y completar variables (nunca commitear).
4. `npm run dev` → http://localhost:3000.
5. Verificación: `npm run lint`, `npx tsc --noEmit`, `npm run build`.

## Desplegar y verificar
- **Despliegue:** push a `main` (Vercel construye `web/`) o `vercel deploy --prod` desde la raíz del repo.
- **Verificación post-despliegue:** abrir `/` (login), `/privacidad`, `/reservar/default`; comprobar cabeceras (`Content-Security-Policy`, HSTS, X-Frame-Options, nosniff) y consola sin errores; probar login y una reserva de prueba si hay datos de prueba disponibles.
- **Migraciones Supabase:** aplicar en orden desde el SQL Editor o `psql`; antes de cambios destructivos, backup y aprobación humana.

## Rollback
- **Código:** `git revert <sha>` + push a `main` (Vercel redespliega), o en Vercel promover el despliegue anterior desde Deployments → Promote to Production / Instant Rollback.
- **Base de datos:** las migraciones deben ser expand–contract; si una migración rompe, aplicar script de roll-forward documentado; restaurar backup solo con aprobación humana.
- **Última prueba de rollback:** pendiente (Fase 4).

## Backups y recuperación (a completar en Fase 3)
- Supabase ofrece backups según el plan; **definir y documentar**: frecuencia, retención, copia fuera del sitio, RPO/RTO, procedimiento de restauración paso a paso y última prueba de restore con evidencia.
- Mientras tanto: exportar respaldo JSON desde Configuración de la app y conservar copia de migraciones en Git.

## Incidentes frecuentes
| Síntoma | Causa probable | Acción |
|---|---|---|
| Login falla o sesión no carga | Variables Supabase o CSP bloqueando conexión | Revisar consola/red y cabecera CSP; confirmar `connect-src` a `*.supabase.co` |
| Reserva pública devuelve error | `SUPABASE_SERVICE_ROLE_KEY` ausente o rate limit | Revisar variables de entorno en Vercel y logs de función |
| No aparecen datos de una organización | RLS/membresía o cookie `org_slug` | Revisar perfil/membresía en Supabase y `proxy.ts` |
| Pantalla en blanco tras deploy | Error de build/JS | Revisar logs de Vercel y hacer rollback al deployment anterior |

## Monitoreo y mantenimiento
- **Fase 2:** agregar CI (lint, tipos, build, tests, secretos, axe).
- **Fase 3:** agregar monitoreo de disponibilidad/alertas, observabilidad de errores y presupuesto de rendimiento.
- **Revisión trimestral:** dependencias (`npm outdated`/`npm audit`), revisión de RLS, CV de variables/llaves, backups y scorecard del Playbook.
- Responsable y soporte: Estiben Rafael Capdevilla Pacheco — estiben.capdevilla@gmail.com.
