# Rendimiento y presupuesto — Barbería El Corte

Medición y presupuesto de rendimiento (Fase 3, 2026-12-17).

## 1. Presupuesto de bundle JS cliente (verificado en CI)
Script: `web/scripts/check-budget.mjs` (`npm run check:budget`, se ejecuta tras `npm run build` en `verify` y en GitHub Actions).

| Ruta | Límite raw | Límite gzip | Medido tras split (raw / gzip) |
|---|---:|---:|---:|
| `/` (login + app shell) | 850 KB | 240 KB | 791 KB / 220 KB |
| `/reservar/[slug]` | 500 KB | 150 KB | 456 KB / 136 KB |
| `/privacidad` | 500 KB | 150 KB | 456 KB / 137 KB |
| `/_not-found` | 500 KB | 150 KB | 448 KB / 134 KB |

> Tamaños en KB binarios (1 KB = 1024 bytes), gzip nivel 9. La fuente es `.next/diagnostics/route-bundle-stats.json` del build de Next.js 16. Si el presupuesto se excede, CI falla; cualquier aumento debe justificarse y reflejarse aquí.

## 2. División de `app-shell.tsx` (Fase 3)
- **Antes:** `web/src/components/app-shell.tsx` ~134 KB / 2.776 líneas; todas las vistas en un solo módulo y cargadas en el primer render de `/`. Primer render de `/`: **831.935 bytes raw** (≈ 812 KB).
- **Después:** 13 vistas movidas a `web/src/components/views/*View.tsx`; Reportes, Análisis, Configuración, Gastos y Liquidación se cargan con `next/dynamic` bajo demanda. `app-shell.tsx` queda en ~73 KB / 1.692 líneas. Primer render de `/`: **810.287 bytes raw** (≈ 791 KB), reducción de ~21,6 KB (-2,6 %) en el primer render; las vistas diferidas se descargan como chunks separados solo al abrirlas.
- **Trabajo futuro:** los modales de creación/edición siguen en `app-shell.tsx` (~73 KB); extraerlos por entidad permitiría reducir más el JS inicial.

## 3. Métricas web de producción
Medición con Playwright + Chromium (viewports 1440×900 y 390×844) sobre `https://barberia-three-sigma.vercel.app` tras el despliegue de Fase 3. Valores de laboratorio (no field data; sin RUM de terceros por privacidad).

| Ruta | TTFB | LCP | CLS | Observaciones |
|---|---:|---:|---:|---|
| `/` (login) | (se registra tras medición) | — | — | — |
| `/privacidad` | — | — | — | — |
| `/reservar/default` | — | — | — | — |

**Objetivos (Core Web Vitals, p75 mobile):** LCP < 2,5 s · CLS < 0,1 · INP < 200 ms · TTFB < 0,8 s. En laboratorio se busca LCP < 2,0 s y CLS < 0,05.

## 4. Otras medidas de rendimiento y resiliencia
- **Cache/estáticos:** `/`, `/privacidad` y `/_not-found` se prerenderizan; API routes y `/reservar/[slug]` son dinámicas.
- **CSP y fuentes:** `next/font` autohospeda Plus Jakarta Sans (`display: swap`), sin conexiones a fuentes de terceros; imágenes solo desde Supabase.
- **Supabase:** timeout de 8 s y reintento solo en GET/HEAD; mutaciones sin reintento para evitar duplicados.
- **Rate limit:** 10 reservas/hora por IP; Upstash compartido si está configurado, fallback local si no.
- **Presupuesto de E2E/axe:** 4 pruebas Playwright con `AxeBuilder` sin violaciones en login, privacidad y flujo de reserva.
