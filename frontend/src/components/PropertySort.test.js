// idx-internship/frontend/src/components/PropertySort.test.js

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PropertySort, {
  SORT_OPTIONS,
  DEFAULT_SORT,
  getSortParams,
} from "./PropertySort";

describe("getSortParams", () => {
  test("returns no params for the default option", () => {
    // "default" must send nothing, so the API keeps its original unsorted
    // behaviour rather than being given an arbitrary ordering
    expect(getSortParams(DEFAULT_SORT)).toEqual({});
  });

  test("maps each option to the sortBy/sortOrder the API accepts", () => {
    expect(getSortParams("price-asc")).toEqual({ sortBy: "price", sortOrder: "asc" });
    expect(getSortParams("price-desc")).toEqual({ sortBy: "price", sortOrder: "desc" });
    expect(getSortParams("date-desc")).toEqual({ sortBy: "date", sortOrder: "desc" });
    expect(getSortParams("date-asc")).toEqual({ sortBy: "date", sortOrder: "asc" });
    expect(getSortParams("sqft-asc")).toEqual({ sortBy: "sqft", sortOrder: "asc" });
    expect(getSortParams("sqft-desc")).toEqual({ sortBy: "sqft", sortOrder: "desc" });
    expect(getSortParams("beds-asc")).toEqual({ sortBy: "beds", sortOrder: "asc" });
    expect(getSortParams("beds-desc")).toEqual({ sortBy: "beds", sortOrder: "desc" });
  });

  test("falls back to no params for an unknown value", () => {
    // a stale or hand-edited value must not produce a request the API would
    // reject with a 400
    expect(getSortParams("nonsense")).toEqual({});
    expect(getSortParams(undefined)).toEqual({});
  });

  test("only ever emits sortBy values the backend whitelists", () => {
    const allowed = ["price", "date", "sqft", "beds"];

    SORT_OPTIONS.forEach((option) => {
      if (option.params.sortBy !== undefined) {
        expect(allowed).toContain(option.params.sortBy);
        expect(["asc", "desc"]).toContain(option.params.sortOrder);
      }
    });
  });
});

describe("PropertySort", () => {
  test("renders every sort option with an accessible label", () => {
    render(<PropertySort value={DEFAULT_SORT} onChange={jest.fn()} />);

    const select = screen.getByLabelText("Sort by");

    expect(select).toBeInTheDocument();
    expect(select.querySelectorAll("option")).toHaveLength(SORT_OPTIONS.length);
    expect(
      screen.getByRole("option", { name: "Price: Low to High" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Newest" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Beds: High to Low" })).toBeInTheDocument();
  });

  test("shows the currently selected value", () => {
    render(<PropertySort value="price-desc" onChange={jest.fn()} />);

    expect(screen.getByLabelText("Sort by")).toHaveValue("price-desc");
  });

  test("reports the chosen option upward", async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    render(<PropertySort value={DEFAULT_SORT} onChange={onChange} />);

    await user.selectOptions(screen.getByLabelText("Sort by"), "sqft-desc");

    expect(onChange).toHaveBeenCalledWith("sqft-desc");
  });

  test("is controlled - it does not change on its own", async () => {
    const user = userEvent.setup();
    render(<PropertySort value={DEFAULT_SORT} onChange={jest.fn()} />);

    await user.selectOptions(screen.getByLabelText("Sort by"), "price-asc");

    // the parent owns the value, so with a no-op onChange it must stay put
    expect(screen.getByLabelText("Sort by")).toHaveValue(DEFAULT_SORT);
  });
});
