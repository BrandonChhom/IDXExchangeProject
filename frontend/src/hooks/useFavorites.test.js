// idx-internship/frontend/src/hooks/useFavorites.test.js

import { render, screen, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FavoritesProvider, useFavorites } from "./useFavorites";
import { FAVORITES_STORAGE_KEY } from "../utils/favoritesStorage";

const propertyA = {
  L_ListingID: "111",
  L_Address: "1 A Street",
  L_City: "Austin",
  L_State: "TX",
  L_SystemPrice: 400000,
  L_Keyword2: 3,
  LM_Dec_3: "2.0",
  LM_Int2_3: 1500,
  L_Photos: JSON.stringify(["https://example.com/a1.jpg", "https://example.com/a2.jpg"]),
};

const propertyB = { ...propertyA, L_ListingID: "222", L_Address: "2 B Street" };

// a minimal consumer that surfaces the hook's API through the DOM, so the
// tests exercise it the way a real component would rather than poking at
// internals
function FavoritesProbe({ property = propertyA }) {
  const { favorites, favoriteCount, isFavorite, addFavorite, removeFavorite, toggleFavorite } =
    useFavorites();

  return (
    <div>
      <span data-testid="count">{favoriteCount}</span>
      <span data-testid="is-favorite">{String(isFavorite(property.L_ListingID))}</span>
      <span data-testid="ids">{favorites.map((f) => f.L_ListingID).join(",")}</span>
      <button type="button" onClick={() => addFavorite(property)}>
        add
      </button>
      <button type="button" onClick={() => removeFavorite(property.L_ListingID)}>
        remove
      </button>
      <button type="button" onClick={() => toggleFavorite(property)}>
        toggle
      </button>
    </div>
  );
}

function renderProbe(ui = <FavoritesProbe />) {
  return render(<FavoritesProvider>{ui}</FavoritesProvider>);
}

function storedIds() {
  return JSON.parse(window.localStorage.getItem(FAVORITES_STORAGE_KEY) ?? "[]").map(
    (favorite) => favorite.L_ListingID,
  );
}

beforeEach(() => {
  window.localStorage.clear();
});

describe("useFavorites", () => {
  test("starts empty when nothing is stored", () => {
    renderProbe();

    expect(screen.getByTestId("count")).toHaveTextContent("0");
    expect(screen.getByTestId("is-favorite")).toHaveTextContent("false");
  });

  test("adds a favorite and reflects it in count and isFavorite", async () => {
    const user = userEvent.setup();
    renderProbe();

    await user.click(screen.getByRole("button", { name: "add" }));

    expect(screen.getByTestId("count")).toHaveTextContent("1");
    expect(screen.getByTestId("is-favorite")).toHaveTextContent("true");
  });

  test("persists additions to localStorage", async () => {
    const user = userEvent.setup();
    renderProbe();

    await user.click(screen.getByRole("button", { name: "add" }));

    expect(storedIds()).toEqual(["111"]);
  });

  test("removes a favorite and persists the removal", async () => {
    const user = userEvent.setup();
    renderProbe();

    await user.click(screen.getByRole("button", { name: "add" }));
    await user.click(screen.getByRole("button", { name: "remove" }));

    expect(screen.getByTestId("count")).toHaveTextContent("0");
    expect(screen.getByTestId("is-favorite")).toHaveTextContent("false");
    expect(storedIds()).toEqual([]);
  });

  test("toggle adds when absent and removes when present", async () => {
    const user = userEvent.setup();
    renderProbe();

    await user.click(screen.getByRole("button", { name: "toggle" }));
    expect(screen.getByTestId("count")).toHaveTextContent("1");

    await user.click(screen.getByRole("button", { name: "toggle" }));
    expect(screen.getByTestId("count")).toHaveTextContent("0");
  });

  test("adding the same property twice does not duplicate it", async () => {
    const user = userEvent.setup();
    renderProbe();

    await user.click(screen.getByRole("button", { name: "add" }));
    await user.click(screen.getByRole("button", { name: "add" }));

    expect(screen.getByTestId("count")).toHaveTextContent("1");
    expect(storedIds()).toEqual(["111"]);
  });

  test("loads existing favorites from localStorage on first render", () => {
    window.localStorage.setItem(
      FAVORITES_STORAGE_KEY,
      JSON.stringify([{ L_ListingID: "111", L_Address: "1 A Street" }]),
    );

    renderProbe();

    // no waitFor: the initial state is read synchronously so the correct
    // hearts paint on the first frame instead of flashing empty
    expect(screen.getByTestId("count")).toHaveTextContent("1");
    expect(screen.getByTestId("is-favorite")).toHaveTextContent("true");
  });

  test("malformed localStorage does not crash the provider", () => {
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, "{not valid json");

    expect(() => renderProbe()).not.toThrow();
    expect(screen.getByTestId("count")).toHaveTextContent("0");
  });

  test("ignores a property with no listing id", async () => {
    const user = userEvent.setup();
    renderProbe(<FavoritesProbe property={{ L_Address: "No id" }} />);

    await user.click(screen.getByRole("button", { name: "add" }));
    await user.click(screen.getByRole("button", { name: "toggle" }));

    expect(screen.getByTestId("count")).toHaveTextContent("0");
  });

  test("shares one state across separate consumers", async () => {
    const user = userEvent.setup();

    // two probes for different listings under a single provider - this is
    // the scenario a plain useState hook could not satisfy
    render(
      <FavoritesProvider>
        <div data-testid="first">
          <FavoritesProbe property={propertyA} />
        </div>
        <div data-testid="second">
          <FavoritesProbe property={propertyB} />
        </div>
      </FavoritesProvider>,
    );

    const firstAdd = screen.getByTestId("first").querySelector("button");
    await user.click(firstAdd);

    // the second consumer sees the count change even though it was the first
    // one that was clicked
    expect(screen.getByTestId("second").querySelector('[data-testid="count"]')).toHaveTextContent(
      "1",
    );
    // ...but its own listing is still not favorited
    expect(
      screen.getByTestId("second").querySelector('[data-testid="is-favorite"]'),
    ).toHaveTextContent("false");
  });

  test("stores a trimmed snapshot rather than the whole property", async () => {
    const user = userEvent.setup();
    renderProbe();

    await user.click(screen.getByRole("button", { name: "add" }));

    const [stored] = JSON.parse(window.localStorage.getItem(FAVORITES_STORAGE_KEY));

    expect(JSON.parse(stored.L_Photos)).toHaveLength(1);
    expect(stored.L_Address).toBe("1 A Street");
  });

  test("throws a clear error when used without a provider", () => {
    // React logs the error it caught as well; silence it so the output stays
    // readable
    const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});

    expect(() => render(<FavoritesProbe />)).toThrow(
      "useFavorites must be used within a FavoritesProvider",
    );

    errorSpy.mockRestore();
  });
});
