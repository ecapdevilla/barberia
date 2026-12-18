# Decisiones de arquitectura (ADR resumidas) — Barbería El Corte

Registro breve de decisiones vigentes al cierre de Fase 3 (2026-12-17).

## ADR-001 · Esquema aislado `barberia` en proyecto Supabase compartido
- **Contexto:** el proyecto Supabase se comparte con otro sistema (droguería) y la app necesita multi-tenant real.
- **Decisión:** todo el modelo vive en el esquema `barberia`; RLS por `organizacion_id` con helpers `SECURITY DEFINER` y `search_path` fijo. Las operaciones públicas pasan por API routes del servidor con `service_role`; el cliente usa anon key + RLS.
- **Consecuencias:** el aislamiento entre negocios depende de RLS y de las pruebas/consultas por organización; las migraciones son incrementales (`0001`–`0012`) y deben ser expand–contract. El esquema debe estar expuesto en PostgREST (`db_schemas`).

## ADR-002 · Rate limit compartido opcional con fallback en memoria
- **Contexto:** el rate limit en memoria por instancia no coordina réplicas/serverless en Vercel.
- **Decisión:** `web/src/lib/rate-limit.ts` usa Upstash Redis REST (`SET ... EX NX` + `INCR`) si existen `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN`; si falla o no está configurado, cae a memoria local por instancia.
- **Consecuencias:** en producción se recomienda configurar Upstash para un límite global; sin Upstash la protección básica por instancia sigue activa. La clave enviada es `rl:reservar:<ip>` con TTL de 1 hora; no contiene datos personales adicionales.

## ADR-003 · Llamadas a Supabase con timeout y reintento seguro
- **Contexto:** API routes pueden quedar colgadas o fallar por latencia del proveedor.
- **Decisión:** `supabaseFetch` aplica timeout de 8 s (`SUPABASE_TIMEOUT_MS`), reintenta solo métodos idempotentes (GET/HEAD) ante error de red/429/5xx con un reintento por defecto (`SUPABASE_RETRIES`) y nunca reintenta POST/PATCH/DELETE.
- **Consecuencias:** se evitan reservas/cobros duplicados; la latencia máxima de una mutación está acotada por el timeout. Los errores relevantes se registran como JSON estructurado con `logServer` sin datos personales.

## ADR-004 · `app-shell` dividido en vistas por módulo con carga diferida
- **Contexto:** `web/src/components/app-shell.tsx` concentraba ~137 KB y 2.776 líneas; todo el JS de todas las vistas se cargaba al iniciar sesión.
- **Decisión:** las 13 vistas se movieron a `web/src/components/views/*View.tsx` como componentes con props; las vistas pesadas (Reportes, Análisis, Configuración, Gastos, Liquidación) se cargan con `next/dynamic` al abrirse. El contenedor conserva estado, sesión, modales y acciones.
- **Consecuencias:** `app-shell.tsx` baja a ~73 KB / 1.692 líneas; el primer render de `/` reduce su JS y las vistas diferidas se descargan bajo demanda. El presupuesto de bundle se verifica en CI (`npm run check:budget`).
- **Actualización post-v1.0.0 (iteraciones 6–7):** los **13/13 modales** se extrajeron a `web/src/components/modals/` (Cita, CitaDetail, WalkIn, Barbero, Gasto, Org, Cliente, Servicio, Producto, Venta, Pago, CierreCaja, CreateUser) y se cargan con `next/dynamic` solo al abrirse; `app-shell.tsx` queda en **29,1 KB / 682 líneas** y el JS de primer render de `/` baja de 804 a **770 KB raw** (219 KB gzip). `app-shell` conserva estado, sesión, sidebar, topbar y acciones.

## ADR-005 · Seguridad y privacidad verificables en CI
- **Contexto:** la app maneja datos personales y credenciales de servicio.
- **Decisión:** CI ejecuta lint, tipos, escaneo de secretos, `npm audit --omit=dev`, SBOM CycloneDX, tests, build, presupuesto de bundle y E2E con axe; CodeQL (SAST) se ejecuta en push/PR/semanal; el monitor programado verifica disponibilidad, `/api/health` y cabeceras cada 30 minutos.
- **Consecuencias:** regresiones de seguridad/rendimiento quedan bloqueadas antes de merge; los hallazgos de CodeQL se revisan en la pestaña Security del repositorio. El monitoreo depende de GitHub Actions (documentado en `docs/OPERACION.md`).

## ADR-006 · CSP con nonce por petición en `proxy.ts`
- **Contexto:** la CSP inicial usaba `'unsafe-inline'` en `script-src`, lo que reduce la protección frente a XSS. Next.js solo aplica nonces a sus scripts si la página se renderiza dinámicamente y la CSP viaja en la petición.
- **Decisión:** `web/src/proxy.ts` genera un nonce único por petición, lo envía en la cabecera `Content-Security-Policy` de la petición y de la respuesta, y emite `script-src 'self' 'nonce-…' 'strict-dynamic'` (con `'unsafe-eval'` y WebSocket local solo en desarrollo). Para estilos emite `style-src 'self'` estricto: los 363 estilos estáticos pasaron a clases en `web/src/app/migrated.css` y los 45 dinámicos a clases + refs con CSSOM (`ColorAvatar`, AgendaView, ReportesView, AnalisisView, estados); no hay atributos `style` inline. Las páginas `/`, `/privacidad` y `not-found.tsx` usan `await connection()`; todas las rutas son dinámicas. `next.config.mjs` emite las cabeceras estáticas (incluidas `COOP`/`CORP: same-origin` y `X-Permitted-Cross-Domain-Policies: none`).
- **Consecuencias:** no hay `'unsafe-inline'` en `script-src` ni en `style-src`, ni `style-src-attr`, verificado en local/producción con 2 pruebas unitarias de proxy, E2E (incluye enforcement que bloquea script inline, `onerror` y `style="..."`) y `check-production.mjs` (monitor cada 30 min) con validadores cubiertos por 4 pruebas unitarias. `next.config.mjs` añade `COOP: same-origin`, `CORP: same-origin` y `X-Permitted-Cross-Domain-Policies: none`; `check:prod` exige todas las cabeceras y HSTS. Se pierde la optimización estática de `/` y `/privacidad`, pero la medición de producción tras el cambio no mostró degradación (TTFB 280–480 ms, LCP 836–2080 ms, CLS ≤0,0012).
