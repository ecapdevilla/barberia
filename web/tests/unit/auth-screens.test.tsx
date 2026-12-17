import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LoginScreen } from "@/components/auth-screens";

vi.mock("@/lib/supabase/client", () => ({
  getSupabase: () => ({
    auth: {
      signInWithPassword: vi.fn().mockResolvedValue({ error: { message: "Invalid login credentials" } }),
    },
  }),
}));

describe("LoginScreen", () => {
  it("muestra un único h1, campos etiquetados y enlace de privacidad", () => {
    render(<LoginScreen />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: "Barbería El Corte" })).toBeInTheDocument();
    expect(screen.getByLabelText("Correo")).toBeInTheDocument();
    expect(screen.getByLabelText("Contraseña")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /política de privacidad/i })).toHaveAttribute("href", "/privacidad");
  });

  it("valida campos vacíos antes de llamar a Supabase", async () => {
    const user = userEvent.setup();
    render(<LoginScreen />);
    await user.click(screen.getByRole("button", { name: /entrar/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Ingresa tu correo y contraseña.");
  });

  it("muestra error genérico con credenciales inválidas", async () => {
    const user = userEvent.setup();
    render(<LoginScreen />);
    await user.type(screen.getByLabelText("Correo"), "persona@ejemplo.com");
    await user.type(screen.getByLabelText("Contraseña"), "secreto123");
    await user.click(screen.getByRole("button", { name: /entrar/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Correo o contraseña incorrectos.");
  });
});
