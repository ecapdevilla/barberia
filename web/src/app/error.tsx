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
      className="u1y642y2"
    >
      <div className="u70e8pt">
        <div
          aria-hidden="true"
          className="u9m5wfd"
        >
          ⚠️
        </div>
        <h1 className="u1nbq6f1">Algo salió mal</h1>
        <p className="u1rnmhkv">
          Ocurrió un error inesperado en la aplicación. Puedes reintentar o volver al inicio.
        </p>
        <div className="uj20ivx">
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
