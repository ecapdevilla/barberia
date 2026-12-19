# Handoff — QA funcional de día normal y correcciones (2026-12-19)

## Estado
- **Desplegado en producción:** commit `00e4cfa` (push a `main`) + deploy Vercel `dpl_EFGdrqgQH9e32w4xU2g3jBPrCygP`; health `commit=00e4cfa`; `check:prod` OK; `test:e2e:prod` 9/9.
- Commit base previo: `f977b2b`. La migración de esquema no fue necesaria.
- QA real aislado en producción: 9/9 OK (mostrador sin cliente, cruce bloqueado, POS, portal/API hora pasada, reserva anónima futura, atención+pago, caja $82.000 y cierre cuadrado, dashboard $82.000 / ocupación 2%).
- Datos QA eliminados (0 filas QA, usuario Auth eliminado, conteos globales restaurados).
- `npm run verify` OK (51 Vitest, 9 E2E, build, presupuesto).

## Hallazgos de la QA real (producción, organización temporal aislada)
1. **Crítico:** cierre de caja fallaba siempre (`onConflict: "fecha"` vs `UNIQUE (organizacion_id, fecha)` de la migración 0013).
2. **Crítico:** abrir en Agenda una atención directa sin cliente (`cliente_id = null`) rompía la app (`Cannot read properties of undefined (reading 'nombre')`).
3. **Alto:** atención directa permitía solapar dos servicios del mismo barbero (probado: 30 min de cruce).
4. **Medio:** portal público y `/api/reservar` aceptaban horas ya pasadas del día actual (probado 09:00 a las 09:52).
5. **Menor:** ocupación del dashboard asumía 3 barberos.
- Positivo verificado: reserva pública anónima sin cuenta, bloqueo de doble reserva (409), POS sin cliente con descuento de stock, cita online atendida y cobrada, totales de Caja. No existe tienda pública de productos.

## Cambios
- `web/src/lib/data.ts`: `cerrarCaja` usa `onConflict: "organizacion_id,fecha"`; `CitaRow.cliente_id` nullable.
- `web/src/lib/types.ts`: `Cita.clienteId: string | null`.
- `web/src/lib/utils.ts`: `bogotaNow()` (fecha/minutos en `America/Bogota`) y `occupancyPct(citas, barberosActivos)`.
- `web/src/components/modals/CitaDetailModal.tsx`, `PagoModal.tsx`, `DashboardView.tsx`: cliente nulo → “Cliente de mostrador”; barbero/servicio con fallback.
- `web/src/components/modals/CitaModal.tsx`: opción “Sin cliente / mostrador”, conserva `clienteId` nulo al editar.
- `web/src/components/modals/WalkInModal.tsx`: valida `hasOverlap` antes de crear la cita y bloquea con toast.
- `web/src/components/views/AgendaView.tsx`: etiqueta “Mostrador” cuando no hay cliente.
- `web/src/app/reservar/[slug]/page.tsx`: oculta horarios ya pasados de hoy y usa fecha mínima de Colombia.
- `web/src/app/api/reservar/route.ts`: rechaza con 400 horas pasadas de hoy y usa fecha de Colombia.
- Pruebas: `tests/unit/utils.test.ts`, `api-reservar.test.ts`, `data.test.ts` (nuevo), `panel-regressions.test.tsx` (nuevo). Total **51 Vitest**.
- Documentación: `docs/openapi.yaml`, `CHANGELOG.md`, `docs/PLAN_FASES.md`, `README.md`, `web/README.md` y este handoff.

## Evidencia
- `npm run verify` (lint, typecheck, secrets, Vitest 51/51, build, budget): OK.
- `npm run test:e2e` (Playwright + axe, 9/9): OK.
- QA real aislado contra Supabase con servidor local `next start`:
  - Mostrador abre “Cliente de mostrador” con pago de $25.000.
  - Segundo walk-in del mismo barbero bloqueado; no aumenta el número de citas.
  - POS 1 Pomada = $22.000 Nequi; stock 10 → 9.
  - Portal hoy muestra desde 10:30 (sin 09:00/09:30); API hora pasada = 400.
  - Reserva futura 10:00–10:50 creada; editada a atendida y pagada por transferencia $35.000.
  - Caja: efectivo $25.000 + Nequi $22.000 + transferencia $35.000 = $82.000; cierre guardado: `total_efe=25000`, `total_digital=57000`, `total_esperado=82000`, `diferencia=0`; estado “Caja cerrada”.
  - Dashboard: ingresos $82.000 y ocupación 2% con 2 barberos (1 cita / 44 cupos).
- Capturas: `C:\Users\capde\AppData\Local\Temp\opencode\barberia-qa\shots\` (QA de producción) y `shots-local\` (QA de correcciones).
- Informe original: `C:\Users\capde\AppData\Local\Temp\opencode\barberia-qa\REPORTE-QA.md`.

## Tutorial en video (2026-12-19)
- **Publicado en YouTube (no listado):** https://youtu.be/AZzxJQzMz8A — “Tutorial completo de Barbería El Corte | Manejo paso a paso del sistema”, 6:10, 1080p, voz ElevenLabs (Mateo), subtítulos y capítulos; miniatura personalizada.
- **En la aplicación:** enlace «Tutorial en video» en el menú lateral y tarjeta «Tutorial del sistema / Ver tutorial en YouTube» en Configuración (`TUTORIAL_URL` en `web/src/lib/utils.ts`).
- **Commit:** `0d32537`; deploy Vercel `dpl_3p4c5Q2iLmvTFjuNrrdNGEvxK3bN`; health `commit=0d32537`; `check:prod` OK; `test:e2e:prod` 9/9; enlace verificado en producción real con usuario temporal (datos eliminados).
- **Archivos del video:** `C:\Users\capde\Downloads\Tutorial-Barberia-El-Corte\` (MP4, poster, SRT, VTT, guion).
- **Nota Vercel:** el correo “Production deployment failed for barberia … 00e4cfa” correspondió al intento manual fallido por ejecutar `vercel deploy` desde `web/` (Root Directory `web`); se corrigió desplegando desde la raíz del repo y los deployments posteriores/activo están Ready.
- **Rollback:** `git revert 0d32537` + push/deploy; el video en YouTube puede cambiarse a privado o eliminarse desde Studio si se requiere.

## Rollback
- Código: `git revert <sha>` + push, o promover en Vercel el deploy anterior (`f977b2b` / deployment anterior en Vercel).
- Datos: no hubo migraciones ni cambios permanentes; los datos QA fueron eliminados.
