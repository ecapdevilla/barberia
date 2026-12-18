import Link from "next/link";
import { connection } from "next/server";

export default async function NotFound() {
  // Necesario para CSP con nonce por petición (renderizado dinámico).
  await connection();
  return (
    <main
      role="main"
      className="u1y642y2"
    >
      <div>
        <h1 className="u1dopo8r">Página no encontrada</h1>
        <p className="uwhmu1u">La dirección que buscas no existe o fue movida.</p>
        <Link href="/" className="udjpezx">
          Volver al inicio
        </Link>
      </div>
    </main>
  );
}
