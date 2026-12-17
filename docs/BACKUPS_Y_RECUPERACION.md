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
1. Verificar integridad del archivo: recalcular SHA-256 de `data` y compararlo con `meta.checksum_sha256`; revisar `meta.tables`/`total_rows`.
2. Si el esquema `barberia` no existe, aplicar migraciones `0001`–`0012` en un proyecto de pruebas.
3. Insertar/actualizar en orden de dependencias: `organizaciones` → `barberos`, `servicios`, `productos`, `clientes` → `citas`, `pagos`, `ventas` → `venta_items`, `cierres_caja`, `gastos` → `profiles`, `membresias`, `invitaciones`.
4. Para `profiles`, los `id` deben existir en `auth.users`; si se restaura en un proyecto nuevo, crear antes los usuarios en Auth o remapear/omitir perfiles huérfanos.
5. Validar conteos y checksum de datos, ejecutar `npm run check:prod` y pruebas funcionales (login, agenda, reserva pública).

## 5. Prueba de restore (drill)

| Fecha | Qué se probó | Resultado | Evidencia |
|---|---|---|---|
| 2026-12-17 | Respaldo lógico completo de las 14 tablas + verificación de checksum | ✅ 14 tablas, 144 filas, 42 KB, checksum OK | Ejecución local de `npm run backup`; archivo temporal eliminado |
| Pendiente (F4 / ventana acordada) | Restauración real del respaldo en un proyecto/esquema de pruebas | ⏳ Pendiente de credenciales de proyecto de pruebas o aprobación humana | No se restaura sobre producción compartida |

**Criterio de cierre del drill de restore:** restaurar el último respaldo lógico en un entorno de pruebas, comparar conteos por tabla y checksum de datos, verificar login + `/reservar/default` + `npm run check:prod`, y registrar fecha, duración, incidencias y responsable. Repetir al menos una vez al año o tras cambios de esquema.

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
