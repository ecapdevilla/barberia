# Handoff — Endurecimiento continuo posterior a v1.0.0 (2026-12-17)

## Estado
- `main` incluye `6db332a` (E2E panel/venta, OpenAPI, requisitos, Dependabot), `198c478` (axe del panel + pruebas de contrato), `32f58dd` (rate limit Upstash en producción con alias `KV_REST_API_*`), `e94fb2d` (axe de las 13 vistas, validación runtime OpenAPI y extracción de 10 modales), `3993717` (CSP con nonce por petición + `strict-dynamic` sin `unsafe-inline` en scripts), `cf1d68c` (merge PR Dependabot #1: actions a v7) la iteración 6 (13/13 modales, axe de los 13 modales y contrato runtime completo) y la iteración 7 (CSP `style-src 'self'` + `style-src-attr`, modales con `next/dynamic`) + commits documentales de cierre. Tag `v1.0.0` sigue en `89a56e5`.
- Producción: deploy `32f58dd` activo; `npm run check:prod` OK; health reporta `32f58dd`.
- Completado en esta etapa:
  - **E2E autenticado del panel y venta POS** (`web/tests/e2e/panel.spec.ts`): Supabase simulado por red (Auth, PostgREST, RPC `crear_venta`); cubre login, dashboard, vista dinámica Reportes y venta de producto verificando payload RPC/fila listada. Incluye **axe sin violaciones** en dashboard, Reportes y modal de venta. Suite E2E **5/5**.
  - **Accesibilidad del panel:** `--text-3` #8f9bb0 (contraste ≥ 6:1), `contrastTextColor()` para iniciales de avatar, 48 etiquetas de modales asociadas, 13 cierres con `aria-label`/`type="button"`, títulos de modal `h2` con `role="dialog"`/`aria-modal`/`aria-labelledby`, jerarquía h2 en vistas y filtros de Reportes etiquetados.
  - **OpenAPI 3.1** (`docs/openapi.yaml`) y **5 pruebas de contrato** (`web/tests/unit/openapi.test.ts`); **33 tests Vitest** en total.
  - **Matriz de requisitos** (`docs/REQUISITOS.md`, 13 RF + 7 RNF).
  - **Dependabot** (`.github/dependabot.yml`, npm + GitHub Actions semanal agrupado; primer PR abierto con CI verde).
  - **Upstash Redis en producción:** base `upstash-kv-coffee-bell` (plan Free, región iad1) creada vía integración Vercel Marketplace y conectada al proyecto `barberia` (Production y Preview); variables `KV_REST_API_URL`, `KV_REST_API_TOKEN` (Sensitive), `KV_REST_API_READ_ONLY_TOKEN`, `KV_URL`, `REDIS_URL` presentes en Vercel. `rate-limit.ts` acepta `KV_REST_API_*` y `UPSTASH_REDIS_REST_*`; fallback en memoria se mantiene.
- Evidencia:
  - Local (iteración 12): lint ✅, typecheck ✅, Vitest **41/41** ✅ (4 pruebas nuevas de `check-production`), E2E **9/9** ✅, `verify` ✅; bundle `/` 777 KB raw / 223 KB gzip. `check:prod` valida CSP estricta, 0 estilos inline, health `no-store`, HSTS y cabeceras; `next.config.mjs` añade `COOP`/`CORP: same-origin` y `X-Permitted-Cross-Domain-Policies: none`.
  - Local (iteración 11): `ModalDialog` con foco atrapado, Escape y restauración; `user-chip` y bloques de cita como botones semánticos; E2E de teclado/foco en verde.
  - Local (iteración 10): 363 estilos estáticos migrados a clases en `app/migrated.css` y 45 dinámicos a CSSOM/refs; 0 atributos `style` en TSX y en HTML SSR; CSP `style-src 'self'` estricta (sin `style-src-attr`); E2E de enforcement bloquea script inline, `onerror` y `style="..."`; bundle `/` 776 KB raw/222 KB gzip.
  - Local (iteración 9): `error.tsx`/`global-error.tsx` y E2E de enforcement CSP; bundle `/` 780 KB raw/223 KB gzip.
  - Local (iteración 8): `npm run test:e2e:prod` **7/7 en vivo** ✅ (backend simulado, sin escrituras reales). Nuevos `SECURITY.md`, `docs/SEGURIDAD.md` y script `test:e2e:prod`.
  - Local (iteración 7): CSP `style-src 'self'` + `style-src-attr 'unsafe-inline'`, 0 etiquetas `<style>` inline; 13 modales con `next/dynamic`; bundle `/` **770 KB raw / 219 KB gzip** (antes 804/224). Axe 0 violaciones en 13 vistas y 13 modales; `app-shell.tsx` 29,1 KB / 682 líneas.
  - CI/CodeQL: `50200243079`/`50200243076` (198c478) ✅; `50201236169`/`50201236029` (32f58dd) ✅; `50203509136`/`50203509104` (e94fb2d) ✅; `50204430866`/`50204430839` (3993717) ✅; `50206557110`/`50206557044` (da5110a) ✅; `50207468862`/`50207468674` (aee5f83) ✅; `50208701620`/`50208701540` (4848835) ✅; `50209950334`/`50209950298` (84da170) ✅; `50211896052`/`50211895838` (4b261fd) ✅; `50212828541`/`50212828537` (a0c811a) ✅, 0 alertas abiertas. Deploy `a0c811a` verificado con `check:prod` (health `a0c811a`); CSP en vivo `script-src 'self' 'nonce-…' 'strict-dynamic'; style-src 'self'` (0 `style="` en HTML) y `test:e2e:prod` 8/8; perf live TTFB 280–480 ms, LCP 836–2080 ms, CLS ≤0,0012. PR Dependabot #1 fusionado en `cf1d68c`.
  - Scorecard: **55/60 = 91,7 % (Avanzado)**.
- Pendientes (backlog F5, no bloqueantes):
  1. Revisión de accesibilidad con usuarios reales (lector de pantalla/teclado) y ejecución de pentest externo (checklist en `docs/SEGURIDAD.md`).
  2. Drill de restore/E2E en proyecto Supabase real de pruebas (hoy RLS en PostgreSQL 17/CI y panel con Supabase simulado).
  3. Revisión trimestral 2027-03-17.
  4. Monitorear cuota Free de Upstash (500.000 comandos/mes) y salud de la base `upstash-kv-coffee-bell`.
  5. Limpieza opcional del CSS migrado (`migrated.css` usa `!important` para preservar prioridad) y lazy-load ya aplicado a 13 modales.

## Rollback
- Código: Vercel → Deployments → Promote/Rollback o `git revert <sha>` + push a `main`.
- Datos: `docs/BACKUPS_Y_RECUPERACION.md`; backup reciente en `backups/barberia-backup-2026-12-18T00-51-42.json` (ignorado por Git, contiene PII; eliminar según retención).
