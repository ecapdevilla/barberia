# Handoff — Fase 4 y release v1.0.0 de Barbería El Corte (2026-12-17)

## Estado
- Rama `main`; release `v1.0.0` etiquetado sobre el commit de cierre documental (ver `git log --oneline -5` y `git describe --tags`). Commits F4: `48ff80f` (drill restore/RLS, `restore-supabase.mjs`, migración `0013`, job `rls` en CI, versión 1.0.0) + commit de cierre documental/tag.
- Producción: https://barberia-three-sigma.vercel.app — última verificación `check:prod` OK; health reporta el commit desplegado.
- Completado en F4:
  - **Drill de restore real local:** PostgreSQL 17 temporal, stubs Auth, migraciones `0001`–`0013`, respaldo `npm run backup` (14 tablas, 144 filas, 42 KB, checksum `27e7f18e…a66b9`) y restauración con `restore-supabase.mjs --apply --local-auth-stub` → 14/14 tablas con conteos idénticos. Guard de producción verificado (bloquea `uprtvwsmxtrdjnwimiux`, exit 1). Cluster y archivos temporales eliminados.
  - **RLS multi-tenant:** `web/supabase/tests/rls_isolation.sql` → usuarios A/B solo ven su org en las 14 tablas; UPDATE/DELETE/INSERT cruzados bloqueados; UPDATE propio OK; ROLLBACK final. Job `rls` en CI (PostgreSQL 17) verde en run `50191683782` (43 s).
  - **Migración `0013`:** re-otorga EXECUTE de helpers RLS a `authenticated/service_role` (0009 lo revocaba) y cambia `UNIQUE` globales de `clientes.telefono` y `cierres_caja.fecha` a compuestos por `organizacion_id`. Verificada en local/CI y **aplicada en Supabase producción el 2026-12-17** vía SQL Editor con backup lógico previo (`backups/barberia-backup-2026-12-18T00-51-42.json`, 144 filas, checksum OK). Verificación en producción: `auth_cur_org=true`, `anon_cur_org=false`, `clientes_org_telefono_key UNIQUE (organizacion_id, telefono)` y `cierres_caja_org_fecha_key UNIQUE (organizacion_id, fecha)`; `check:prod` OK e `/api/reservar/info?slug=default` 200. Scorecard final 44/60 = 73,3 %.
  - **Release `v1.0.0`:** `CHANGELOG.md` depurado, `docs/RELEASE.md` (notas, checklist, SemVer, mantenimiento), `web/package.json`/lock 1.0.0, tag anotado `v1.0.0` y GitHub Release.
  - **Rollback ensayado en Vercel:** promote de `a057aa5` (`dpl_DQL5LnAUWeoD6ZY8ggCwMpvDcgWk`) → health `a057aa5` + `check:prod` OK; re-promote de `48ff80f` (`dpl_8vgLJ4VPQ9ZJvyTyxgvt4hkdGeJf`) → health `48ff80f` + `check:prod` OK. Sin rebuild ni cambios de datos.
  - **Reauditoría:** `docs/AUDITORIA_PLAYBOOK.md` 43/60 = **71,7 % (Sólido)**; D5 4, D13 4, D15 3.
  - Documentación actualizada: `docs/PLAN_FASES.md`, `docs/AUDITORIA_PLAYBOOK.md`, `docs/BACKUPS_Y_RECUPERACION.md`, `docs/OPERACION.md`, `docs/RELEASE.md`, `web/docs/arquitectura.md`, READMEs, `CHANGELOG.md`.

## Evidencia
- **CI (`48ff80f`):** run `50191683782` ✅ (jobs `quality` y `rls`); CodeQL `50191683734` ✅, 0 alertas abiertas.
- **Local:** `npm run lint` ✅, `npm run typecheck` ✅, Vitest 26/26 ✅; E2E 4/4 ejecutado en `dd5f355`/`5c75de2`; presupuesto de bundle ✅.
- **Producción:** `check:prod` OK en `/api/health`, `/`, `/privacidad`, `/reservar/default`; health/commit verificado tras rollback y re-promoción.

## Pendientes / acciones del titular
1. Configurar `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN` en Vercel Production/Preview (rate limit global) o aceptar formalmente el fallback por instancia.
2. Backlog posterior a `v1.0.0`: drill de restore en proyecto Supabase remoto de pruebas; E2E autenticado (login/venta); nonces CSP; extraer modales de `app-shell.tsx`; matriz de requisitos (D1) y OpenAPI (D9); revisar cron del monitor mensualmente (GitHub lo pausa tras 60 días sin actividad).
3. Revisión trimestral programada: 2027-03-17 (dependencias, RLS, llaves, backups, privacidad, scorecard).

> Nota: la migración `0013` ya quedó aplicada y verificada en Supabase producción (2026-12-17). Backup previo conservado en `backups/barberia-backup-2026-12-18T00-51-42.json` (ignorado por Git; contiene datos personales, eliminar según política de retención).

## Rollback
- Código: Vercel → Deployments → Promote/Rollback (ensayado) o `git revert <sha>` + push a `main`.
- Datos: `docs/BACKUPS_Y_RECUPERACION.md` (no restaurar sobre producción compartida sin aprobación y backup verificado).
