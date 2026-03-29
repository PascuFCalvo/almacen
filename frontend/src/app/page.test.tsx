import { render, screen } from "@testing-library/react";
import HomePage from "./page";

describe("HomePage", () => {
  it("debe mostrar el titulo principal", () => {
    render(<HomePage />);

    expect(
      screen.getByRole("heading", { name: /gestor de almacen/i })
    ).toBeInTheDocument();
  });

  it("debe mostrar la descripcion del sistema", () => {
    render(<HomePage />);

    expect(
      screen.getByText(/sistema de gestion de almacen/i)
    ).toBeInTheDocument();
  });
});
