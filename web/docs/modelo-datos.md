# Modelo de datos (Supabase — esquema `barberia`)

Fuente de verdad en base de datos: `supabase/migrations/0001..0012`. Tipos del cliente en `src/lib/types.ts`.

## Tablas principales

- `organizaciones`: `id`, `nombre`, `slug` (único, usado en el portal público), `telefono`, `direccion`, `activo`.
- `profiles`: `id` (= `auth.users.id`), `nombre`, `rol` (`admin|barbero`), `barbero_id`, `activo`, `organizacion_id`, `master`.
- `membresias`: `user_id`, `organizacion_id`, `rol` (soporte multi-organización).
- `barberos`: `id`, `nombre`, `color`, `telefono`, `activo`, `comision_pct`, `organizacion_id`.
- `servicios`: `id`, `nombre`, `precio`, `duracion` (min), `activo`, `organizacion_id`.
- `productos`: `id`, `nombre`, `precio`, `stock`, `activo`, `categoria`, `organizacion_id`.
- `clientes`: `id`, `nombre`, `telefono`, `notas`, `organizacion_id` (teléfono único por organización).
- `citas`: `id`, `cliente_id`, `barbero_id`, `servicio_id`, `fecha`, `hora`, `hora_fin`, `estado`, `origen`, `organizacion_id`.
- `pagos`: pagos de citas (`cita_id`, `monto`, `metodo`, `fecha`, `organizacion_id`).
- `ventas` / `venta_items`: ventas POS y detalle; la RPC `crear_venta` valida stock, descuenta inventario y registra la venta.
- `cierres_caja`: cierre diario (`fecha`, totales por método, diferencia, notas).
- `gastos`: gastos/compras (`fecha`, `concepto`, `categoria`, `monto`, `barbero_id`, `producto_id`).
- `invitaciones`: códigos `INV-XXXX-XXXX` generados por `master`, con expiración y uso único.

## Reglas de negocio

- Agenda: bloques de 30 minutos entre 09:00 y 20:00; no se permiten cruces para un mismo barbero (validación en frontend y en API pública de reservas).
- Venta: descuenta stock mediante trigger/RPC; no permite stock negativo.
- Caja: suma pagos y ventas por método; el cierre compara lo esperado contra lo contado.
- Portal público: crea/reutiliza cliente por teléfono dentro de la organización y registra la cita en estado pendiente.
- Multi-tenant: todas las consultas/RLS filtran por `organizacion_id`; el cambio de organización activa actualiza `profiles.organizacion_id` vía RPC `cambiar_org_activa`.
- Invitaciones: `usar_invitacion` crea la organización, perfil admin, membresía y datos semilla; bloquea la fila para evitar doble uso.

## Migraciones relevantes

- `0001` esquema inicial + seed; `0002` RLS/Auth; `0003` RPC de venta; `0004` gastos; `0005` multi-tenant; `0006` multi-organización; `0007` invitaciones; `0008` origen de cita; `0009` hardening de funciones; `0010` performance; `0011` separación de políticas; `0012` hardening de perfiles/master e invitaciones.
