"use client";

import { useEffect } from "react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("app.global_error", error.digest ?? "sin-digest");
  }, [error]);

  return (
    <html lang="es">
      <body className="u1aj1vb1">
        <main role="main" className="u1x3qoz9">
          <div className="u70e8pt">
            <h1 className="u1nbq6f1">Algo salió mal</h1>
            <p className="ujwfu09">
              La aplicación encontró un error inesperado. Puedes reintentar o recargar la página.
            </p>
            <button
              type="button"
              onClick={() => reset()}
              className="umjik3k"
            >
              Reintentar
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
