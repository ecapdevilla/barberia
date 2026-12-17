# Revisión de privacidad y tratamiento de datos — Barbería El Corte

Revisión operativa de privacidad (Fase 3, 2026-12-17). Complementa la política pública publicada en `/privacidad` (`web/src/app/privacidad/page.tsx`).

## 1. Inventario de datos

| Categoría | Datos | Dónde se almacenan | Finalidad | Acceso |
|---|---|---|---|---|
| Personal autorizado | Nombre, correo, rol, organización, `master`, `activo`, `barbero_id` | Supabase `barberia.profiles`, `barberia.membresias`, Auth `auth.users` | Autenticación, autorización y gestión de usuarios | RLS por organización; `master` para perfiles/invitaciones; service role solo servidor |
| Clientes y reservas | Nombre, teléfono, notas, historial de citas, servicios, barbero, pagos/ventas | Supabase `barberia.clientes`, `citas`, `pagos`, `ventas`, `venta_items`, `gastos`, `cierres_caja` | Agendar y prestar el servicio, control de caja/inventario y reportes | RLS por organización; portal público solo crea reservas vía API servidor |
| Registros técnicos | IP y contador de intentos de reserva; logs de errores sin datos personales | Upstash Redis (opcional, rate limit) / memoria de instancia; Runtime Logs de Vercel | Limitar abuso y diagnosticar fallos | Solo servidor; sin secretos ni cuerpos de petición en logs |
| Respaldos | Copia de las 14 tablas de `barberia` | Archivo JSON fuera del repositorio (ignorado por Git) + backups de Supabase | Recuperación ante incidentes | Responsable, cifrado y acceso restringido |

## 2. Finalidades y base
- Ejecución de la relación comercial y prestación del servicio de barbería (reservas, atención, pagos, inventario y caja).
- Consentimiento del usuario al registrar una reserva en el portal público o usar el sistema.
- Interés legítimo/seguridad: autenticación, RLS, rate limit y prevención de abuso.
- Obligaciones contables/legales aplicables a los registros de ventas, pagos y cierres.

## 3. Proveedores y transferencias
- **Supabase:** PostgreSQL gestionado, Auth y PostgREST; esquema aislado `barberia` en proyecto compartido. RLS activo en las 14 tablas.
- **Vercel:** alojamiento de Next.js y Runtime Logs.
- **Upstash Redis (opcional):** almacén compartido para rate limit; si no está configurado se usa memoria local por instancia. Solo se envía una clave derivada de la IP (`reservar:<ip>`) con TTL de 1 hora.
- No hay analítica de terceros ni cookies publicitarias. `@vercel/analytics` no está instalado.

## 4. Controles de seguridad y minimización
- `SUPABASE_SERVICE_ROLE_KEY` solo en API routes del servidor (`/api/reservar*`, `/api/admin/create-user`), nunca con prefijo `NEXT_PUBLIC_`; el cliente usa la anon key + RLS.
- Entradas validadas en API routes (UUID, fecha real/no pasada, horario, teléfono, nombre, email/contraseña).
- Rate limit en `/api/reservar` con almacén compartido opcional y fallback a memoria; timeout de 8 s y reintento solo en GET/HEAD (las mutaciones no se reintentan).
- Logs estructurados con lista de denylist (`serviceKey`, `token`, `authorization`, `email`, `telefono`, `nombre`, etc.) y truncado de mensajes; no se registran cuerpos de petición.
- CSP, HSTS (Vercel), X-Frame-Options, nosniff, Referrer-Policy y Permissions-Policy activas; `frame-ancestors 'self'`, `object-src 'none'`.
- `/privacidad` enlazada desde login y pie del portal público; texto revisado contra el inventario anterior.

## 5. Conservación y derechos
- Los datos se conservan mientras exista la relación comercial o sean necesarios para fines contables/legales.
- El titular puede solicitar acceso, actualización, corrección o eliminación mediante los canales de atención del establecimiento o el contacto publicado.
- La app permite exportar respaldo JSON/CSV desde Configuración; los respaldos deben almacenarse cifrados y eliminarse de forma segura al vencer su retención.

## 6. Incidentes y revisión
- Procedimiento de respuesta y recuperación: `docs/BACKUPS_Y_RECUPERACION.md` y `docs/OPERACION.md`.
- Revisión al menos anual o cuando cambie un proveedor, se agregue analítica, se modifiquen tablas/datos tratados o cambie la política pública.
- Checklist de cambio: ¿nuevo dato personal? actualizar `/privacidad` y este documento; ¿nuevo proveedor? registrar en la sección 3; ¿nuevo log? verificar denylist en `web/src/lib/logger.ts` y prueba unitaria; ¿nuevo endpoint? validar entradas y rate limit si es público.
