## Resumen

<!-- Qué cambia y por qué. Referencia la fase del plan o el requisito si aplica. -->

## Checklist (Playbook v2 · Nivel 2)

- [ ] Diff pequeño y enfocado; sin cambios accidentales.
- [ ] `npm run verify` en `web/` en verde (lint, tipos, secretos, tests unitarios y build).
- [ ] `npm run test:e2e` en verde (flujos públicos + axe sin violaciones).
- [ ] Seguridad: sin secretos nuevos; `SUPABASE_SERVICE_ROLE_KEY` solo en servidor; entradas validadas en API routes.
- [ ] RLS/migraciones: si hay SQL nuevo, es incremental, compatible hacia atrás y con políticas por `organizacion_id`.
- [ ] Accesibilidad: sin regresiones de `h1`/`main`/etiquetas/contraste.
- [ ] Documentación actualizada si aplica: `CHANGELOG.md`, `docs/PLAN_FASES.md` (bitácora), handoff.
- [ ] Rollback claro (revertir commit + redeploy en Vercel).
- [ ] Riesgos residuales declarados.

## Evidencia

<!-- Comandos ejecutados, capturas, enlaces a ejecuciones de CI. -->
