// idx-internship/frontend/src/components/PropertyCard.test.js

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import PropertyCard from "./PropertyCard";
import { FavoritesProvider } from "../hooks/useFavorites";

const routerFuture = { v7_startTransition: true, v7_relativeSplatPath: true };

const property = {
  L_ListingID: "1174572339",
  L_Address: "2003 Lynbrook Avenue",
  L_City: "Hacienda Heights",
  L_State: "CA",
  L_SystemPrice: 950000,
  L_Keyword2: 5,
  LM_Dec_3: "3.0",
  LM_Int2_3: 1812,
  L_Photos: JSON.stringify([
    "https://example.com/1.jpg",
    "https://example.com/2.jpg",
  ]),
};

// renders the card inside a real router with a stand-in detail route, so
// navigation can be asserted by what ends up on screen rather than by
// mocking useNavigate
function renderCard(overrides = {}) {
  return render(
    <MemoryRouter initialEntries={["/"]} future={routerFuture}>
      <FavoritesProvider>
        <Routes>
          <Route path="/" element={<PropertyCard property={{ ...property, ...overrides }} />} />
          <Route path="/property/:id" element={<p>Detail page</p>} />
        </Routes>
      </FavoritesProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
});

describe("PropertyCard", () => {
  test("still renders the property details", () => {
    renderCard();

    expect(screen.getByText("$950,000")).toBeInTheDocument();
    expect(screen.getByText("2003 Lynbrook Avenue")).toBeInTheDocument();
    expect(screen.getByText("Hacienda Heights, CA")).toBeInTheDocument();
    expect(screen.getByText("5 bd")).toBeInTheDocument();
    expect(screen.getByText("3 ba")).toBeInTheDocument();
    expect(screen.getByText("1,812 sqft")).toBeInTheDocument();
  });

  // The three interactive regions now stacked on one card are exactly where
  // a regression would hide: the card navigates, while the heart and the
  // carousel arrows must swallow their own clicks.
  test("clicking the card navigates to the detail page", async () => {
    const user = userEvent.setup();
    renderCard();

    await user.click(screen.getByText("2003 Lynbrook Avenue"));

    expect(screen.getByText("Detail page")).toBeInTheDocument();
  });

  test("pressing Enter on the card navigates to the detail page", async () => {
    const user = userEvent.setup();
    renderCard();

    screen.getByRole("link").focus();
    await user.keyboard("{Enter}");

    expect(screen.getByText("Detail page")).toBeInTheDocument();
  });

  test("clicking the favorite heart does not navigate", async () => {
    const user = userEvent.setup();
    renderCard();

    await user.click(screen.getByRole("button", { name: /to favorites/ }));

    expect(screen.queryByText("Detail page")).not.toBeInTheDocument();
    expect(screen.getByText("2003 Lynbrook Avenue")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /from favorites/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  test("clicking a carousel arrow does not navigate", async () => {
    const user = userEvent.setup();
    renderCard();

    await user.click(screen.getByRole("button", { name: "Next photo" }));

    expect(screen.queryByText("Detail page")).not.toBeInTheDocument();
    expect(screen.getByText("2 / 2")).toBeInTheDocument();
  });

  test("the heart and the carousel arrows coexist without interfering", async () => {
    const user = userEvent.setup();
    renderCard();

    await user.click(screen.getByRole("button", { name: "Next photo" }));
    await user.click(screen.getByRole("button", { name: /to favorites/ }));
    await user.click(screen.getByRole("button", { name: "Previous photo" }));

    // still on the listings view, favorite applied, carousel back on photo 1
    expect(screen.queryByText("Detail page")).not.toBeInTheDocument();
    expect(screen.getByText("1 / 2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /from favorites/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  test("renders a favorited card from a stored snapshot with a single photo", () => {
    // this is the shape the favorites page passes in - one photo, so the
    // carousel shows no arrows but the card is otherwise identical
    renderCard({ L_Photos: JSON.stringify(["https://example.com/only.jpg"]) });

    expect(screen.getByText("1 / 1")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Next photo" })).not.toBeInTheDocument();
    expect(screen.getByText("2003 Lynbrook Avenue")).toBeInTheDocument();
  });
});
