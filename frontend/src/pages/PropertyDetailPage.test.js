// idx-internship/frontend/src/pages/PropertyDetailPage.test.js

import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import PropertyDetailPage from "./PropertyDetailPage";
import { fetchPropertyById, fetchOpenHouses } from "../api/client";

jest.mock("../api/client");

const routerFuture = { v7_startTransition: true, v7_relativeSplatPath: true };

// mounts PropertyDetailPage the same way the real router would: matched
// against a /property/:id route so useParams() actually has something to read
function renderDetailPage(id) {
  return render(
    <MemoryRouter initialEntries={[`/property/${id}`]} future={routerFuture}>
      <Routes>
        <Route path="/property/:id" element={<PropertyDetailPage />} />
        <Route path="/" element={<p>Listings page</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

const fullProperty = {
  L_ListingID: "1174572339",
  L_Address: "2003 Lynbrook Avenue",
  L_City: "Hacienda Heights",
  L_State: "CA",
  L_Zip: "91745",
  L_SystemPrice: 950000,
  L_Keyword2: 5,
  LM_Dec_3: "3.0",
  LM_Int2_3: 1812,
  YearBuilt: 1958,
  L_Remarks: "Welcome to this charming home.",
  PropertyCondition: "Updated/Remodeled",
  ArchitecturalStyle: null,
  Heating: "Central",
  Cooling: "CentralAir",
  DaysOnMarket: 2,
  LA1_UserFirstName: "Yuanyuan",
  LA1_UserLastName: "Estrada",
  LO1_OrganizationName: "Real Broker",
  LMD_MP_Latitude: 33.998682,
  LMD_MP_Longitude: -117.969599,
};

afterEach(() => {
  jest.resetAllMocks();
});

beforeEach(() => {
  // most tests below don't care about open houses - default to "none found"
  // so they don't have to each stub this out individually; tests that DO
  // care override it explicitly
  fetchOpenHouses.mockResolvedValue([]);
});

describe("PropertyDetailPage", () => {
  test("shows a loading state before the property arrives", () => {
    fetchPropertyById.mockReturnValue(new Promise(() => {})); // never resolves
    // this test never awaits anything, so the open houses fetch must also
    // stay pending - otherwise its resolution fires a state update after
    // this synchronous test has already returned
    fetchOpenHouses.mockReturnValue(new Promise(() => {}));

    renderDetailPage("1174572339");

    expect(screen.getByText("Loading property…")).toBeInTheDocument();
  });

  test("displays the core property fields on a successful response", async () => {
    fetchPropertyById.mockResolvedValue(fullProperty);

    renderDetailPage("1174572339");

    expect(await screen.findByText("$950,000")).toBeInTheDocument();
    expect(screen.getByText("2003 Lynbrook Avenue")).toBeInTheDocument();
    expect(screen.getByText("Hacienda Heights, CA 91745")).toBeInTheDocument();
    expect(screen.getByText("5 bd")).toBeInTheDocument();
    expect(screen.getByText("3 ba")).toBeInTheDocument();
    expect(screen.getByText("1,812 sqft")).toBeInTheDocument();
    expect(screen.getByText("Built 1958")).toBeInTheDocument();
    expect(screen.getByText("Welcome to this charming home.")).toBeInTheDocument();
    expect(screen.getByText("Yuanyuan Estrada")).toBeInTheDocument();
    expect(screen.getByText("Real Broker")).toBeInTheDocument();
    // ArchitecturalStyle was null on the fixture - its row must not render
    expect(screen.queryByText("Architectural Style")).not.toBeInTheDocument();
    expect(screen.getByTitle("Map showing 2003 Lynbrook Avenue")).toBeInTheDocument();

    expect(fetchPropertyById).toHaveBeenCalledWith("1174572339", {
      signal: expect.any(Object),
    });
  });

  test("handles missing/null fields without crashing", async () => {
    fetchPropertyById.mockResolvedValue({
      L_ListingID: "42",
      L_Address: null,
      L_City: null,
      L_State: null,
      L_Zip: null,
      L_SystemPrice: null,
      L_Keyword2: null,
      LM_Dec_3: null,
      LM_Int2_3: null,
      YearBuilt: null,
      L_Remarks: null,
    });

    renderDetailPage("42");

    expect(await screen.findByText("Address unavailable")).toBeInTheDocument();
    expect(screen.getByText("Location unavailable")).toBeInTheDocument();
    expect(screen.getByText("Price unavailable")).toBeInTheDocument();
    expect(screen.getByText("Beds N/A")).toBeInTheDocument();
    expect(screen.getByText("Baths N/A")).toBeInTheDocument();
    expect(screen.getByText("Sqft N/A")).toBeInTheDocument();
    expect(screen.getByText("Year built N/A")).toBeInTheDocument();
    expect(screen.getByText("No description available.")).toBeInTheDocument();
    // no "other details" have a value, so that whole section is omitted
    expect(screen.queryByText("Property Details")).not.toBeInTheDocument();
    // no coordinates on this fixture - the map must not render (or crash)
    expect(screen.queryByText("Location")).not.toBeInTheDocument();
  });

  test("shows the backend's not-found message instead of crashing", async () => {
    fetchPropertyById.mockRejectedValue(
      new Error("No property found with listingID 9999999999"),
    );

    renderDetailPage("9999999999");

    expect(
      await screen.findByText(
        "Unable to load this property: No property found with listingID 9999999999",
      ),
    ).toBeInTheDocument();
  });

  test("shows the backend's invalid-id message instead of crashing", async () => {
    fetchPropertyById.mockRejectedValue(new Error("listingID must be 1-10 digits"));

    renderDetailPage("not-a-valid-id");

    expect(
      await screen.findByText("Unable to load this property: listingID must be 1-10 digits"),
    ).toBeInTheDocument();
  });

  test("provides a way back to the listings page", async () => {
    fetchPropertyById.mockResolvedValue(fullProperty);

    renderDetailPage("1174572339");

    await screen.findByText("2003 Lynbrook Avenue");
    expect(screen.getByRole("link", { name: /back to listings/i })).toHaveAttribute(
      "href",
      "/",
    );
  });

  test("shows a helpful message when there are no open houses", async () => {
    fetchPropertyById.mockResolvedValue(fullProperty);
    fetchOpenHouses.mockResolvedValue([]);

    renderDetailPage("1174572339");

    expect(await screen.findByText("No open houses scheduled")).toBeInTheDocument();
    expect(fetchOpenHouses).toHaveBeenCalledWith("1174572339", {
      signal: expect.any(Object),
    });
  });

  test("displays open houses with formatted date/time and remarks extracted from all_data", async () => {
    fetchPropertyById.mockResolvedValue(fullProperty);
    fetchOpenHouses.mockResolvedValue([
      {
        id: 1,
        OpenHouseDate: "2026-06-20T07:00:00.000Z",
        OH_StartTime: "14:00:00",
        OH_EndTime: "16:00:00",
        all_data: JSON.stringify({
          OpenHouseRemarks: "Welcome to this charming, light-filled home.",
        }),
      },
      {
        id: 2,
        OpenHouseDate: "2026-06-21T07:00:00.000Z",
        OH_StartTime: "13:00:00",
        OH_EndTime: "15:00:00",
        // real rows frequently have this as null
        all_data: JSON.stringify({ OpenHouseRemarks: null }),
      },
    ]);

    renderDetailPage("1174572339");

    expect(await screen.findByText("Saturday, June 20, 2026")).toBeInTheDocument();
    expect(screen.getByText("2:00 PM – 4:00 PM")).toBeInTheDocument();
    expect(
      screen.getByText("Welcome to this charming, light-filled home."),
    ).toBeInTheDocument();

    expect(screen.getByText("Sunday, June 21, 2026")).toBeInTheDocument();
    expect(screen.getByText("1:00 PM – 3:00 PM")).toBeInTheDocument();
  });

  test("handles a malformed all_data value without crashing the page", async () => {
    fetchPropertyById.mockResolvedValue(fullProperty);
    fetchOpenHouses.mockResolvedValue([
      {
        id: 1,
        OpenHouseDate: "2026-06-20T07:00:00.000Z",
        OH_StartTime: "14:00:00",
        OH_EndTime: "16:00:00",
        all_data: "{not valid json",
      },
    ]);

    renderDetailPage("1174572339");

    expect(await screen.findByText("Saturday, June 20, 2026")).toBeInTheDocument();
  });

  test("shows an error message if open houses fail to load, without blocking the rest of the page", async () => {
    fetchPropertyById.mockResolvedValue(fullProperty);
    fetchOpenHouses.mockRejectedValue(new Error("Failed to fetch open houses"));

    renderDetailPage("1174572339");

    expect(await screen.findByText("2003 Lynbrook Avenue")).toBeInTheDocument();
    expect(
      await screen.findByText("Unable to load open houses: Failed to fetch open houses"),
    ).toBeInTheDocument();
  });
});
