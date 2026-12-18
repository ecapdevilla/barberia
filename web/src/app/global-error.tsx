"use client";

import { useEffect } from "react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("app.global_error", error.digest ?? "sin-digest");
  }, [error]);

  return (
    <html lang="es">
      <body style={{ margin: 0, background: "#08080d", color: "#f1f5f9", fontFamily: "system-ui, sans-serif" }}>
        <main role="main" style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, textAlign: "center" }}>
          <div style={{ maxWidth: 440 }}>
            <h1 style={{ fontSize: 26, fontWeight: 800, marginBottom: 8 }}>Algo salió mal</h1>
            <p style={{ color: "#94a3b8", marginBottom: 20 }}>
              La aplicación encontró un error inesperado. Puedes reintentar o recargar la página.
            </p>
            <button
              type="button"
              onClick={() => reset()}
              style={{ padding: "10px 16px", borderRadius: 10, border: "none", cursor: "pointer", background: "#8b5cf6", color: "#000", fontWeight: 700 }}
            >
              Reintentar
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
