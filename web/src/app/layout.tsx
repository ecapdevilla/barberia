import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { PwaRegister } from "@/components/PwaRegister";
import "./globals.css";
import "./migrated.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Barbería El Corte — Sistema de Gestión",
  description: "Sistema de gestión para barbería",
  applicationName: "Barbería El Corte",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Barbería El Corte",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  other: {
    "apple-mobile-web-app-capable": "yes",
    "mobile-web-app-capable": "yes",
  },
};

export const viewport: Viewport = {
  themeColor: "#050816",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className={jakarta.className}>
        {children}
        <PwaRegister />
        <footer
          aria-label="Crédito de desarrollo"
          className="u1sl2heb"
        >
          Desarrollado por el Ing. Estiben Rafael Capdevilla Pacheco
        </footer>
      </body>
    </html>
  );
}
