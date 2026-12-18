# Política de seguridad — Barbería El Corte

## Reporte de vulnerabilidades
Si encuentras una vulnerabilidad en https://barberia-three-sigma.vercel.app o en el repositorio `ecapdevilla/barberia`, escríbeme a **estiben.capdevilla@gmail.com** con:
- descripción del problema y posible impacto,
- pasos de reproducción (sin incluir datos personales de terceros ni secretos),
- alcance afectado (URL, endpoint, versión/commit si la conoces).

No publiques detalles explotables ni accedas a datos de otras organizaciones antes de que se corrija. Confirmaré recepción en un máximo de 72 h y coordinaré la corrección y divulgación responsable.

## Alcance
- Aplicación Next.js (`web/`) desplegada en Vercel y API routes propias (`/api/*`).
- Esquema Supabase `barberia` (RLS, RPCs y migraciones en `web/supabase/migrations/`).
- Quedan fuera de alcance: ingeniería social, denegación de servicio volumétrica, pruebas sobre cuentas de terceros y ataques físicos.

## Prácticas de seguridad vigentes
- **Secretos:** `SUPABASE_SERVICE_ROLE_KEY` solo en servidor; `.env*` ignorado por Git; escaneo de secretos en CI y en `npm run verify`.
- **Autenticación/autorización:** Supabase Auth + perfiles por rol; RLS por `organizacion_id` probada en CI con PostgreSQL 17; creación de usuarios solo para `master` vía JWT + service role en servidor.
- **Cabeceras:** CSP con nonce por petición y `strict-dynamic` en scripts y `style-src 'self'` estricto (`proxy.ts`; sin estilos inline), `frame-ancestors 'self'`, `object-src 'none'`, HSTS de Vercel, `nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin` y `X-Permitted-Cross-Domain-Policies: none`; el monitor de producción valida CSP estricta, ausencia de estilos inline y todas las cabeceras.
- **Resiliencia:** rate limit compartido con Upstash Redis + fallback; timeouts y reintentos seguros solo en lecturas; logs JSON sin datos personales.
- **Cadena de suministro:** CI con `npm audit --omit=dev --audit-level=high`, SBOM CycloneDX, CodeQL (`security-extended`) y Dependabot semanal.
- **Recuperación:** backups con checksum, restore probado en drill local y RPO/RTO en `docs/BACKUPS_Y_RECUPERACION.md`.

## Recursos
- Revisión de seguridad y modelo de amenazas: `docs/SEGURIDAD.md`.
- Operación e incidentes: `docs/OPERACION.md`.
- Privacidad: `docs/PRIVACIDAD.md` y `/privacidad`.

## Divulgación
Se solicita divulgación coordinada hasta que exista una corrección disponible. No se ofrece recompensa económica. Los reportes válidos se reconocen en el changelog si el reportero lo autoriza.
