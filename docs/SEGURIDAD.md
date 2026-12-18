# Revisión de seguridad y modelo de amenazas — Barbería El Corte

Revisión interna (preparación de pentest) al cierre de la iteración 8, 2026-12-17. Complementa `docs/AUDITORIA_PLAYBOOK.md`, `docs/OPERACION.md` y `docs/BACKUPS_Y_RECUPERACION.md`.

## 1. Activos y actores
- **Activos:** datos de clientes (nombre, teléfono, notas, citas, pagos), datos del personal (perfil, rol, membresía), configuración de organizaciones, sesiones Supabase Auth, secretos de servidor (`SUPABASE_SERVICE_ROLE_KEY`, tokens de Upstash), disponibilidad del portal de reservas.
- **Actores:** visitante anónimo (portal público), usuario autenticado `barbero`/`admin`, usuario `master`, atacante externo, proveedores (Supabase, Vercel, Upstash).

## 2. Superficie de ataque
| Superficie | Riesgo principal | Controles |
|---|---|---|
| `/api/reservar*` (público) | Spam/abuso, inyección, cruce entre organizaciones, enumeración de datos | Validación de slug/UUID/fecha/hora/teléfono/nombre; rate limit 10/h por IP (Upstash + fallback); consultas filtradas por `organizacion_id`; errores genéricos; timeout 8 s; logs sin PII |
| `/api/admin/create-user` | Escalada de privilegios, creación masiva de cuentas, fuga de service key | JWT Bearer verificado con `getUser()`; perfil activo con `master === true`; service role solo en servidor; validación de email/contraseña/barbero de la misma org; errores acotados |
| `/reservar/[slug]` | XSS/inyección en datos de organización, abuso de API | React escapa por defecto; CSP con nonce + `strict-dynamic`; API con validación y rate limit |
| Panel autenticado | Acceso cruzado entre organizaciones, acciones no autorizadas | RLS en 14 tablas (`rls_isolation.sql` en CI); helpers `SECURITY DEFINER` con `search_path` fijo; RPCs con comprobaciones de rol/org; trigger `trg_profiles_guard` |
| Supabase Auth | Fuerza bruta, sesiones robadas, cuentas inactivas | Políticas de contraseña de Supabase; perfil `activo` obligatorio; `master` restringido; logout limpia sesión; RLS incluso con sesión válida |
| Cadena de suministro / CI | Dependencias vulnerables, secretos en commits, código inseguro | `npm audit`, SBOM, CodeQL, escaneo de secretos, Dependabot, `npm ci`, rama `main` con CI obligatorio |
| Respaldos | Fuga de datos personales | `backups/` ignorado por Git; archivo con permisos `0600`; recomendación de cifrado y retención; no se suben a Git |

## 3. Mapeo OWASP Top 10 (2021)
| Riesgo | Estado | Evidencia / mitigación |
|---|---|---|
| A01 Control de acceso roto | Mitigado | RLS por org + pruebas SQL en CI; RPCs y API admin validan rol/org; portal público solo crea reservas con service role y no expone listados |
| A02 Fallos criptográficos | Mitigado | HTTPS/HSTS Vercel; claves Supabase gestionadas; sin criptografía propia; secretos fuera del repo |
| A03 Inyección | Mitigado | Consultas parametrizadas (PostgREST/Supabase); validación estricta de entradas; sin SQL dinámico en la app |
| A04 Diseño inseguro | Mitigado | Separación cliente/servidor; service key solo servidor; rate limit; RLS; ADR documentados |
| A05 Configuración incorrecta | Mitigado | CSP con nonce, `style-src 'self'` estricto (sin inline), `frame-ancestors 'self'`, `object-src 'none'`, `nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`, `COOP`/`CORP: same-origin`, `X-Permitted-Cross-Domain-Policies: none`; HSTS de Vercel; sin `x-powered-by`; `.env*` ignorado; verificación continua con `check:prod` |
| A06 Componentes vulnerables | Mitigado | `npm audit --omit=dev` en CI (0 altas), SBOM CycloneDX, Dependabot semanal, CodeQL |
| A07 Fallos de identificación/autenticación | Mitigado | Supabase Auth; perfil activo; sin login propio; sesiones persistidas por SDK; pendiente política MFA del proveedor |
| A08 Fallos de integridad de datos/software | Mitigado | `npm ci` con lockfile; SBOM; CodeQL; revisión de PRs; Dependabot; sin scripts postinstall propios |
| A09 Fallos de registro y monitoreo | Mitigado | Logs JSON estructurados sin PII; monitor de producción cada 30 min; alertas por fallo de workflow; `/api/health` |
| A10 SSRF | Mitigado | No hay fetch de URLs controladas por usuario; destinos Supabase fijos por configuración |

## 4. CSP y excepciones
- `script-src 'self' 'nonce-…' 'strict-dynamic'` en producción (nonce único por petición generado en `proxy.ts`); `'unsafe-eval'` y WebSocket local solo en desarrollo.
- `style-src 'self'` estricto, sin `'unsafe-inline'` ni `style-src-attr`: 363 estilos estáticos viven en `web/src/app/migrated.css` y 45 dinámicos se aplican por CSSOM/refs (`ColorAvatar`, Agenda, Reportes, Análisis, estados); 0 atributos `style` en TSX y en HTML SSR.
- `connect-src`/`img-src` limitados a self + `*.supabase.co`; `frame-ancestors 'self'`; `object-src 'none'`; `base-uri 'self'`; `form-action 'self'`; `upgrade-insecure-requests` en producción.
- Cabeceras adicionales en `next.config.mjs`: `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin`, `X-Permitted-Cross-Domain-Policies: none`; HSTS lo añade Vercel. `check:prod` (monitor cada 30 min) falla si alguna falta o si el HTML contiene `style="`/`<style>`.
- Las páginas son dinámicas para permitir el nonce; el impacto medido en rendimiento es aceptable (`docs/RENDIMIENTO.md`).

## 5. Gestión de secretos y accesos
- `SUPABASE_SERVICE_ROLE_KEY` solo en API routes del servidor (servidor Vercel); nunca con prefijo `NEXT_PUBLIC_`.
- `KV_REST_API_URL`/`KV_REST_API_TOKEN` inyectadas por la integración Upstash (Sensitive en Vercel); alias `UPSTASH_REDIS_REST_*` soportados.
- Rotación recomendada: inmediata si hay sospecha de fuga; trimestral para tokens de Upstash/Vercel; revocar usuarios inactivos y revisar `membresias`/`profiles` trimestralmente.
- `.env.local` local ignorado por Git; no se imprimen valores en logs ni documentación.

## 6. Registro, monitoreo y respuesta
- Eventos de log: `reserva.rate_limited`, `reserva.organizacion_fallida`, `reserva.cliente_fallido`, `reserva.cita_fallida`, `admin.config_incompleta`, `admin.usuario_no_creado`, `admin.perfil_fallido` (JSON de una línea, sin secretos/PII).
- Alertas: fallo del workflow `Monitor de producción` (cada 30 min) notifica al responsable; revisar Security → Code scanning para CodeQL.
- Incidentes: contener (rotar llaves/sesiones), evaluar (logs Vercel/Supabase), recuperar (rollback de código o restore de datos), verificar (`check:prod`, E2E, RLS) y documentar postmortem en `docs/handoffs/`.
- Backup previo a cambios de datos: `cd web && npm run backup`; restore solo con aprobación humana y destino verificado (`docs/BACKUPS_Y_RECUPERACION.md`).

## 7. Checklist previo a pentest / revisión manual
- [ ] Confirmar alcance, ventana y contacto en `SECURITY.md`.
- [ ] Crear usuario(s) de prueba en un proyecto Supabase de pruebas (no usar datos reales de clientes).
- [ ] Verificar MFA/2FA en cuentas de Supabase, Vercel, GitHub, Upstash y correo del responsable.
- [ ] Revisar que `backups/` y `.env.local` sigan fuera de Git (`git check-ignore`).
- [ ] Revisar hallazgos abiertos de CodeQL/Dependabot (`gh api .../code-scanning/alerts?state=open`, `gh pr list`).
- [ ] Ejecutar `npm run verify`, `npm run test:e2e` y `npm run test:e2e:prod` antes de la ventana; confirmar que el E2E de enforcement CSP (script inline, `onerror` y `style="..."`) siga en verde.
- [ ] Definir criterio de parada y plan de rollback (Vercel Promote/Rollback + restore).

## 8. Riesgos residuales aceptados
- CSS migrado con `!important` en `migrated.css` (deuda de mantenibilidad, sin impacto de seguridad).
- Sin MFA obligatorio a nivel de aplicación (depende de la configuración de Supabase Auth/cuentas del personal).
- Monitor basado en GitHub Actions (puede retrasarse; sin SLA de terceros).
- Sin pruebas de carga formales ni pentest externo a la fecha.
- Dependencias mayores (Next/React/Supabase) requieren ventana de actualización planificada.
