# Rendimiento y presupuesto — Barbería El Corte

Medición y presupuesto de rendimiento (Fase 3, 2026-12-17).

## 1. Presupuesto de bundle JS cliente (verificado en CI)
Script: `web/scripts/check-budget.mjs` (`npm run check:budget`, se ejecuta tras `npm run build` en `verify` y en GitHub Actions).

| Ruta | Límite raw | Límite gzip | Medido tras Fase 3 (raw / gzip) |
|---|---:|---:|---:|
| `/` (login + app shell) | 850 KB | 240 KB | 777 KB / 223 KB |
| `/reservar/[slug]` | 500 KB | 150 KB | 472 KB / 143 KB |
| `/privacidad` | 500 KB | 150 KB | 465 KB / 141 KB |
| `/_not-found` | 500 KB | 150 KB | 465 KB / 141 KB |

> Tamaños en KB binarios (1 KB = 1024 bytes), gzip nivel 9. La fuente es `.next/diagnostics/route-bundle-stats.json` del build de Next.js 16. Última medición tras la iteración 11 (13 vistas y 13 modales con `next/dynamic`, CSP con nonce, error boundaries, estilos inline migrados a CSS/CSSOM y `ModalDialog` accesible: `/` **777 KB raw / 223 KB gzip**, dentro del límite 850/240). Los estilos estáticos pasaron a `web/src/app/migrated.css` (~35 KB, 363 clases) y los dinámicos a CSSOM/refs. La extracción de los 13 modales a `components/modals/` y su carga con `next/dynamic` reduce el código fuente de `app-shell.tsx` a 29,1 KB / 682 líneas y el JS de primer render en ~34 KB raw. Si el presupuesto se excede, CI falla; cualquier aumento debe justificarse y reflejarse aquí.

## 2. División de `app-shell.tsx` (Fase 3)
- **Antes:** `web/src/components/app-shell.tsx` ~134 KB / 2.776 líneas; todas las vistas en un solo módulo y cargadas en el primer render de `/`. Primer render de `/`: **831.935 bytes raw** (≈ 812 KB).
- **Después:** 13 vistas movidas a `web/src/components/views/*View.tsx`; Reportes, Análisis, Configuración, Gastos y Liquidación se cargan con `next/dynamic` bajo demanda. Además, en las iteraciones post-v1.0.0 se extrajeron **13/13 modales** a `web/src/components/modals/`, dejando `app-shell.tsx` en **29,1 KB / 682 líneas**. Primer render de `/`: **810.287 bytes raw** (≈ 791 KB) tras el split inicial, reducción de ~21,6 KB (-2,6 %); las vistas diferidas se descargan como chunks separados solo al abrirlas.
- **Modales:** los 13 modales están modularizados y se cargan con `next/dynamic` al abrirse; los chunks de cada modal se descargan bajo demanda.

## 3. Métricas web de producción
Medición con Playwright + Chromium sobre `https://barberia-three-sigma.vercel.app` el 2026-12-17 tras el despliegue de `3993717` (CSP con nonce y renderizado dinámico). Viewports: desktop 1440×900 y mobile 390×844 (emulación táctil). Valores de laboratorio (una corrida; no hay RUM de terceros por privacidad).

| Ruta | Perfil | TTFB | FCP | LCP | CLS |
|---|---|---:|---:|---:|---:|
| `/` (login) | Desktop | 280 ms | 664 ms | 928 ms | 0 |
| `/` (login) | Mobile | 294 ms | 608 ms | 908 ms | 0 |
| `/privacidad` | Desktop | 480 ms | 968 ms | 968 ms | 0 |
| `/privacidad` | Mobile | 356 ms | 836 ms | 836 ms | 0 |
| `/reservar/default` | Desktop | 293 ms | 528 ms | 2080 ms | 0,0012 |
| `/reservar/default` | Mobile | 310 ms | 752 ms | 1084 ms | 0,0012 |

**Notas:** el CLS del portal se corrigió con un skeleton en `dd5f355` (venía de 0,3131 mobile / 0,0726 desktop). En la iteración 5 las páginas pasaron a renderizado dinámico para poder aplicar el nonce CSP por petición; la medición de producción no mostró degradación (TTFB 280–480 ms, LCP 836–2080 ms). El LCP desktop de `/reservar/default` (2,08 s) sigue por encima del objetivo de laboratorio (2,0 s) aunque dentro del objetivo de campo (< 2,5 s).

**Objetivos (Core Web Vitals, p75 mobile):** LCP < 2,5 s · CLS < 0,1 · INP < 200 ms · TTFB < 0,8 s. En laboratorio se busca LCP < 2,0 s y CLS < 0,05; `/reservar/default` desktop (2,08 s) queda dentro del objetivo de campo (< 2,5 s) y cerca del objetivo de laboratorio, condicionado por la latencia de la API de disponibilidad.

## 4. Otras medidas de rendimiento y resiliencia
- **Cache/estáticos:** `/`, `/privacidad` y `/_not-found` se prerenderizan; API routes y `/reservar/[slug]` son dinámicas.
- **CSP y fuentes:** CSP con nonce por petición + `strict-dynamic` en scripts y `style-src 'self'` estricto (`proxy.ts`); `next/font` autohospeda Plus Jakarta Sans (`display: swap`), sin conexiones a fuentes de terceros; imágenes solo desde Supabase.
- **Supabase:** timeout de 8 s y reintento solo en GET/HEAD; mutaciones sin reintento para evitar duplicados.
- **Rate limit:** 10 reservas/hora por IP; Upstash compartido si está configurado, fallback local si no.
- **Presupuesto de E2E/axe:** 4 pruebas Playwright con `AxeBuilder` sin violaciones en login, privacidad y flujo de reserva.
