import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Barbería El Corte — Sistema de Gestión",
  description: "Sistema de gestión para barbería",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className={jakarta.className}>
        {children}
        <footer
          aria-label="Crédito de desarrollo"
          style={{
            position: "fixed",
            left: "50%",
            bottom: 8,
            transform: "translateX(-50%)",
            zIndex: 60,
            maxWidth: "calc(100vw - 24px)",
            padding: "4px 12px",
            borderRadius: 999,
            background: "rgba(18, 18, 28, 0.92)",
            border: "1px solid var(--border)",
            color: "var(--text-2)",
            fontSize: 11.5,
            fontWeight: 600,
            lineHeight: 1.4,
            textAlign: "center",
            pointerEvents: "none",
          }}
        >
          Desarrollado por el Ing. Estiben Rafael Capdevilla Pacheco
        </footer>
      </body>
    </html>
  );
}
