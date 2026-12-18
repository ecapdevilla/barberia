import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

function buildCsp(nonce: string) {
  const isDev = process.env.NODE_ENV !== "production";
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    // Sin 'unsafe-inline' para hojas/etiquetas <style>: los estilos van por CSS self.
    // React/Next usan atributos style="..." inline; se permite solo en style-src-attr.
    "style-src 'self'",
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' data: blob: https://*.supabase.co",
    "font-src 'self' data:",
    isDev
      ? "connect-src 'self' https://*.supabase.co wss://*.supabase.co ws://localhost:* http://localhost:*"
      : "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
    "frame-ancestors 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}

// Subdominios: acme.barberia.com -> cookie org_slug=acme
// El app resuelve el slug a organizacion despues del login.
// Además genera un nonce CSP por petición para los scripts de Next.js.
export function proxy(req: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = buildCsp(nonce);
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const res = NextResponse.next({ request: { headers: requestHeaders } });
  res.headers.set("Content-Security-Policy", csp);

  const isApi = req.nextUrl.pathname.startsWith("/api/");
  if (!isApi) {
    const host = req.headers.get("host") || "";
    // Extraer subdominio (ignorar www, app, localhost, vercel preview)
    const parts = host.split(".");
    let subdomain: string | null = null;
    if (parts.length >= 3 && !host.includes("localhost") && !host.includes("vercel.app")) {
      const first = parts[0].toLowerCase();
      if (first && first !== "www" && first !== "app" && first !== "api") {
        subdomain = first;
      }
    }

    if (subdomain) {
      res.cookies.set("org_slug", subdomain, {
        path: "/",
        httpOnly: false,
        sameSite: "lax",
        maxAge: 60 * 60 * 24 * 7,
      });
    } else {
      // limpiar si no hay subdominio
      res.cookies.delete("org_slug");
    }
  }
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
