"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Solo el digest (sin mensaje ni datos del usuario) para no filtrar información sensible.
    console.error("app.error", error.digest ?? "sin-digest");
  }, [error]);

  return (
    <main
      role="main"
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        background: "var(--bg)",
        color: "var(--text)",
        padding: 24,
        textAlign: "center",
      }}
    >
      <div style={{ maxWidth: 440 }}>
        <div
          aria-hidden="true"
          style={{
            width: 56,
            height: 56,
            margin: "0 auto 16px",
            borderRadius: 16,
            display: "grid",
            placeItems: "center",
            background: "linear-gradient(135deg,#f59e0b,#ef4444)",
            fontSize: 26,
          }}
        >
          ⚠️
        </div>
        <h1 style={{ fontSize: 26, fontWeight: 800, marginBottom: 8 }}>Algo salió mal</h1>
        <p style={{ color: "var(--text-2)", marginBottom: 20 }}>
          Ocurrió un error inesperado en la aplicación. Puedes reintentar o volver al inicio.
        </p>
        <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
          <button type="button" className="btn btn-primary" onClick={() => reset()}>
            Reintentar
          </button>
          <Link className="btn btn-ghost" href="/">
            Volver al inicio
          </Link>
        </div>
      </div>
    </main>
  );
}
