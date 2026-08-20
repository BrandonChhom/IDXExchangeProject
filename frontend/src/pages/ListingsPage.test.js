// idx-internship/frontend/src/pages/ListingsPage.test.js

import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import ListingsPage from "./ListingsPage";
import { FavoritesProvider } from "../hooks/useFavorites";
import { fetchProperties } from "../api/client";

// PropertyCard calls useNavigate(), which throws outside of a Router
// context - MemoryRouter provides that context without touching the real
// browser URL, which is all a unit test needs. Its FavoriteButton likewise
// needs the favorites provider.
function renderListingsPage() {
  return render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <FavoritesProvider>
        <ListingsPage />
      </FavoritesProvider>
    </MemoryRouter>,
  );
}

// favorites persist in localStorage, so one test's saved cards must not leak
// into the next
beforeEach(() => {
  window.localStorage.clear();
});

// fetchProperties is replaced with a jest.fn() by this call; each test below
// supplies its own mockImplementation so it controls exactly when each
// request "comes back from the server"
jest.mock("../api/client");

// jsdom doesn't implement scrollTo/scrollIntoView and logs a noisy "not
// implemented" error on every call unless they're stubbed
window.scrollTo = jest.fn();
window.HTMLElement.prototype.scrollIntoView = jest.fn();

// ListingsMap talks to the real Google Maps script, which jsdom can't run -
// it has its own dedicated test file with a fake `maps` namespace. Here it's
// replaced with a minimal stand-in that exposes just enough to prove
// ListingsPage wires activeId/onPinClick correctly, without dragging Google
// Maps mocking into every test in this file.
jest.mock("../components/ListingsMap", () => {
  return function FakeListingsMap({ properties, activeId, onPinClick }) {
    return (
      <div data-testid="listings-map" data-active-id={activeId ?? ""}>
        {properties.map((property) => (
          <button
            key={property.L_ListingID}
            type="button"
            onClick={() => onPinClick(property.L_ListingID)}
          >
            pin-{property.L_ListingID}
          </button>
        ))}
      </div>
    );
  };
});

// the map only mounts at MAP_BREAKPOINT ("(min-width: 1440px)") - most
// existing tests in this file don't care about the map at all, so the
// default (installed once in setupTests.js) is "no match" / map hidden.
// Tests that specifically exercise the map override just that one query,
// and must restore it afterward: jsdom's `window` persists across every
// test in this file, so a change that isn't undone leaks into later tests.
const DEFAULT_MATCH_MEDIA = window.matchMedia;

function setMapBreakpointMatch(matches) {
  window.matchMedia = (query) =>
    query === "(min-width: 1440px)"
      ? { ...DEFAULT_MATCH_MEDIA(query), matches }
      : DEFAULT_MATCH_MEDIA(query);
}

function restoreMatchMedia() {
  window.matchMedia = DEFAULT_MATCH_MEDIA;
}

const baselineProperty = {
  L_ListingID: "1",
  L_Address: "100 Baseline St",
  L_City: "Anytown",
  L_State: "CA",
  L_SystemPrice: 500000,
  L_Keyword2: 3,
  LM_Dec_3: "2.0",
  LM_Int2_3: 1500,
  L_Photos: null,
};

const springfieldProperty = {
  L_ListingID: "2",
  L_Address: "5 Elm St",
  L_City: "Springfield",
  L_State: "IL",
  L_SystemPrice: 300000,
  L_Keyword2: 2,
  LM_Dec_3: "1.0",
  LM_Int2_3: 1100,
  L_Photos: null,
};

const cityAProperty = {
  L_ListingID: "A1",
  L_Address: "1 A St",
  L_City: "City A",
  L_State: "CA",
  L_SystemPrice: 400000,
  L_Keyword2: 3,
  LM_Dec_3: "2.0",
  LM_Int2_3: 1200,
  L_Photos: null,
};

const cityBProperty = {
  L_ListingID: "B1",
  L_Address: "1 B St",
  L_City: "City B",
  L_State: "CA",
  L_SystemPrice: 420000,
  L_Keyword2: 3,
  LM_Dec_3: "2.0",
  LM_Int2_3: 1250,
  L_Photos: null,
};

// makes fetchProperties return a promise we control by hand instead of one
// that resolves on its own - each call is recorded in `calls` so a test can
// resolve/reject them out of order, and each call's signal is wired up the
// same way a real fetch()'s signal would be: aborting it rejects with an
// AbortError
function mockControllableFetch() {
  const calls = [];

  fetchProperties.mockImplementation(
    (params, { signal } = {}) =>
      new Promise((resolve, reject) => {
        calls.push({ params, resolve, reject });

        signal.addEventListener("abort", () => {
          const abortError = new Error("The operation was aborted");
          abortError.name = "AbortError";
          reject(abortError);
        });
      }),
  );

  return calls;
}

function respondWith(call, results, total = results.length) {
  call.resolve({ total, limit: 20, offset: 0, results });
}

// generates `count` distinct, minimal properties starting at `startIndex` -
// used for pagination tests where individual property details don't matter,
// only that each page's items are distinguishable on screen
function makeProperties(count, startIndex = 0) {
  return Array.from({ length: count }, (_, i) => {
    const n = startIndex + i;
    return {
      L_ListingID: `id-${n}`,
      L_Address: `${n} Test Ave`,
      L_City: "Testville",
      L_State: "CA",
      L_SystemPrice: 300000,
      L_Keyword2: 3,
      LM_Dec_3: "2.0",
      LM_Int2_3: 1200,
      L_Photos: null,
    };
  });
}

afterEach(() => {
  jest.resetAllMocks();
});

describe("ListingsPage", () => {
  test("Clear Filters reloads the full, unfiltered property list", async () => {
    const user = userEvent.setup();
    const calls = mockControllableFetch();

    renderListingsPage();

    await waitFor(() => expect(calls).toHaveLength(1));
    respondWith(calls[0], [baselineProperty], 50);
    await screen.findByText("100 Baseline St");

    await user.type(screen.getByLabelText("City"), "Springfield");
    await user.click(screen.getByRole("button", { name: "Search" }));

    await waitFor(() => expect(calls).toHaveLength(2));
    expect(calls[1].params).toMatchObject({ city: "Springfield" });
    respondWith(calls[1], [springfieldProperty], 2);
    await screen.findByText("5 Elm St");

    await user.click(screen.getByRole("button", { name: "Clear Filters" }));

    await waitFor(() => expect(calls).toHaveLength(3));
    // the third request must go out with no leftover city filter
    expect(calls[2].params).toEqual({ limit: 20, offset: 0 });
    respondWith(calls[2], [baselineProperty], 50);

    await screen.findByText("100 Baseline St");
    expect(screen.queryByText("5 Elm St")).not.toBeInTheDocument();
    expect(screen.getByLabelText("City")).toHaveValue("");
    expect(screen.getByText("Showing 1–1 of 50 properties")).toBeInTheDocument();
  });

  test("a stale search response cannot overwrite a newer one (debug challenge)", async () => {
    const user = userEvent.setup();
    const calls = mockControllableFetch();

    renderListingsPage();

    await waitFor(() => expect(calls).toHaveLength(1));
    respondWith(calls[0], [baselineProperty], 1);
    await screen.findByText("100 Baseline St");

    // search "City A" but leave its request pending - simulates a slow
    // network response that hasn't come back yet
    await user.type(screen.getByLabelText("City"), "City A");
    await user.click(screen.getByRole("button", { name: "Search" }));
    await waitFor(() => expect(calls).toHaveLength(2));

    // clear before City A's request resolves - this should abort it
    await user.click(screen.getByRole("button", { name: "Clear Filters" }));
    await waitFor(() => expect(calls).toHaveLength(3));
    respondWith(calls[2], [baselineProperty], 1);
    await screen.findByText("100 Baseline St");

    // search "City B"
    await user.type(screen.getByLabelText("City"), "City B");
    await user.click(screen.getByRole("button", { name: "Search" }));
    await waitFor(() => expect(calls).toHaveLength(4));
    respondWith(calls[3], [cityBProperty], 1);
    await screen.findByText("1 B St");

    // City A's request finally "comes back from the server" - late, and
    // after being aborted, so resolving it now must be a no-op
    respondWith(calls[1], [cityAProperty], 1);

    // flush any microtasks a (buggy) state update from the stale response
    // would need
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(screen.getByText("1 B St")).toBeInTheDocument();
    expect(screen.queryByText("1 A St")).not.toBeInTheDocument();
    expect(screen.queryByText(/Unable to load properties/)).not.toBeInTheDocument();
  });

  test("clicking a page number preserves applied filters, requests the right offset, and updates the range", async () => {
    const user = userEvent.setup();
    const calls = mockControllableFetch();

    renderListingsPage();

    await waitFor(() => expect(calls).toHaveLength(1));
    respondWith(calls[0], makeProperties(20, 0), 487);
    await screen.findByText("0 Test Ave");

    await user.type(screen.getByLabelText("City"), "Testville");
    await user.click(screen.getByRole("button", { name: "Search" }));
    await waitFor(() => expect(calls).toHaveLength(2));
    expect(calls[1].params).toMatchObject({ limit: 20, offset: 0, city: "Testville" });
    respondWith(calls[1], makeProperties(20, 0), 487);
    await screen.findByText("0 Test Ave");
    expect(screen.getByText("Showing 1–20 of 487 properties")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Page 2" }));

    await waitFor(() => expect(calls).toHaveLength(3));
    // the city filter must still be present on the page-2 request
    expect(calls[2].params).toMatchObject({ limit: 20, offset: 20, city: "Testville" });
    respondWith(calls[2], makeProperties(20, 20), 487);

    await screen.findByText("20 Test Ave");
    expect(screen.getByText("Showing 21–40 of 487 properties")).toBeInTheDocument();
  });

  test("applying a new search resets to page 1 and issues exactly one request", async () => {
    const user = userEvent.setup();
    const calls = mockControllableFetch();

    renderListingsPage();

    await waitFor(() => expect(calls).toHaveLength(1));
    respondWith(calls[0], makeProperties(20, 0), 487);
    await screen.findByText("0 Test Ave");

    await user.click(screen.getByRole("button", { name: "Page 3" }));
    await waitFor(() => expect(calls).toHaveLength(2));
    expect(calls[1].params).toEqual({ limit: 20, offset: 40 });
    respondWith(calls[1], makeProperties(20, 40), 487);
    await screen.findByText("40 Test Ave");

    await user.type(screen.getByLabelText("City"), "Newtown");
    await user.click(screen.getByRole("button", { name: "Search" }));

    await waitFor(() => expect(calls).toHaveLength(3));
    expect(calls[2].params).toMatchObject({ limit: 20, offset: 0, city: "Newtown" });

    // give any redundant second request a chance to sneak in before we
    // assert there wasn't one
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(calls).toHaveLength(3);
  });

  test("clearing filters resets to page 1 and issues exactly one request", async () => {
    const user = userEvent.setup();
    const calls = mockControllableFetch();

    renderListingsPage();

    await waitFor(() => expect(calls).toHaveLength(1));
    respondWith(calls[0], makeProperties(20, 0), 487);
    await screen.findByText("0 Test Ave");

    await user.type(screen.getByLabelText("City"), "Testville");
    await user.click(screen.getByRole("button", { name: "Search" }));
    await waitFor(() => expect(calls).toHaveLength(2));
    respondWith(calls[1], makeProperties(20, 0), 487);
    await screen.findByText("0 Test Ave");

    await user.click(screen.getByRole("button", { name: "Page 4" }));
    await waitFor(() => expect(calls).toHaveLength(3));
    expect(calls[2].params).toMatchObject({ limit: 20, offset: 60, city: "Testville" });
    respondWith(calls[2], makeProperties(20, 60), 487);
    await screen.findByText("60 Test Ave");

    await user.click(screen.getByRole("button", { name: "Clear Filters" }));

    await waitFor(() => expect(calls).toHaveLength(4));
    expect(calls[3].params).toEqual({ limit: 20, offset: 0 });

    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(calls).toHaveLength(4);
  });

  test("scrolls to top when the page changes", async () => {
    const user = userEvent.setup();
    const calls = mockControllableFetch();

    renderListingsPage();

    await waitFor(() => expect(calls).toHaveLength(1));
    respondWith(calls[0], makeProperties(20, 0), 487);
    await screen.findByText("0 Test Ave");

    expect(window.scrollTo).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Page 2" }));

    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });

    await waitFor(() => expect(calls).toHaveLength(2));
    respondWith(calls[1], makeProperties(20, 20), 487);
    await screen.findByText("20 Test Ave");
  });
});

describe("ListingsPage sorting", () => {
  test("sends no sort params until the user picks a sort", async () => {
    const calls = mockControllableFetch();

    renderListingsPage();

    await waitFor(() => expect(calls).toHaveLength(1));
    expect(calls[0].params).toEqual({ limit: 20, offset: 0 });
    expect(calls[0].params.sortBy).toBeUndefined();
  });

  test("selecting a sort refetches with the matching API params", async () => {
    const user = userEvent.setup();
    const calls = mockControllableFetch();

    renderListingsPage();

    await waitFor(() => expect(calls).toHaveLength(1));
    respondWith(calls[0], makeProperties(20, 0), 487);
    await screen.findByText("0 Test Ave");

    await user.selectOptions(screen.getByLabelText("Sort by"), "price-asc");

    await waitFor(() => expect(calls).toHaveLength(2));
    expect(calls[1].params).toMatchObject({ sortBy: "price", sortOrder: "asc" });
  });

  test("changing the sort resets to page 1", async () => {
    const user = userEvent.setup();
    const calls = mockControllableFetch();

    renderListingsPage();

    await waitFor(() => expect(calls).toHaveLength(1));
    respondWith(calls[0], makeProperties(20, 0), 487);
    await screen.findByText("0 Test Ave");

    await user.click(screen.getByRole("button", { name: "Page 3" }));
    await waitFor(() => expect(calls).toHaveLength(2));
    expect(calls[1].params).toMatchObject({ offset: 40 });
    respondWith(calls[1], makeProperties(20, 40), 487);
    await screen.findByText("40 Test Ave");

    await user.selectOptions(screen.getByLabelText("Sort by"), "price-desc");

    await waitFor(() => expect(calls).toHaveLength(3));
    // reordering the whole result set makes the old page number meaningless
    expect(calls[2].params).toMatchObject({
      offset: 0,
      sortBy: "price",
      sortOrder: "desc",
    });
  });

  test("keeps the active sort when the user changes pages", async () => {
    const user = userEvent.setup();
    const calls = mockControllableFetch();

    renderListingsPage();

    await waitFor(() => expect(calls).toHaveLength(1));
    respondWith(calls[0], makeProperties(20, 0), 487);
    await screen.findByText("0 Test Ave");

    await user.selectOptions(screen.getByLabelText("Sort by"), "price-asc");
    await waitFor(() => expect(calls).toHaveLength(2));
    respondWith(calls[1], makeProperties(20, 0), 487);
    await screen.findByText("0 Test Ave");

    await user.click(screen.getByRole("button", { name: "Page 2" }));

    await waitFor(() => expect(calls).toHaveLength(3));
    // the requirement: page 2 must still be sorted price low-to-high
    expect(calls[2].params).toMatchObject({
      offset: 20,
      sortBy: "price",
      sortOrder: "asc",
    });
    respondWith(calls[2], makeProperties(20, 20), 487);
    await screen.findByText("20 Test Ave");

    // and the control still shows what is actually applied
    expect(screen.getByLabelText("Sort by")).toHaveValue("price-asc");
  });

  test("keeps the active sort when filters are already applied and pages change", async () => {
    const user = userEvent.setup();
    const calls = mockControllableFetch();

    renderListingsPage();

    await waitFor(() => expect(calls).toHaveLength(1));
    respondWith(calls[0], makeProperties(20, 0), 487);
    await screen.findByText("0 Test Ave");

    await user.type(screen.getByLabelText("City"), "Testville");
    await user.click(screen.getByRole("button", { name: "Search" }));
    await waitFor(() => expect(calls).toHaveLength(2));
    respondWith(calls[1], makeProperties(20, 0), 487);
    await screen.findByText("0 Test Ave");

    await user.selectOptions(screen.getByLabelText("Sort by"), "sqft-desc");
    await waitFor(() => expect(calls).toHaveLength(3));
    respondWith(calls[2], makeProperties(20, 0), 487);
    await screen.findByText("0 Test Ave");

    await user.click(screen.getByRole("button", { name: "Page 2" }));

    await waitFor(() => expect(calls).toHaveLength(4));
    // filter, sort and the new offset all travel together
    expect(calls[3].params).toMatchObject({
      city: "Testville",
      sortBy: "sqft",
      sortOrder: "desc",
      offset: 20,
    });
  });

  test("resets the sort to default when a new filter search is applied", async () => {
    const user = userEvent.setup();
    const calls = mockControllableFetch();

    renderListingsPage();

    await waitFor(() => expect(calls).toHaveLength(1));
    respondWith(calls[0], makeProperties(20, 0), 487);
    await screen.findByText("0 Test Ave");

    await user.selectOptions(screen.getByLabelText("Sort by"), "price-desc");
    await waitFor(() => expect(calls).toHaveLength(2));
    respondWith(calls[1], makeProperties(20, 0), 487);
    await screen.findByText("0 Test Ave");

    await user.type(screen.getByLabelText("City"), "Portland");
    await user.click(screen.getByRole("button", { name: "Search" }));

    await waitFor(() => expect(calls).toHaveLength(3));
    // sort resets, page resets, filter applies - and all in ONE request.
    // (the empty draft filter fields are sent as "" and stripped by the API
    // client's query builder, which is existing behaviour)
    expect(calls[2].params).toMatchObject({ limit: 20, offset: 0, city: "Portland" });
    expect(calls[2].params.sortBy).toBeUndefined();
    expect(calls[2].params.sortOrder).toBeUndefined();
    expect(screen.getByLabelText("Sort by")).toHaveValue("default");

    // filter + page + sort changing together must not fan out into extra
    // requests
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(calls).toHaveLength(3);
  });

  test("resets the sort to default when filters are cleared", async () => {
    const user = userEvent.setup();
    const calls = mockControllableFetch();

    renderListingsPage();

    await waitFor(() => expect(calls).toHaveLength(1));
    respondWith(calls[0], makeProperties(20, 0), 487);
    await screen.findByText("0 Test Ave");

    await user.selectOptions(screen.getByLabelText("Sort by"), "beds-desc");
    await waitFor(() => expect(calls).toHaveLength(2));
    respondWith(calls[1], makeProperties(20, 0), 487);
    await screen.findByText("0 Test Ave");

    await user.click(screen.getByRole("button", { name: "Clear Filters" }));

    await waitFor(() => expect(calls).toHaveLength(3));
    expect(calls[2].params).toEqual({ limit: 20, offset: 0 });
    expect(screen.getByLabelText("Sort by")).toHaveValue("default");

    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(calls).toHaveLength(3);
  });

  test("aborts an in-flight request when the sort changes", async () => {
    const user = userEvent.setup();
    const calls = mockControllableFetch();

    renderListingsPage();

    await waitFor(() => expect(calls).toHaveLength(1));
    respondWith(calls[0], makeProperties(20, 0), 487);
    await screen.findByText("0 Test Ave");

    // start a sort, leave it pending, then start another
    await user.selectOptions(screen.getByLabelText("Sort by"), "price-asc");
    await waitFor(() => expect(calls).toHaveLength(2));

    await user.selectOptions(screen.getByLabelText("Sort by"), "price-desc");
    await waitFor(() => expect(calls).toHaveLength(3));
    respondWith(calls[2], [{ ...makeProperties(1, 99)[0], L_Address: "Newest sort wins" }], 1);
    await screen.findByText("Newest sort wins");

    // the first sort finally answers, late - it must not overwrite the
    // newer result
    respondWith(calls[1], [{ ...makeProperties(1, 5)[0], L_Address: "Stale sort" }], 1);
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(screen.getByText("Newest sort wins")).toBeInTheDocument();
    expect(screen.queryByText("Stale sort")).not.toBeInTheDocument();
    expect(screen.queryByText(/Unable to load properties/)).not.toBeInTheDocument();
  });
});

describe("ListingsPage map integration", () => {
  afterEach(() => {
    restoreMatchMedia();
  });

  test("the map panel is hidden on viewports narrower than the breakpoint", async () => {
    const calls = mockControllableFetch();
    renderListingsPage();

    await waitFor(() => expect(calls).toHaveLength(1));
    respondWith(calls[0], makeProperties(20, 0), 487);
    await screen.findByText("0 Test Ave");

    expect(screen.queryByTestId("listings-map")).not.toBeInTheDocument();
  });

  test("the map panel renders the current page's properties once the viewport is wide enough", async () => {
    setMapBreakpointMatch(true);
    const calls = mockControllableFetch();
    renderListingsPage();

    await waitFor(() => expect(calls).toHaveLength(1));
    respondWith(calls[0], makeProperties(3, 0), 3);
    await screen.findByText("0 Test Ave");

    expect(screen.getByTestId("listings-map")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "pin-id-0" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "pin-id-1" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "pin-id-2" })).toBeInTheDocument();
  });

  test("hovering a card sets it as the map's active listing, and unhovering clears it", async () => {
    setMapBreakpointMatch(true);
    const user = userEvent.setup();
    const calls = mockControllableFetch();
    renderListingsPage();

    await waitFor(() => expect(calls).toHaveLength(1));
    respondWith(calls[0], makeProperties(2, 0), 2);
    await screen.findByText("0 Test Ave");

    const card = screen.getByText("0 Test Ave").closest(".listings-page__card");
    await user.hover(card);
    expect(screen.getByTestId("listings-map")).toHaveAttribute("data-active-id", "id-0");

    await user.unhover(card);
    expect(screen.getByTestId("listings-map")).toHaveAttribute("data-active-id", "");
  });

  test("clicking a pin selects and scrolls to the matching card", async () => {
    setMapBreakpointMatch(true);
    const user = userEvent.setup();
    const calls = mockControllableFetch();
    renderListingsPage();

    await waitFor(() => expect(calls).toHaveLength(1));
    respondWith(calls[0], makeProperties(2, 0), 2);
    await screen.findByText("0 Test Ave");

    await user.click(screen.getByRole("button", { name: "pin-id-1" }));

    const selectedCard = screen.getByText("1 Test Ave").closest(".listings-page__card");
    expect(selectedCard).toHaveClass("listings-page__card--selected");
    expect(window.HTMLElement.prototype.scrollIntoView).toHaveBeenCalled();
  });

  test("a new page load clears any previous pin selection", async () => {
    setMapBreakpointMatch(true);
    const user = userEvent.setup();
    const calls = mockControllableFetch();
    renderListingsPage();

    await waitFor(() => expect(calls).toHaveLength(1));
    respondWith(calls[0], makeProperties(20, 0), 40);
    await screen.findByText("0 Test Ave");

    await user.click(screen.getByRole("button", { name: "pin-id-0" }));
    expect(screen.getByText("0 Test Ave").closest(".listings-page__card")).toHaveClass(
      "listings-page__card--selected",
    );

    await user.click(screen.getByRole("button", { name: "Page 2" }));
    await waitFor(() => expect(calls).toHaveLength(2));
    respondWith(calls[1], makeProperties(20, 20), 40);
    await screen.findByText("20 Test Ave");

    expect(screen.getByTestId("listings-map")).toHaveAttribute("data-active-id", "");
  });
});
