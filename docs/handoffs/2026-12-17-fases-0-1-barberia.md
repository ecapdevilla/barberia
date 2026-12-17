# Handoff — Barbería El Corte — Fases 0 y 1 — 2026-12-17

## Objetivo actual
Aplicar el Playbook v2 a Barbería El Corte (Nivel 2). Fases 0 (documentación) y 1 (seguridad, privacidad y accesibilidad) completadas en local; pendiente verificar despliegue en producción y continuar con F2.

## Estado
- Rama `main`; commits F0/F1 `8773dbc`, fix layout `5a24b72`, accesibilidad reservas `31ab754` + cierre documental (ver `git log --oneline -5`). Integrado sobre commit remoto `4cdca24`.
- Completado: AGENTS.md, LICENSE, CHANGELOG, docs/ (plan, auditoría, operación, handoff), CSP en `web/next.config.mjs`, `/privacidad`, accesibilidad login/auth/panel y portal `/reservar/[slug]`; verificado en producción Vercel.
- Evidencia en vivo: axe-core 0 violaciones en login (37 pases), privacidad (32) y reservas (37); CSP activa en las 3 rutas; consola sin errores.
- En progreso: ninguno bloqueado.
- Pendiente: F2 (Vitest + Playwright + GitHub Actions), F3 (backups/RPO-RTO, rate limit compartido, monitoreo, rendimiento, dividir app-shell), F4 (release y rollback).

## Contexto que debe leer el siguiente modelo
- Archivos clave: `AGENTS.md`, `docs/PLAN_FASES.md`, `docs/AUDITORIA_PLAYBOOK.md`, `docs/OPERACION.md`, `web/README.md`, `web/docs/arquitectura.md`, `web/docs/modelo-datos.md`.
- Stack: Next.js 16 + React 19 + TS en `web/`; Supabase esquema `barberia`; 12 migraciones SQL; Vercel proyecto `barberia` (root `web`).
- Comandos verificados en local: `npm run lint` (OK), `npx tsc --noEmit` (OK), `npm run build` (OK, 9 rutas incluye `/privacidad`), `npm run start -- -p 3005` + axe-core (login 0 violaciones/35 pases; privacidad 0/29).
- Variables sensibles: viven en `web/.env.local` (ignorado) y en Vercel; nunca imprimir ni commitear.

## Supuestos y restricciones
- No exponer `SUPABASE_SERVICE_ROLE_KEY`; no romper RLS multi-tenant.
- No hacer cambios destructivos en la base de datos de producción sin respaldo y aprobación humana.
- CSP usa `'unsafe-inline'` por requisito de Next.js; no eliminar sin evaluar nonces.
- El clon local tiene `node_modules` y `.next` generados; no se versionan.

## Riesgos abiertos
- Sin tests/CI (F2); sin backups/restore documentados ni monitoreo (F3).
- Rate limit de reservas en memoria por instancia.
- `app-shell.tsx` monolítico (~137 KB).

## Próximos pasos concretos
1. Verificar en Vercel tras push: cabecera CSP, `/privacidad`, axe en login y que login/reservas siguen funcionando.
2. F2: configurar Vitest + Playwright y GitHub Actions; probar flujos críticos y aislamiento RLS.
3. F3: documentar/probar backups y RPO/RTO; rate limit compartido y timeouts; monitoreo/alertas; presupuesto de rendimiento.
4. F4: release etiquetado, rollback ensayado y reauditoría.

## Preguntas para el humano
- ¿Se autoriza crear un proyecto Redis/Upstash para el rate limit compartido en F3?
- ¿Qué plan de Supabase tiene el proyecto (para definir backups/retención/RPO)?
