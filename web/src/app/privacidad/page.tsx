import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";

export const metadata: Metadata = {
  title: "Política de privacidad | Barbería El Corte",
  description: "Política de privacidad del sistema de gestión y portal de reservas de Barbería El Corte: datos tratados, finalidad, base, seguridad y derechos.",
};

const card: React.CSSProperties = {
  background: "var(--surface)",
  border: "1px solid var(--border)",
  borderRadius: 16,
  padding: "22px 24px",
  marginBottom: 14,
};

const h2: React.CSSProperties = { fontSize: 16, fontWeight: 800, marginBottom: 8, color: "var(--text)" };
const p: React.CSSProperties = { fontSize: 13.5, lineHeight: 1.7, color: "var(--text-2)" };

export default async function PrivacidadPage() {
  // Necesario para CSP con nonce por petición (renderizado dinámico).
  await connection();
  return (
    <main style={{ height: "100vh", overflowY: "auto", background: "var(--bg)", padding: "40px 20px 60px" }}>
      <div style={{ maxWidth: 820, margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 22 }}>
          <Link href="/" style={{ color: "#c4b5fd", fontWeight: 700, fontSize: 13 }}>
            ← Volver al inicio
          </Link>
          <span style={{ color: "var(--text-2)", fontSize: 12 }}>Actualizada: 17 de diciembre de 2026</span>
        </div>

        <h1 style={{ fontSize: 30, fontWeight: 800, letterSpacing: "-0.02em", marginBottom: 8 }}>Política de privacidad</h1>
        <p style={{ ...p, marginBottom: 24 }}>
          Cómo se tratan los datos personales en el sistema de gestión y en el portal público de reservas de Barbería El Corte.
        </p>

        <section style={card}>
          <h2 style={h2}>1. Responsable del tratamiento</h2>
          <p style={p}>
            Barbería El Corte, a través de su sistema de gestión y reservas en línea. Para consultas sobre tus datos puedes escribir al
            correo de contacto publicado en la barbería o usar los canales de atención del establecimiento.
          </p>
        </section>

        <section style={card}>
          <h2 style={h2}>2. Datos que se recolectan</h2>
          <ul style={{ ...p, paddingLeft: 20, margin: 0 }}>
            <li>Del personal autorizado: correo electrónico, nombre, rol, organización y registros de acceso (autenticación).</li>
            <li>De clientes y reservas: nombre, teléfono, notas, historial de citas, servicios, barbero asignado y pagos registrados.</li>
            <li>Datos técnicos de seguridad: dirección IP y registros mínimos usados para limitar abusos en el portal público de reservas.</li>
          </ul>
        </section>

        <section style={card}>
          <h2 style={h2}>3. Finalidad y base</h2>
          <p style={p}>
            Los datos se usan para agendar y gestionar citas, prestar el servicio, llevar el control de ventas, caja e inventario y
            proteger el sistema contra accesos no autorizados. La base del tratamiento es la relación comercial y el consentimiento del
            usuario al registrar una reserva o utilizar el sistema.
          </p>
        </section>

        <section style={card}>
          <h2 style={h2}>4. Seguridad y alojamiento</h2>
          <p style={p}>
            La información se almacena en una base de datos PostgreSQL gestionada en Supabase con Row Level Security (RLS) por organización.
            Las llaves sensibles se usan únicamente en el servidor y nunca se exponen en el navegador. La aplicación se aloja en Vercel con
            conexiones cifradas HTTPS.
          </p>
        </section>

        <section style={card}>
          <h2 style={h2}>5. Conservación y derechos</h2>
          <p style={p}>
            Los datos se conservan mientras exista la relación comercial o sean necesarios para fines contables y de ley. Puedes solicitar
            actualización, corrección o eliminación de tus datos acercándote al establecimiento o usando sus canales de contacto.
          </p>
          <p style={{ ...p, marginTop: 8 }}>
            Esta política se actualizará si el sistema incorpora nuevos servicios o proveedores que traten datos personales.
          </p>
        </section>

        <p style={{ ...p, textAlign: "center", marginTop: 20, fontSize: 12 }}>
          <Link href="/" style={{ color: "#c4b5fd", textDecoration: "underline" }}>Ir al inicio</Link>
        </p>
      </div>
    </main>
  );
}
