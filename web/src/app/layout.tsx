import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "BarberÃ­a El Corte â€” Sistema de GestiÃ³n",
  description: "Sistema de gestiÃ³n para barberÃ­a",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className={jakarta.className}>
        {children}
        <footer style={{padding:'10px 16px',textAlign:'center',fontSize:'12px',opacity:.7}}>
          Desarrollado por el Ingeniero Estiben Rafael Capdevilla Pacheco
        </footer>
      </body>
    </html>
  );
}
