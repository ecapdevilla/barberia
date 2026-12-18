import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";

export const metadata: Metadata = {
  title: "Política de privacidad | Barbería El Corte",
  description: "Política de privacidad del sistema de gestión y portal de reservas de Barbería El Corte: datos tratados, finalidad, base, seguridad y derechos.",
};

export default async function PrivacidadPage() {
  // Necesario para CSP con nonce por petición (renderizado dinámico).
  await connection();
  return (
    <main className="utrjfil">
      <div className="umgzq6a">
        <div className="u1bfk5t8">
          <Link href="/" className="u1hw6qry">
            ← Volver al inicio
          </Link>
          <span className="u1569ln5">Actualizada: 17 de diciembre de 2026</span>
        </div>

        <h1 className="u1sbna7n">Política de privacidad</h1>
        <p className="privacy-p privacy-intro">
          Cómo se tratan los datos personales en el sistema de gestión y en el portal público de reservas de Barbería El Corte.
        </p>

        <section className="privacy-card">
          <h2 className="privacy-h2">1. Responsable del tratamiento</h2>
          <p className="privacy-p">
            Barbería El Corte, a través de su sistema de gestión y reservas en línea. Para consultas sobre tus datos puedes escribir al
            correo de contacto publicado en la barbería o usar los canales de atención del establecimiento.
          </p>
        </section>

        <section className="privacy-card">
          <h2 className="privacy-h2">2. Datos que se recolectan</h2>
          <ul className="privacy-p privacy-list">
            <li>Del personal autorizado: correo electrónico, nombre, rol, organización y registros de acceso (autenticación).</li>
            <li>De clientes y reservas: nombre, teléfono, notas, historial de citas, servicios, barbero asignado y pagos registrados.</li>
            <li>Datos técnicos de seguridad: dirección IP y registros mínimos usados para limitar abusos en el portal público de reservas.</li>
          </ul>
        </section>

        <section className="privacy-card">
          <h2 className="privacy-h2">3. Finalidad y base</h2>
          <p className="privacy-p">
            Los datos se usan para agendar y gestionar citas, prestar el servicio, llevar el control de ventas, caja e inventario y
            proteger el sistema contra accesos no autorizados. La base del tratamiento es la relación comercial y el consentimiento del
            usuario al registrar una reserva o utilizar el sistema.
          </p>
        </section>

        <section className="privacy-card">
          <h2 className="privacy-h2">4. Seguridad y alojamiento</h2>
          <p className="privacy-p">
            La información se almacena en una base de datos PostgreSQL gestionada en Supabase con Row Level Security (RLS) por organización.
            Las llaves sensibles se usan únicamente en el servidor y nunca se exponen en el navegador. La aplicación se aloja en Vercel con
            conexiones cifradas HTTPS.
          </p>
        </section>

        <section className="privacy-card">
          <h2 className="privacy-h2">5. Conservación y derechos</h2>
          <p className="privacy-p">
            Los datos se conservan mientras exista la relación comercial o sean necesarios para fines contables y de ley. Puedes solicitar
            actualización, corrección o eliminación de tus datos acercándote al establecimiento o usando sus canales de contacto.
          </p>
          <p className="privacy-p privacy-note">
            Esta política se actualizará si el sistema incorpora nuevos servicios o proveedores que traten datos personales.
          </p>
        </section>

        <p className="privacy-p privacy-footer">
          <Link href="/" className="u13ulz2k">Ir al inicio</Link>
        </p>
      </div>
    </main>
  );
}
