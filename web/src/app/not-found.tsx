import Link from "next/link";
import { connection } from "next/server";

export default async function NotFound() {
  // Necesario para CSP con nonce por petición (renderizado dinámico).
  await connection();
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
      <div>
        <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 8 }}>Página no encontrada</h1>
        <p style={{ color: "var(--text-2)", marginBottom: 18 }}>La dirección que buscas no existe o fue movida.</p>
        <Link href="/" style={{ color: "#c4b5fd", fontWeight: 700, textDecoration: "underline" }}>
          Volver al inicio
        </Link>
      </div>
    </main>
  );
}
