# Handoff — Endurecimiento continuo posterior a v1.0.0 (2026-12-17)

## Estado
- `main` en `6db332a` + commit documental de cierre; release `v1.0.0` sigue en `89a56e5` (no se movió el tag). Producción sin cambios de app en esta iteración; `check:prod` OK.
- Completado:
  - **E2E autenticado del panel y venta POS** (`web/tests/e2e/panel.spec.ts`): Supabase simulado por red (Auth, PostgREST, RPC `crear_venta`); cubre login, dashboard, vista dinámica Reportes y venta con verificación de payload RPC/fila listada. Suite E2E 5/5 en local y CI.
  - **OpenAPI 3.1** (`docs/openapi.yaml`) para `/api/health`, `/api/reservar/info`, `/api/reservar/slots`, `/api/reservar` y `/api/admin/create-user`; YAML validado con PyYAML.
  - **Matriz de requisitos** (`docs/REQUISITOS.md`): 13 RF + 7 RNF con criterios y evidencia.
  - **Dependabot** (`.github/dependabot.yml`): npm en `/web` y GitHub Actions semanal agrupado; ya abrió su primer PR (`dependabot/github_actions/github-actions-c923ae5b31`) con CI en verde.
  - Documentación actualizada: `CHANGELOG.md` (`[Sin publicar]`), `README.md`, `web/README.md`, `web/docs/arquitectura.md`, `docs/OPERACION.md`, `docs/PLAN_FASES.md` (F5), `docs/AUDITORIA_PLAYBOOK.md`.
- Evidencia:
  - Local (`6db332a`): lint ✅, typecheck ✅, Vitest 26/26 ✅, E2E 5/5 ✅, `verify` ✅.
  - CI `50198065279` ✅ (quality con 5 E2E + job `rls` PostgreSQL 17); CodeQL `50198065318` ✅, 0 alertas abiertas.
  - Scorecard: **48/60 = 80,0 % (Sólido)**; D1 2, D4 4, D9 3, D15 4.
- Pendientes (backlog F5, no bloqueantes):
  1. Configurar `UPSTASH_REDIS_REST_URL`/`UPSTASH_REDIS_REST_TOKEN` en Vercel (rate limit global) o aceptar formalmente el fallback por instancia.
  2. Axe del panel autenticado y revisión con usuarios; nonces CSP para retirar `'unsafe-inline'`.
  3. Extraer modales de `app-shell.tsx` (~73 KB) y pruebas de contrato automatizadas contra `docs/openapi.yaml`.
  4. Drill de restore en proyecto Supabase remoto de pruebas y E2E contra Supabase real de pruebas (hoy RLS en PostgreSQL 17 + panel con Supabase simulado).
  5. Revisar/mergear PR de Dependabot cuando convenga; revisión trimestral 2027-03-17.

## Rollback
- Código: Vercel → Deployments → Promote/Rollback o `git revert <sha>` + push a `main`.
- Datos: `docs/BACKUPS_Y_RECUPERACION.md`; backup reciente en `backups/barberia-backup-2026-12-18T00-51-42.json` (ignorado por Git, contiene PII; eliminar según retención).
