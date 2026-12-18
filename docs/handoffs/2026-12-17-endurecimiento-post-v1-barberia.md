# Handoff — Endurecimiento continuo posterior a v1.0.0 (2026-12-17)

## Estado
- `main` incluye `6db332a` (E2E panel/venta, OpenAPI, requisitos, Dependabot), `198c478` (axe del panel + pruebas de contrato), `32f58dd` (rate limit Upstash en producción con alias `KV_REST_API_*`), `e94fb2d` (axe de las 13 vistas, validación runtime OpenAPI y extracción de 10 modales), `3993717` (CSP con nonce por petición + `strict-dynamic` sin `unsafe-inline` en scripts) y `cf1d68c` (merge PR Dependabot #1: actions a v7) + commits documentales de cierre. Tag `v1.0.0` sigue en `89a56e5`.
- Producción: deploy `32f58dd` activo; `npm run check:prod` OK; health reporta `32f58dd`.
- Completado en esta etapa:
  - **E2E autenticado del panel y venta POS** (`web/tests/e2e/panel.spec.ts`): Supabase simulado por red (Auth, PostgREST, RPC `crear_venta`); cubre login, dashboard, vista dinámica Reportes y venta de producto verificando payload RPC/fila listada. Incluye **axe sin violaciones** en dashboard, Reportes y modal de venta. Suite E2E **5/5**.
  - **Accesibilidad del panel:** `--text-3` #8f9bb0 (contraste ≥ 6:1), `contrastTextColor()` para iniciales de avatar, 48 etiquetas de modales asociadas, 13 cierres con `aria-label`/`type="button"`, títulos de modal `h2` con `role="dialog"`/`aria-modal`/`aria-labelledby`, jerarquía h2 en vistas y filtros de Reportes etiquetados.
  - **OpenAPI 3.1** (`docs/openapi.yaml`) y **5 pruebas de contrato** (`web/tests/unit/openapi.test.ts`); **33 tests Vitest** en total.
  - **Matriz de requisitos** (`docs/REQUISITOS.md`, 13 RF + 7 RNF).
  - **Dependabot** (`.github/dependabot.yml`, npm + GitHub Actions semanal agrupado; primer PR abierto con CI verde).
  - **Upstash Redis en producción:** base `upstash-kv-coffee-bell` (plan Free, región iad1) creada vía integración Vercel Marketplace y conectada al proyecto `barberia` (Production y Preview); variables `KV_REST_API_URL`, `KV_REST_API_TOKEN` (Sensitive), `KV_REST_API_READ_ONLY_TOKEN`, `KV_URL`, `REDIS_URL` presentes en Vercel. `rate-limit.ts` acepta `KV_REST_API_*` y `UPSTASH_REDIS_REST_*`; fallback en memoria se mantiene.
- Evidencia:
  - Local (iteración 5): lint ✅, typecheck ✅, Vitest **36/36** ✅, E2E **6/6** ✅, `verify` ✅, PyYAML OK. CSP local: `script-src` con nonce + `strict-dynamic` sin `unsafe-inline`, nonce de CSP coincide con `<script nonce>`; `style-src` con `unsafe-inline`; `proxy.test.ts` (2) y verificación E2E. `app-shell.tsx` 40,9 KB / 947 líneas; 10 modales en `components/modals/`.
  - CI/CodeQL: `50200243079`/`50200243076` (198c478) ✅; `50201236169`/`50201236029` (32f58dd) ✅; `50203509136`/`50203509104` (e94fb2d) ✅; `50204430866`/`50204430839` (3993717) ✅, 0 alertas abiertas. Deploy `3993717` verificado con `check:prod` y CSP en vivo con nonce; perf live TTFB 280–480 ms, LCP 836–2080 ms, CLS ≤0,0012. PR Dependabot #1 fusionado en `cf1d68c`.
  - Scorecard: **52/60 = 86,7 % (Avanzado)**.
- Pendientes (backlog F5, no bloqueantes):
  1. Retirar `'unsafe-inline'` de `style-src` migrando los atributos `style` inline a clases/CSS (los nonces no aplican a `style="..."`).
  2. Extraer los 3 modales restantes del contenedor (cita, atención directa y detalle de cita).
  3. Axe de los modales no abiertos en el E2E y revisión de accesibilidad con usuarios.
  4. Validación de respuestas exitosas de info/slots/reservar contra `openapi.yaml` con Supabase simulado.
  5. Drill de restore/E2E en proyecto Supabase real de pruebas (hoy RLS en PostgreSQL 17/CI y panel con Supabase simulado) y pentest externo.
  6. Revisión trimestral 2027-03-17.
  7. Monitorear cuota Free de Upstash (500.000 comandos/mes) y salud de la base `upstash-kv-coffee-bell`.

## Rollback
- Código: Vercel → Deployments → Promote/Rollback o `git revert <sha>` + push a `main`.
- Datos: `docs/BACKUPS_Y_RECUPERACION.md`; backup reciente en `backups/barberia-backup-2026-12-18T00-51-42.json` (ignorado por Git, contiene PII; eliminar según retención).
