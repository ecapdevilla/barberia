# Releases, versionado y rollback — Barbería El Corte

Proceso de liberación y política de mantenimiento (Fase 4, 2026-12-17).

## 1. Versión vigente: `v1.0.0`

- **Fecha:** 2026-12-17
- **Commit/tag:** `v1.0.0` sobre `main` (ver `git log --oneline -1` y GitHub Releases).
- **Producción:** https://barberia-three-sigma.vercel.app (proyecto Vercel `barberia`, root `web`).
- **Cambios principales:** ver `CHANGELOG.md` → `[1.0.0]`; auditoría y scorecard en `docs/AUDITORIA_PLAYBOOK.md`.

### Notas de release `v1.0.0`
- App de gestión multi-tenant con Supabase Auth + RLS, agenda, clientes, servicios, productos, ventas POS, caja, gastos, barberos, liquidación, reportes/análisis y portal público `/reservar/[slug]`.
- Seguridad: CSP y cabeceras, política de privacidad `/privacidad`, service role solo en servidor, RLS por organización, rate limit compartido opcional (Upstash) con fallback, timeouts y reintentos seguros, logs JSON sin PII.
- Calidad: 26 pruebas Vitest, 4 E2E Playwright + axe, job de migraciones + aislamiento RLS en PostgreSQL 17, CI con lint/tipos/secretos/audit/SBOM/build/presupuesto/E2E, CodeQL y monitor de producción cada 30 min.
- Operación: `/api/health`, monitor programado, backups con checksum, drill de restore local con 144 filas restauradas y RLS verificado, migración `0013` de fix RLS/unicidad por organización.
- Accesibilidad y rendimiento: 0 violaciones axe en login, privacidad y reservas; CLS ≤ 0,0053; presupuesto de bundle en CI.

### Acción de base de datos del release (completada)
- **`0013` aplicada en producción el 2026-12-17:** `web/supabase/migrations/0013_fix_rls_helpers_and_tenant_uniques.sql` ejecutada en SQL Editor del proyecto `uprtvwsmxtrdjnwimiux` con backup lógico previo (`backups/barberia-backup-2026-12-18T00-51-42.json`, 144 filas, checksum verificado) y resultado `Success. No rows returned`. Verificación: `authenticated` con EXECUTE en `current_org_id`, `anon` sin EXECUTE, constraints `clientes_org_telefono_key (organizacion_id, telefono)` y `cierres_caja_org_fecha_key (organizacion_id, fecha)`; `check:prod` OK y `/api/reservar/info?slug=default` 200. Evidencia en `docs/BACKUPS_Y_RECUPERACION.md` sección 8.
- **Rate limit compartido (configurado post-v1.0.0):** Upstash Redis `upstash-kv-coffee-bell` (plan Free, iad1) conectado a Vercel Production/Preview; variables `KV_REST_API_URL`/`KV_REST_API_TOKEN` (alias aceptados por `rate-limit.ts`). El fallback por instancia permanece.

## 2. Versionado
- **SemVer** (`MAYOR.MENOR.PARCHE`): `MAYOR` para cambios incompatibles de API/DB/contratos; `MENOR` para funcionalidades compatibles; `PARCHE` para correcciones.
- Tags anotados `vX.Y.Z` en `main`; cada tag tiene release en GitHub con notas basadas en `CHANGELOG.md`.
- Cambios de base de datos: migraciones incrementales `supabase/migrations/NNNN_descripcion.sql`, expand–migrar–contraer, compatibles hacia atrás; nunca destructivas sin backup y aprobación humana.
- `CHANGELOG.md` se actualiza en cada cambio relevante; el release mueve `[Sin publicar]` a la versión correspondiente.

## 3. Checklist de release
- [x] `cd web && npm run verify` en verde (lint, tipos, secretos, 26 tests, build, presupuesto).
- [x] `PW_CHANNEL=chrome npm run test:e2e` (o Chromium instalado) 4/4 en verde.
- [x] CI en `main` en verde incluyendo job `rls` (migraciones + aislamiento RLS) y CodeQL sin alertas abiertas.
- [x] `npm audit --omit=dev --audit-level=high` sin vulnerabilidades altas/críticas.
- [x] Backup lógico ejecutado (`npm run backup`) y drill de restore/RLS local documentado.
- [x] `npm run check:prod` OK en `/api/health`, `/`, `/privacidad`, `/reservar/default`; axe en vivo 0 violaciones.
- [x] Rollback ensayado en Vercel (ver sección 4) y runbook en `docs/OPERACION.md`.
- [x] `CHANGELOG.md`, `docs/PLAN_FASES.md`, `docs/AUDITORIA_PLAYBOOK.md`, handoff y READMEs actualizados.
- [x] Migración `0013` aplicada y verificada en Supabase producción (2026-12-17; ver arriba).
- [ ] Revisión trimestral programada (2026-03-17): dependencias, RLS, accesos, backups, scorecard.

## 4. Rollback ensayado en Vercel (2026-12-17)
Procedimiento usado con Vercel MCP (`request_promote`), sin rebuild y sin tocar Git:

| Paso | Deployment | Commit | Verificación |
|---|---|---|---|
| Estado inicial | `dpl_8vgLJ4VPQ9ZJvyTyxgvt4hkdGeJf` | `48ff80f` (F4) | `check:prod` OK; health commit `48ff80f` |
| Rollback a versión anterior | `dpl_DQL5LnAUWeoD6ZY8ggCwMpvDcgWk` | `a057aa5` (F3) | `check:prod` OK; health commit `a057aa5`; login/privacidad/reservas 200 con CSP |
| Restauración a versión actual | `dpl_8vgLJ4VPQ9ZJvyTyxgvt4hkdGeJf` | `48ff80f` (F4) | `check:prod` OK; health commit `48ff80f` |

**Resultado:** rollback y re-promoción completados en segundos, con disponibilidad y cabeceras verificadas en ambos estados. En un incidente real: seguir la misma vía (Vercel → Deployments → Promote/Rollback) o `git revert <sha>` + push a `main` si se requiere corregir el código fuente. Para datos, ver `docs/BACKUPS_Y_RECUPERACION.md`.

## 5. Política de mantenimiento
- **Parches de seguridad:** aplicar en ≤ 7 días para severidades altas/críticas; `npm audit --omit=dev` bloquea CI ante vulnerabilidades altas.
- **Dependencias:** revisar `npm outdated` y actualizaciones de Next.js/React/Supabase mensualmente; cambios mayores se planifican como release menor/mayor con verificación completa.
- **Backups:** respaldo lógico semanal fuera del repositorio (cifrado) y antes de cada migración; revisar backups/PITR de Supabase según plan.
- **Monitoreo:** revisar mensualmente que el workflow `Monitor de producción` siga activo (GitHub pausa cron tras 60 días sin actividad) y los hallazgos de CodeQL.
- **Revisión trimestral (próxima 2027-03-17):** RLS/migraciones, rotación de llaves, privacidad, rendimiento, scorecard del Playbook y deuda priorizada.
- **Soporte:** Estiben Rafael Capdevilla Pacheco — estiben.capdevilla@gmail.com.
