// idx-internship/frontend/src/components/FavoriteButton.test.js

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import FavoriteButton from "./FavoriteButton";
import { FavoritesProvider } from "../hooks/useFavorites";
import { FAVORITES_STORAGE_KEY } from "../utils/favoritesStorage";

const property = {
  L_ListingID: "111",
  L_Address: "1 A Street",
  L_City: "Austin",
  L_State: "TX",
  L_SystemPrice: 400000,
  L_Keyword2: 3,
  LM_Dec_3: "2.0",
  LM_Int2_3: 1500,
  L_Photos: JSON.stringify(["https://example.com/a.jpg"]),
};

function renderButton(onParentClick = jest.fn()) {
  // wrapped in a clickable parent that mimics PropertyCard's navigating
  // wrapper, so bubbling is exercised for real rather than assumed
  render(
    <FavoritesProvider>
      {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events */}
      <div onClick={onParentClick}>
        <FavoriteButton property={property} />
      </div>
    </FavoritesProvider>,
  );

  return onParentClick;
}

beforeEach(() => {
  window.localStorage.clear();
});

describe("FavoriteButton", () => {
  test("renders an unpressed control with an 'add' label when not favorited", () => {
    renderButton();

    const button = screen.getByRole("button", {
      name: "Add 1 A Street to favorites",
    });

    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(button).not.toHaveClass("favorite-button--active");
  });

  test("switches to a pressed control with a 'remove' label once favorited", async () => {
    const user = userEvent.setup();
    renderButton();

    await user.click(screen.getByRole("button"));

    const button = screen.getByRole("button", {
      name: "Remove 1 A Street from favorites",
    });

    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(button).toHaveClass("favorite-button--active");
  });

  test("fills the heart when favorited and leaves it hollow otherwise", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <FavoritesProvider>
        <FavoriteButton property={property} />
      </FavoritesProvider>,
    );

    // the visual state the requirement describes: empty vs filled heart
    expect(container.querySelector("svg")).toHaveAttribute("fill", "none");

    await user.click(screen.getByRole("button"));

    expect(container.querySelector("svg")).toHaveAttribute("fill", "currentColor");
  });

  test("clicking does not trigger the surrounding card's click handler", async () => {
    const user = userEvent.setup();
    const onParentClick = renderButton();

    await user.click(screen.getByRole("button"));

    // without stopPropagation the card would navigate away every time a user
    // favorited a listing
    expect(onParentClick).not.toHaveBeenCalled();
    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "true");
  });

  test("activating with the keyboard does not trigger the card either", async () => {
    const user = userEvent.setup();
    const onParentClick = renderButton();

    screen.getByRole("button").focus();
    await user.keyboard("{Enter}");

    expect(onParentClick).not.toHaveBeenCalled();
    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "true");
  });

  test("toggles back off and persists both states", async () => {
    const user = userEvent.setup();
    renderButton();

    await user.click(screen.getByRole("button"));
    expect(JSON.parse(window.localStorage.getItem(FAVORITES_STORAGE_KEY))).toHaveLength(1);

    await user.click(screen.getByRole("button"));
    expect(JSON.parse(window.localStorage.getItem(FAVORITES_STORAGE_KEY))).toHaveLength(0);
    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "false");
  });

  test("shows the favorited state on mount for an already-saved property", () => {
    window.localStorage.setItem(
      FAVORITES_STORAGE_KEY,
      JSON.stringify([{ L_ListingID: "111", L_Address: "1 A Street" }]),
    );

    renderButton();

    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "true");
  });

  test("falls back to a generic label when the property has no address", () => {
    render(
      <FavoritesProvider>
        <FavoriteButton property={{ L_ListingID: "999" }} />
      </FavoritesProvider>,
    );

    expect(
      screen.getByRole("button", { name: "Add this property to favorites" }),
    ).toBeInTheDocument();
  });
});
