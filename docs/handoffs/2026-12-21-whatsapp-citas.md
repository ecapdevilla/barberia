# Handoff - Integración WhatsApp de citas (WABridge ↔ Barbería) - 2026-12-21

## Estado
- Implementada la integración servidor-a-servidor para que WABridge gestione **citas** por WhatsApp en Barbería El Corte: agendar, reagendar, cancelar y consultar. Sin pedidos de productos.
- Aplicada migración `web/supabase/migrations/0014_whatsapp_citas.sql` en Supabase producción (proyecto `uprtvwsmxtrdjnwimiux`) desde SQL Editor: columnas/constraints/RPCs verificadas.
- Desplegado en producción con `vercel deploy --prod --yes --archive=tgz` desde la raíz del repo `barberia`: deployment `dpl_FALDh3Da4NM7u3rVK988BswH49FG`.

## Migración 0014
- `barberia.organizaciones.whatsapp_admin_phone` (configurable por barbería; org `default` inicializada con `573023233326`).
- `barberia.citas.origen` ahora admite `manual`, `online` y `whatsapp`.
- Tabla `barberia.whatsapp_operaciones` para idempotencia (`crear`, `reagendar`, `cancelar`), RLS activo y solo `service_role`.
- RPC `SECURITY DEFINER` (solo `service_role`):
  - `whatsapp_crear_cita(p_slug, p_barbero_id, p_servicio_id, p_fecha, p_hora, p_nombre, p_telefono, p_idempotency_key)`: valida org/barbero/servicio/fecha/hora, usa advisory lock por org+fecha, evita cruces, reutiliza/crea cliente por teléfono normalizado y crea cita en estado `pendiente` con `origen='whatsapp'`. Si `p_barbero_id` es null elige el primer barbero activo libre.
  - `whatsapp_listar_citas(p_slug, p_telefono)`: citas próximas `pendiente`/`confirmada`.
  - `whatsapp_reagendar_cita(p_slug, p_telefono, p_cita_id, p_barbero_id, p_servicio_id, p_fecha, p_hora, p_idempotency_key)`: valida propiedad por teléfono/org, evita cruces excluyendo la propia cita.
  - `whatsapp_cancelar_cita(p_slug, p_telefono, p_cita_id, p_idempotency_key)`: valida propiedad y estado; pasa a `cancelada`.

## Endpoints internos (protegidos con `Authorization: Bearer $BARBERIA_WHATSAPP_TOKEN`)
- `GET /api/whatsapp/catalogo?slug=`
- `GET /api/whatsapp/disponibilidad?slug=&servicio_id=&fecha=[&barbero_id=]`
- `GET /api/whatsapp/citas?slug=&telefono=`
- `POST /api/whatsapp/citas`
- `POST /api/whatsapp/citas/reagendar`
- `POST /api/whatsapp/citas/cancelar`
- Archivos: `web/src/lib/whatsapp-auth.ts`, `web/src/lib/whatsapp-barberia.ts`, `web/src/app/api/whatsapp/**/route.ts`.
- Error shape: `{ ok: false, code, error }`; códigos de negocio mapeados a HTTP 400/404/409.

## Panel
- `ConfiguracionView` muestra “WhatsApp del administrador”.
- `OrgModal` permite editar teléfono, dirección y WhatsApp del administrador (solo dígitos con indicativo, 7–15); se guarda en `organizaciones.whatsapp_admin_phone`.

## Variables de entorno
- Local (`web/.env.local`) y Vercel Production (`barberia`): `BARBERIA_WHATSAPP_TOKEN` (secreto compartido con WABridge; no se imprime).
- `.env.local.example` actualizado con la variable vacía.

## Verificación
- `npm run lint`, `npm run typecheck`, `npm run check:secrets`, `npm test` (incluye `tests/unit/api-whatsapp.test.ts`), `npm run build` y `npm run check:budget` OK.
- Prueba real contra producción (`https://barberia-three-sigma.vercel.app`) con token: catálogo (3 barberos, 5 servicios, admin `573023233326`), disponibilidad, crear cita (idempotencia: mismo id al repetir), listar, reagendar, cancelar y listar vacío. Datos de prueba eliminados con SQL.
- Prueba integral con WABridge real (Supabase WABridge + API Barbería) en `C:\Users\capde\wabridge\scripts\barberia-smoke.ts`: flujo cliente completo (agendar, consultar, reagendar, cancelar) y avisos al administrador capturados. Datos de prueba de ambos lados eliminados.

## Nota operativa
- El envío real de WhatsApp desde WABridge requiere el `WHATSAPP_ACCESS_TOKEN` vigente; el token actual expiró (Meta 401). Para probar desde el celular con el número de prueba hay que generar un token nuevo en Meta (idealmente token permanente de usuario del sistema para producción).

## Rollback
- Código: revertir commit y redeploy en Vercel (o promover deployment anterior).
- Migración es expansiva/compatible hacia atrás: columnas y RPCs nuevas no afectan el portal público. Si se necesita retirar: borrar rutas `app/api/whatsapp/*`, tablas/RPCs de 0014 y `whatsapp_admin_phone` (opcional; no destructivo para citas existentes).
