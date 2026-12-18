# Backups, recuperación y continuidad — Barbería El Corte

Documento operativo de respaldo, restauración, RPO/RTO y plan de recuperación para la base de datos Supabase (esquema `barberia`) y la aplicación en Vercel.

- **Última revisión:** 2026-12-17 (Fase 3)
- **Responsable:** Estiben Rafael Capdevilla Pacheco — estiben.capdevilla@gmail.com
- **Alcance:** datos del esquema `barberia` (14 tablas), usuarios de Supabase Auth asociados al proyecto, configuración de la app y secretos de despliegue.

## 1. Objetivos de recuperación (RPO / RTO)

| Escenario | RPO objetivo | RTO objetivo | Mecanismo |
|---|---|---|---|
| Borrado/edición accidental de datos en `barberia` | ≤ 24 h (según último respaldo) | ≤ 4 h | Respaldo lógico JSON programado/manual o backup de Supabase |
| Pérdida del proyecto Supabase (plan con PITR/backups diarios) | ≤ 24 h (≤ 1 h si el plan incluye PITR) | ≤ 8 h | Restauración desde Dashboard de Supabase a proyecto nuevo + reconfigurar Vercel |
| Corrupción por migración SQL | 0 (backup previo obligatorio) | ≤ 2 h | Restaurar backup previo o roll-forward documentado; ver `docs/OPERACION.md` |
| Caída de Vercel / error de despliegue | 0 (código en Git) | ≤ 1 h | Rollback a deployment anterior o `git revert` + push a `main` |

> **Nota de plan:** el RPO real depende del plan contratado en Supabase. Si el plan no incluye backups automáticos/PITR, el RPO operativo es el del último respaldo lógico ejecutado (objetivo: al menos semanal y siempre antes de una migración). Confirmar el plan vigente y ajustar esta tabla.

## 2. Fuentes de respaldo

| Fuente | Qué contiene | Frecuencia | Retención | Dónde |
|---|---|---|---|---|
| Backups gestionados de Supabase | Proyecto completo (Postgres) | Según plan (diario/PITR si está habilitado) | Según plan | Dashboard Supabase → Database → Backups |
| Respaldo lógico JSON (`npm run backup`) | 14 tablas de `barberia` (incluye datos personales de clientes/personal) | Semanal recomendado + antes de migraciones | 30 días diarios / 12 meses mensual (recomendado) | Fuera del repositorio, cifrado y con acceso restringido |
| Respaldo JSON desde la app | Datos operativos de la organización (barberos, servicios, productos, clientes, citas, pagos, ventas, cierres) | Manual (Configuración → Descargar respaldo) | A criterio del negocio | Equipo del responsable |
| Migraciones SQL y código | Esquema, RLS, RPCs y aplicación | Cada cambio en Git | Historial completo | GitHub `ecapdevilla/barberia` |
| Secretos y variables | Claves de Supabase/Vercel/Upstash | Cada rotación | Bóveda de contraseñas del responsable | Nunca en Git |

## 3. Respaldo lógico probado (evidencia 2026-12-17)

Desde `web/`:

```bash
npm run backup
# Equivalente: node scripts/backup-supabase.mjs
# Salida por defecto: ../backups/barberia-backup-<timestamp>.json (ignorado por Git)
# Opcional: BACKUP_DIR=/ruta/segura npm run backup
```

El script:
- Lee `web/.env.local` (o variables de entorno) y usa `SUPABASE_SERVICE_ROLE_KEY` solo en el servidor, en modo **lectura**.
- Exporta las 14 tablas de `barberia` en páginas de 1.000 filas vía PostgREST (`Accept-Profile: barberia`).
- Escribe un JSON con `meta` (fecha, conteos, total, `checksum_sha256`) y `data`.
- Relee el archivo y verifica checksum y conteos antes de terminar; no imprime filas ni datos personales.

**Prueba ejecutada:** 14 tablas exportadas, 144 filas totales, 42 KB, checksum verificado tras releer el archivo. El archivo de prueba se eliminó del equipo tras la verificación. El checksum de esa ejecución se registró solo como evidencia operativa; no reemplaza un respaldo almacenado de forma segura.

## 3.1 Restauración lógica asistida (`npm run restore`)

Desde `web/`:

```bash
# Dry-run: valida formato, checksum y conteos sin escribir nada
node scripts/restore-supabase.mjs ../backups/barberia-backup-<timestamp>.json --database-url "postgresql://usuario:clave@host:5432/db"

# Aplicar (transacción única; ON CONFLICT DO NOTHING; orden de dependencias)
node scripts/restore-supabase.mjs ../backups/barberia-backup-<timestamp>.json --database-url "postgresql://..." --apply
```

- El script recalcula el checksum SHA-256 de `data`, valida `meta.total_rows` y genera `INSERT ... ON CONFLICT DO NOTHING` en orden de dependencias. Requiere `psql` instalado.
- **Seguridad:** por defecto es dry-run; se niega a apuntar al proyecto Supabase de producción compartida (`uprtvwsmxtrdjnwimiux`) salvo `RESTORE_ALLOW_PRODUCTION=YES` explícito y aprobación humana.
- `--local-auth-stub` solo se permite contra `localhost/127.0.0.1`; crea filas mínimas en `auth.users` para los `profiles` del respaldo (para drills locales). En un proyecto Supabase real, los usuarios deben existir en Auth antes de restaurar `profiles`.
- Para una base local desde cero: aplicar `supabase/tests/local_auth_stub.sql` y las migraciones `0001`–`0013` con `PGOPTIONS="-c check_function_bodies=off"` (ver hallazgo de orden en la sección 8).

## 4. Procedimiento de restauración

### 4.1 Restaurar desde Supabase Dashboard (recomendado para pérdida total o PITR)
1. Confirmar alcance del incidente y avisar a los usuarios afectados (ventana de mantenimiento).
2. En Supabase Dashboard → **Database → Backups**, elegir el backup/PITR más cercano al incidente. Si el plan lo permite, restaurar en un **proyecto nuevo** para no sobrescribir el proyecto compartido.
3. Si se restaura en un proyecto nuevo: aplicar el esquema `barberia` (si no viene en el backup), verificar migraciones (`0001`–`0012`), exponer `barberia` en `db_schemas`, revisar RLS y RPCs.
4. Actualizar en Vercel (Production/Preview) `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY` del proyecto restaurado; redesplegar.
5. Verificar: `npm run check:prod`, login de un usuario `admin`, lectura de datos en Agenda/Clientes/Caja, portal `/reservar/default` y una reserva de prueba en un horario libre.
6. Documentar el incidente, el backup usado y las diferencias de datos en `docs/handoffs/`.

### 4.2 Restaurar con `pg_dump` / `pg_restore` (si hay cadena de conexión)
```bash
# Respaldo (solo esquema barberia + datos; no incluir auth salvo que se restaure el proyecto completo)
pg_dump "$SUPABASE_DB_URL" --schema=barberia --format=custom --file=barberia-$(date +%F).dump
# Restauración en un proyecto/destino de pruebas (limpiar/recrear schema barberia antes)
pg_restore --clean --if-exists --no-owner --role=postgres --schema=barberia -d "$TARGET_DB_URL" barberia-YYYY-MM-DD.dump
```
> No ejecutar `--clean` sobre producción compartida sin aprobación humana y backup verificado. `auth.users` no se incluye en un dump de solo `barberia`.

### 4.3 Restaurar datos desde el respaldo lógico JSON
1. Verificar integridad del archivo: recalcular SHA-256 de `data` y compararlo con `meta.checksum_sha256`; revisar `meta.tables`/`total_rows` (o usar `restore-supabase.mjs` en dry-run).
2. Si el esquema `barberia` no existe, aplicar migraciones `0001`–`0013` en un proyecto de pruebas (con `PGOPTIONS="-c check_function_bodies=off"` en PostgreSQL local; ver sección 8).
3. Restaurar con `node scripts/restore-supabase.mjs <backup.json> --database-url "$TARGET_DB_URL" --apply` o insertar manualmente en orden de dependencias: `organizaciones` → `barberos`, `servicios`, `productos`, `clientes` → `citas`, `pagos`, `ventas` → `venta_items`, `cierres_caja`, `gastos` → `profiles`, `membresias`, `invitaciones`.
4. Para `profiles`, los `id` deben existir en `auth.users`; si se restaura en un proyecto nuevo, crear antes los usuarios en Auth o remapear/omitir perfiles huérfanos.
5. Validar conteos y checksum de datos, ejecutar `npm run check:prod` y pruebas funcionales (login, agenda, reserva pública). En un entorno de pruebas, ejecutar `supabase/tests/rls_isolation.sql` para verificar aislamiento entre organizaciones.

## 5. Prueba de restore (drill)

| Fecha | Qué se probó | Resultado | Evidencia |
|---|---|---|---|
| 2026-12-17 | Respaldo lógico completo de las 14 tablas + verificación de checksum | ✅ 14 tablas, 144 filas, 42 KB, checksum OK | Ejecución local de `npm run backup`; archivo temporal eliminado |
| 2026-12-17 | **Restauración real** del respaldo en PostgreSQL 17 local (cluster temporal, puerto 55432, base `barberia_drill`): stubs Auth + migraciones `0001`–`0013` + `restore-supabase.mjs` dry-run y `--apply --local-auth-stub` | ✅ 14/14 tablas con conteos idénticos al respaldo (144 filas), transacción aplicada sin errores; checksum validado antes de escribir | Dry-run OK; `--apply` OK; verificación de conteos por tabla con `psql`; cluster temporal detenido y eliminado tras el drill |
| 2026-12-17 | Aislamiento multi-tenant/RLS con datos de prueba en el mismo cluster restaurado (`rls_isolation.sql`): 2 orgs, 2 admins, 1 fila por tabla en cada org | ✅ Usuarios A y B ven solo su organización en las 14 tablas; UPDATE/DELETE/INSERT cruzados bloqueados (0 filas / error 42501); UPDATE propio OK | `rls_isolation.sql` → `rls_isolation: OK`; ROLLBACK final sin residuos |
| 2026-12-17 | Unicidad por organización tras migración 0013 | ✅ Mismo teléfono de cliente y misma fecha de cierre permitidos en 2 organizaciones distintas | Inserción de prueba en transacción con ROLLBACK; restricciones `clientes_org_telefono_key` y `cierres_caja_org_fecha_key` verificadas |
| 2026-12-17 | Restauración en proyecto Supabase de pruebas remoto | ⏳ No ejecutada (sin proyecto de pruebas dedicado); el drill local cubre migraciones, restore y RLS sin tocar la producción compartida | Próxima ventana: crear proyecto de pruebas o usar rama Supabase y repetir el procedimiento |

**Criterio de cierre del drill de restore:** restaurar el último respaldo lógico en un entorno de pruebas, comparar conteos por tabla y checksum de datos, verificar RLS, login + `/reservar/default` + `npm run check:prod`, y registrar fecha, duración, incidencias y responsable. Repetir al menos una vez al año o tras cambios de esquema. El drill local del 2026-12-17 cumple el criterio técnico (restore + migraciones + RLS + conteos); la validación en un proyecto Supabase remoto queda como recomendación para la próxima ventana.

## 8. Hallazgos del drill y migración 0013

El drill local destapó dos problemas que no se veían en la operación diaria:
1. **Orden de migraciones en base limpia:** `0005_multi_tenant.sql` crea funciones que referencian `barberia.current_org_id()` antes de definirla; en PostgreSQL local hay que aplicar las migraciones con `check_function_bodies=off` o precrear el helper. En bases existentes no aplica.
2. **RLS y unicidad multi-tenant:** `0009_security_hardening.sql` revocó `EXECUTE` de helpers usados dentro de las políticas RLS para `authenticated`, y `clientes.telefono` / `cierres_caja.fecha` tenían `UNIQUE` global de `0001`. La migración **`0013_fix_rls_helpers_and_tenant_uniques.sql`** (en `web/supabase/migrations/`) re-otorga `EXECUTE` a `authenticated/service_role` (anon sigue revocado), reemplaza ambos `UNIQUE` por compuestos con `organizacion_id` y es idempotente.

**Estado de aplicación:** `0013` fue aplicada y verificada primero en el cluster del drill local y **aplicada en el proyecto Supabase de producción compartida (`uprtvwsmxtrdjnwimiux`) el 2026-12-17** desde SQL Editor con la cuenta del titular, tras respaldo lógico previo (`backups/barberia-backup-2026-12-18T00-51-42.json`, 144 filas, checksum `27e7f18e…a66b9`, ignorado por Git).
- Resultado del editor: `Success. No rows returned`.
- Verificación posterior en producción: `has_function_privilege('authenticated','barberia.current_org_id()','execute') = true`; `has_function_privilege('anon', ...) = false`; restricciones `clientes_org_telefono_key UNIQUE (organizacion_id, telefono)` y `cierres_caja_org_fecha_key UNIQUE (organizacion_id, fecha)` (las globales `clientes_telefono_key` y `cierres_caja_fecha_key` quedaron eliminadas).
- Verificación de app: `npm run check:prod` OK en health/login/privacidad/reservas y `GET /api/reservar/info?slug=default` HTTP 200; health reporta commit `89a56e5`.
- La migración es idempotente; el script del drill y el job `rls` de CI siguen siendo la referencia para futuras réplicas o proyectos de pruebas.

## 6. Plan de recuperación ante incidentes
1. **Detectar:** alerta del workflow `Monitor de producción`, fallo de Vercel, reporte de usuario o error en logs estructurados.
2. **Contener:** si hay compromiso de credenciales, rotar `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` y tokens de Upstash; invalidar sesiones si aplica.
3. **Evaluar:** consultar logs de Vercel y Supabase; determinar si es código, configuración, datos o infraestructura.
4. **Recuperar:** rollback de Vercel/revert si es código; restore de backup o roll-forward SQL si es datos; seguir sección 4.
5. **Verificar:** `npm run check:prod`, axe/E2E, login y reserva de prueba.
6. **Aprender:** registrar postmortem breve en `docs/handoffs/` y actualizar `docs/OPERACION.md` y este documento.

## 7. Verificación periódica
- [ ] Semanal: ejecutar `npm run backup` y almacenar fuera del repositorio (cifrado); rotar copias > 90 días.
- [ ] Antes de cada migración SQL: backup lógico + backup de Supabase, y aprobación humana si es destructiva.
- [ ] Mensual: revisar que el workflow `Monitor de producción` siga activo (GitHub desactiva cron tras 60 días sin actividad) y que las alertas lleguen al responsable.
- [ ] Trimestral: revisar plan Supabase, RPO/RTO, accesos y este documento.
