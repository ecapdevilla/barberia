import { connection } from "next/server";
import AppShell from "@/components/app-shell";

export default async function Home() {
  // Necesario para CSP con nonce por petición (renderizado dinámico).
  await connection();
  return <AppShell />;
}
