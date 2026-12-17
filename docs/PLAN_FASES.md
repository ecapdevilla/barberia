# Plan de fases — Barbería El Corte

Basado en el Playbook de Desarrollo de Software de Alto Nivel v2 (Parte 4: auditoría de 15 dimensiones).
Proyecto: `ecapdevilla/barberia` · **Nivel 2 — Profesional / comercial** (sistema en producción con autenticación, datos de clientes y operación real).
Fecha de inicio: 2026-12-17.

> **Regla de trabajo:** cada fase se cierra solo con evidencia verificable (comando, captura, medición o resultado de herramienta) registrada en la bitácora. Lo que no aplique se marca **N/A con justificación**.

## Resumen de fases

| Fase | Objetivo | Estado | Criterio de salida |
|---|---|---|---|
| **F0 · Gobierno y documentación base** | Repo operable y entendible por cualquier persona/agente | ✅ Completada | AGENTS.md, plan, auditoría, operación, changelog, handoff y licencia |
| **F1 · Seguridad, privacidad y accesibilidad** | Cerrar brechas de seguridad, privacidad y accesibilidad detectadas | ✅ Completada | CSP activa, política de privacidad publicada, axe 0 violaciones en login y privacidad |
| **F2 · Pruebas y CI** | Red de seguridad automatizada en flujos críticos | Pendiente | Vitest + Playwright (login, reserva pública, venta) + GitHub Actions (lint, tsc, build, tests, secretos, axe) |
| **F3 · Rendimiento, observabilidad y operación** | Operar el sistema con métricas, backups y límites confiables | Pendiente | Backups/restore y RPO/RTO documentos + rate limit compartido + monitoreo/alertas + presupuesto de rendimiento + división de `app-shell` |
| **F4 · Release y mejora continua** | Ciclo de vida gestionado | Pendiente | Release etiquetado, reauditoría, rollback ensayado y mantenimiento |

---

## Fase 0 · Gobierno y documentación base — ✅ Completada (2026-12-17)

- [x] `AGENTS.md` con reglas de seguridad (service role, RLS, migraciones, secretos), accesibilidad y verificación.
- [x] `LICENSE` (aviso de autoría) y `CHANGELOG.md`.
- [x] `docs/PLAN_FASES.md`, `docs/AUDITORIA_PLAYBOOK.md`, `docs/OPERACION.md` y handoff en `docs/handoffs/`.
- [x] README existente verificado: levantar en local, variables, scripts, despliegue en Vercel, arquitectura y seguridad.

## Fase 1 · Seguridad, privacidad y accesibilidad — ✅ Completada (2026-12-17)

- [x] **CSP** en `web/next.config.mjs`: `default-src 'self'`, scripts/estilos inline de Next, `connect-src`/`img-src` solo self + `*.supabase.co`, `frame-ancestors 'self'`, `base-uri 'self'`, `form-action 'self'`, `object-src 'none'`, `upgrade-insecure-requests` en producción.
- [x] **Política de privacidad** `/privacidad` (datos de personal, clientes y reservas; finalidad, seguridad, conservación y derechos) y enlaces desde login y footer del portal público.
- [x] **Accesibilidad login/auth:** `role="main"`, `h1` en títulos de pantallas, contraste de `.auth-sub`/`.auth-footer` corregido, títulos del panel en `<h1>`, `type="button"` en botones de cierre de sesión.
- [x] Evidencia local: `npm run lint` OK, `npx tsc --noEmit` OK, `npm run build` OK; `axe-core 4.14.1`: login 0 violaciones (35 pases) y privacidad 0 violaciones (29 pases); cabecera CSP verificada en servidor local.

**Evidencia de cierre:** ver bitácora y `docs/AUDITORIA_PLAYBOOK.md`.

## Fase 2 · Pruebas y CI (pendiente)
- [ ] Configurar Vitest + Testing Library para utilidades y capa de datos; Playwright E2E para login, portal de reservas y flujo de venta.
- [ ] GitHub Actions en `web/`: `npm ci`, lint, `tsc --noEmit`, build, tests, escaneo de secretos y `axe-core`.
- [ ] Pruebas de aislamiento multi-tenant/RLS (consultas cruzadas entre organizaciones) y de validación de API routes.
- [ ] Plantilla de PR y presupuesto de rendimiento versionado.

## Fase 3 · Rendimiento, observabilidad y operación (pendiente)
- [ ] Documentar y probar backups/restore de Supabase, RPO/RTO y plan de recuperación.
- [ ] Reemplazar rate limit en memoria por almacén compartido (Upstash Redis) y timeouts/retries explícitos en Supabase.
- [ ] Monitoreo de disponibilidad + alertas + observabilidad de errores (logs/métricas) y presupuesto de rendimiento (LCP/CLS/bundle).
- [ ] Dividir `app-shell.tsx` (~137 KB) en módulos por vista y evaluar menor JS cliente.
- [ ] Revisión de privacidad y SAST/dependencias/ SBOM en CI.

## Fase 4 · Release y mejora continua (pendiente)
- [ ] Versión `v1.0.0` etiquetada + changelog depurado y checklist de release.
- [ ] Rollback ensayado en Vercel (promote/revert) y runbook de incidentes validado.
- [ ] Reauditoría trimestral del scorecard, deuda priorizada y política de mantenimiento.

---

## Bitácora de avance

| Fecha | Fase | Hito | Commit | Evidencia |
|---|---|---|---|---|
| 2026-12-17 | F0 | Documentación base: AGENTS, plan, auditoría, operación, handoff, changelog y licencia | (commit de F0/F1) | Archivos creados en raíz y `docs/` |
| 2026-12-17 | F1 | CSP, política de privacidad `/privacidad`, accesibilidad login/auth/panel | (commit de F0/F1) | lint/tsc/build OK; axe login 0 (35 pases) y privacidad 0 (29); CSP verificada en local |
| 2026-12-17 | F0–F1 | Verificación en producción tras despliegue Vercel | (commit de cierre) | (se registra tras verificar en vivo) |

## Riesgos abiertos
- Sin pruebas automatizadas ni CI (F2) y sin monitoreo/backups documentados (F3).
- `app-shell.tsx` monolítico (~137 KB) y rate limit en memoria por instancia.
- Dependencia de Supabase compartido; requiere política de backups y RPO/RTO formal.
- CSP usa `'unsafe-inline'` para scripts/estilos por requisito de Next.js; evaluar nonces en F3.
