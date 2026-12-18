# Handoff — Fase 3 de Barbería El Corte (2026-12-17)

## Estado
- Rama `main`; commits F3: `5c75de2` (núcleo F3), `dd5f355` (CLS + reintentos monitor) y commit de cierre documental/fix CodeQL (ver `git log --oneline -5`). Base previa: `0867d8b` (cierre F0–F1), `0b09f0b` (cierre F2).
- Completado en F3:
  - Rate limit compartido Upstash Redis REST + fallback a memoria (`web/src/lib/rate-limit.ts`), timeout 8 s y reintento seguro solo GET/HEAD (`web/src/lib/fetch-timeout.ts`); mutaciones sin reintento.
  - Health check `/api/health`, monitor programado `.github/workflows/monitor.yml` + `web/scripts/check-production.mjs`, logs JSON sanitizados (`web/src/lib/logger.ts`) en API routes.
  - Presupuesto de bundle (`web/scripts/check-budget.mjs`) integrado en `verify` y CI; `app-shell.tsx` dividido en 13 vistas (`web/src/components/views/`), 5 con `next/dynamic`.
  - Backups: `web/scripts/backup-supabase.mjs` (`npm run backup`) probado (14 tablas, 144 filas, 42 KB, checksum SHA-256 OK; archivo temporal eliminado); documentación RPO/RTO y restore en `docs/BACKUPS_Y_RECUPERACION.md`.
  - Privacidad: `docs/PRIVACIDAD.md`; seguridad en CI: `npm audit --omit=dev` (0 vulnerabilidades), SBOM CycloneDX como artefacto, CodeQL (`.github/workflows/codeql.yml`).
  - Documentación: `docs/RENDIMIENTO.md`, `docs/ADRS.md`, `docs/OPERACION.md`, `docs/PLAN_FASES.md`, `docs/AUDITORIA_PLAYBOOK.md` (40/60 = 66,7 %, Sólido), `CHANGELOG.md`, READMEs.
- Evidencia:
  - Local `dd5f355`: `npm run verify` ✅ (26 tests), `npm run test:e2e` 4/4 ✅, `npm run check:prod` ✅.
  - CI `50187836343` ✅ y `50188331413` ✅; CodeQL `50187836229` ✅ y `50188331498` ✅; monitor manual `50188489116` ✅. El único aviso CodeQL (`js/file-system-race` en `check-secrets.mjs`) se corrigió en el commit de cierre; verificar que el nuevo run de CodeQL quede sin alertas abiertas.
  - Producción `dd5f355`: CSP/health OK; axe 0 violaciones en login (37), privacidad (32) y reservas (37); sin errores de consola; TTFB 392–608 ms, LCP 832–2312 ms, CLS ≤ 0,0053 (mobile reservas 0,3131 → 0,0053; desktop 0,0726 → 0,0012).
- En progreso / bloqueado: nada bloqueado. Pendientes de decisión del usuario: plan Supabase vigente para RPO/PITR, credenciales de Upstash para Vercel y autorización/entorno para el drill de restore real.

## Pendientes recomendados (Fase 4)
1. Drill de restore real en proyecto/esquema de pruebas (no sobre la producción compartida) + registrar duración y evidencia.
2. Configurar `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN` en Vercel Production/Preview (o aceptar formalmente el fallback por instancia) y verificar rate limit compartido.
3. Confirmar plan Supabase para ajustar RPO/RTO y backups automáticos/PITR.
4. Pruebas de aislamiento RLS entre organizaciones con Supabase de pruebas y E2E autenticado (login/venta); hoy no existen.
5. Release `v1.0.0` etiquetado + checklist de release, rollback ensayado en Vercel (promote/revert), reauditoría trimestral.
6. Evaluar extracción de modales fuera de `app-shell.tsx` y nonces CSP (hoy `'unsafe-inline'` en script/style por Next.js).

## Riesgos residuales
- Monitor depende de GitHub Actions (retrasos de cron y pausa tras 60 días sin actividad); revisar mensualmente o conectar monitor externo.
- LCP desktop de `/reservar/default` 2,31 s (bajo 2,5 s, sobre objetivo de laboratorio 2,0 s).
- Backups lógicos contienen datos personales: deben almacenarse cifrados y fuera del repositorio; `backups/` está ignorado por Git.
- CSP mantiene `'unsafe-inline'`; no hay APM/RUM de terceros (decisión de privacidad).

## Rollback
- Código: `git revert <sha>` + push a `main`, o Vercel → Deployments → Promote/Rollback al deployment anterior.
- Datos: ver `docs/BACKUPS_Y_RECUPERACION.md`; no restaurar sobre producción compartida sin aprobación humana y backup verificado.
