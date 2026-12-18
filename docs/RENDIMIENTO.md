# Rendimiento y presupuesto — Barbería El Corte

Medición y presupuesto de rendimiento (Fase 3, 2026-12-17).

## 1. Presupuesto de bundle JS cliente (verificado en CI)
Script: `web/scripts/check-budget.mjs` (`npm run check:budget`, se ejecuta tras `npm run build` en `verify` y en GitHub Actions).

| Ruta | Límite raw | Límite gzip | Medido tras Fase 3 (raw / gzip) |
|---|---:|---:|---:|
| `/` (login + app shell) | 850 KB | 240 KB | 796 KB / 221 KB |
| `/reservar/[slug]` | 500 KB | 150 KB | 458 KB / 137 KB |
| `/privacidad` | 500 KB | 150 KB | 456 KB / 137 KB |
| `/_not-found` | 500 KB | 150 KB | 448 KB / 134 KB |

> Tamaños en KB binarios (1 KB = 1024 bytes), gzip nivel 9. La fuente es `.next/diagnostics/route-bundle-stats.json` del build de Next.js 16. Última medición tras la iteración post-v1.0.0 (helper `contrastTextColor`, ajustes de accesibilidad y extracción de modales: `/` 796 KB raw / 221 KB gzip). La extracción de 10 modales a `components/modals/` reduce el código fuente de `app-shell.tsx` a ~41 KB / 947 líneas (mantenibilidad); al seguir importados estáticamente, el JS de primer render no baja todavía. Si el presupuesto se excede, CI falla; cualquier aumento debe justificarse y reflejarse aquí.

## 2. División de `app-shell.tsx` (Fase 3)
- **Antes:** `web/src/components/app-shell.tsx` ~134 KB / 2.776 líneas; todas las vistas en un solo módulo y cargadas en el primer render de `/`. Primer render de `/`: **831.935 bytes raw** (≈ 812 KB).
- **Después:** 13 vistas movidas a `web/src/components/views/*View.tsx`; Reportes, Análisis, Configuración, Gastos y Liquidación se cargan con `next/dynamic` bajo demanda. `app-shell.tsx` queda en ~73 KB / 1.692 líneas. Primer render de `/`: **810.287 bytes raw** (≈ 791 KB), reducción de ~21,6 KB (-2,6 %) en el primer render; las vistas diferidas se descargan como chunks separados solo al abrirlas.
- **Trabajo futuro:** los modales de creación/edición siguen en `app-shell.tsx` (~73 KB); extraerlos por entidad permitiría reducir más el JS inicial.

## 3. Métricas web de producción
Medición con Playwright + Chromium sobre `https://barberia-three-sigma.vercel.app` el 2026-12-17 tras el despliegue de `dd5f355`. Viewports: desktop 1440×900 y mobile 390×844 (emulación táctil). Valores de laboratorio (una corrida; no hay RUM de terceros por privacidad).

| Ruta | Perfil | TTFB | FCP | LCP | CLS |
|---|---|---:|---:|---:|---:|
| `/` (login) | Desktop | 564 ms | 976 ms | 1376 ms | 0 |
| `/` (login) | Mobile | 392 ms | 872 ms | 1288 ms | 0 |
| `/privacidad` | Desktop | 538 ms | 832 ms | 832 ms | 0 |
| `/privacidad` | Mobile | 608 ms | 980 ms | 980 ms | 0 |
| `/reservar/default` | Desktop | 538 ms | 1428 ms | 2312 ms | 0,0012 |
| `/reservar/default` | Mobile | 486 ms | 1060 ms | 1760 ms | 0,0053 |

**Corrección de CLS en el portal de reservas:** la medición previa (commit `5c75de2`) dio CLS **0,3131 mobile** y **0,0726 desktop** porque la pantalla “Cargando...” se centraba y luego el formulario aparecía arriba. En `dd5f355` se reemplazó por un skeleton alineado arriba con la misma estructura del formulario; el CLS bajó a **0,0053 mobile** y **0,0012 desktop**, y LCP quedó en 1,76 s mobile / 2,31 s desktop.

**Objetivos (Core Web Vitals, p75 mobile):** LCP < 2,5 s · CLS < 0,1 · INP < 200 ms · TTFB < 0,8 s. En laboratorio se busca LCP < 2,0 s y CLS < 0,05; `/reservar/default` desktop (2,31 s) queda dentro del objetivo de campo (< 2,5 s) pero por encima del objetivo de laboratorio, condicionado por la latencia de la API de disponibilidad.

## 4. Otras medidas de rendimiento y resiliencia
- **Cache/estáticos:** `/`, `/privacidad` y `/_not-found` se prerenderizan; API routes y `/reservar/[slug]` son dinámicas.
- **CSP y fuentes:** `next/font` autohospeda Plus Jakarta Sans (`display: swap`), sin conexiones a fuentes de terceros; imágenes solo desde Supabase.
- **Supabase:** timeout de 8 s y reintento solo en GET/HEAD; mutaciones sin reintento para evitar duplicados.
- **Rate limit:** 10 reservas/hora por IP; Upstash compartido si está configurado, fallback local si no.
- **Presupuesto de E2E/axe:** 4 pruebas Playwright con `AxeBuilder` sin violaciones en login, privacidad y flujo de reserva.
