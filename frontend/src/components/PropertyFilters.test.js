// idx-internship/frontend/src/components/PropertyFilters.test.js

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PropertyFilters from "./PropertyFilters";

describe("PropertyFilters", () => {
  test("renders all six filter controls", () => {
    render(<PropertyFilters onSearch={jest.fn()} onClear={jest.fn()} />);

    expect(screen.getByLabelText("City")).toBeInTheDocument();
    expect(screen.getByLabelText("ZIP Code")).toBeInTheDocument();
    expect(screen.getByLabelText("Min Price")).toBeInTheDocument();
    expect(screen.getByLabelText("Max Price")).toBeInTheDocument();
    expect(screen.getByLabelText("Beds")).toBeInTheDocument();
    expect(screen.getByLabelText("Baths")).toBeInTheDocument();
  });

  test("submits the values typed into the form, with unset fields empty", async () => {
    const user = userEvent.setup();
    const handleSearch = jest.fn();
    render(<PropertyFilters onSearch={handleSearch} onClear={jest.fn()} />);

    await user.type(screen.getByLabelText("City"), "Portland");
    await user.click(screen.getByRole("button", { name: "Search" }));

    expect(handleSearch).toHaveBeenCalledWith({
      city: "Portland",
      zipcode: "",
      minPrice: "",
      maxPrice: "",
      beds: "",
      baths: "",
    });
  });

  test("submits multiple filters together", async () => {
    const user = userEvent.setup();
    const handleSearch = jest.fn();
    render(<PropertyFilters onSearch={handleSearch} onClear={jest.fn()} />);

    await user.type(screen.getByLabelText("City"), "Austin");
    await user.type(screen.getByLabelText("Min Price"), "200000");
    await user.selectOptions(screen.getByLabelText("Beds"), "3");
    await user.click(screen.getByRole("button", { name: "Search" }));

    expect(handleSearch).toHaveBeenCalledWith(
      expect.objectContaining({ city: "Austin", minPrice: "200000", beds: "3" }),
    );
  });

  test("Clear Filters resets visible fields and calls onClear", async () => {
    const user = userEvent.setup();
    const handleClear = jest.fn();
    render(<PropertyFilters onSearch={jest.fn()} onClear={handleClear} />);

    await user.type(screen.getByLabelText("City"), "Denver");
    await user.type(screen.getByLabelText("ZIP Code"), "80202");
    await user.click(screen.getByRole("button", { name: "Clear Filters" }));

    expect(screen.getByLabelText("City")).toHaveValue("");
    expect(screen.getByLabelText("ZIP Code")).toHaveValue("");
    expect(handleClear).toHaveBeenCalledTimes(1);
  });
});
