// idx-internship/frontend/src/pages/FavoritesPage.test.js

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import FavoritesPage from "./FavoritesPage";
import SiteHeader from "../components/SiteHeader";
import { FavoritesProvider } from "../hooks/useFavorites";
import { FAVORITES_STORAGE_KEY } from "../utils/favoritesStorage";

const routerFuture = { v7_startTransition: true, v7_relativeSplatPath: true };

function savedProperty(id, address) {
  return {
    L_ListingID: id,
    L_Address: address,
    L_City: "Austin",
    L_State: "TX",
    L_SystemPrice: 400000,
    L_Keyword2: 3,
    LM_Dec_3: "2.0",
    LM_Int2_3: 1500,
    L_Photos: JSON.stringify(["https://example.com/a.jpg"]),
  };
}

function seedFavorites(favorites) {
  window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
}

// the header is rendered alongside the page so the shared count can be
// asserted the same way a user would see it
function renderFavoritesPage() {
  return render(
    <MemoryRouter initialEntries={["/favorites"]} future={routerFuture}>
      <FavoritesProvider>
        <SiteHeader />
        <FavoritesPage />
      </FavoritesProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
});

describe("FavoritesPage", () => {
  test("shows a useful empty state rather than a blank page", () => {
    renderFavoritesPage();

    expect(
      screen.getByText("You have not saved any properties yet."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Browse listings" })).toHaveAttribute(
      "href",
      "/",
    );
  });

  test("renders a card for each saved property", () => {
    seedFavorites([savedProperty("1", "1 First St"), savedProperty("2", "2 Second St")]);

    renderFavoritesPage();

    expect(screen.getByText("1 First St")).toBeInTheDocument();
    expect(screen.getByText("2 Second St")).toBeInTheDocument();
    expect(screen.getByText("2 saved properties")).toBeInTheDocument();
  });

  test("uses singular wording for a single saved property", () => {
    seedFavorites([savedProperty("1", "1 First St")]);

    renderFavoritesPage();

    expect(screen.getByText("1 saved property")).toBeInTheDocument();
  });

  test("removes a card immediately when it is unfavorited here", async () => {
    const user = userEvent.setup();
    seedFavorites([savedProperty("1", "1 First St"), savedProperty("2", "2 Second St")]);

    renderFavoritesPage();

    await user.click(
      screen.getByRole("button", { name: "Remove 1 First St from favorites" }),
    );

    // no refetch, no reload - the card is gone on the same render
    expect(screen.queryByText("1 First St")).not.toBeInTheDocument();
    expect(screen.getByText("2 Second St")).toBeInTheDocument();
    expect(screen.getByText("1 saved property")).toBeInTheDocument();
  });

  test("falls back to the empty state after the last favorite is removed", async () => {
    const user = userEvent.setup();
    seedFavorites([savedProperty("1", "1 First St")]);

    renderFavoritesPage();

    await user.click(
      screen.getByRole("button", { name: "Remove 1 First St from favorites" }),
    );

    expect(
      screen.getByText("You have not saved any properties yet."),
    ).toBeInTheDocument();
  });

  test("keeps the header count in sync when a favorite is removed", async () => {
    const user = userEvent.setup();
    seedFavorites([savedProperty("1", "1 First St"), savedProperty("2", "2 Second St")]);

    renderFavoritesPage();

    // the count the header shows comes from the same provider the cards use
    expect(screen.getByText("(2 saved)")).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Remove 1 First St from favorites" }),
    );

    expect(screen.getByText("(1 saved)")).toBeInTheDocument();
  });

  test("persists the removal to localStorage", async () => {
    const user = userEvent.setup();
    seedFavorites([savedProperty("1", "1 First St"), savedProperty("2", "2 Second St")]);

    renderFavoritesPage();

    await user.click(
      screen.getByRole("button", { name: "Remove 1 First St from favorites" }),
    );

    const stored = JSON.parse(window.localStorage.getItem(FAVORITES_STORAGE_KEY));
    expect(stored.map((favorite) => favorite.L_ListingID)).toEqual(["2"]);
  });

  test("survives a remount, which is what a browser refresh does", () => {
    seedFavorites([savedProperty("1", "1 First St")]);

    const { unmount } = renderFavoritesPage();
    expect(screen.getByText("1 First St")).toBeInTheDocument();

    unmount();
    renderFavoritesPage();

    expect(screen.getByText("1 First St")).toBeInTheDocument();
  });

  test("ignores corrupted stored favorites instead of crashing", () => {
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, "{not valid json");

    expect(() => renderFavoritesPage()).not.toThrow();
    expect(
      screen.getByText("You have not saved any properties yet."),
    ).toBeInTheDocument();
  });
});
