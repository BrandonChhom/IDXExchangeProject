// idx-internship/frontend/src/api/client.test.js

import { fetchProperties, fetchPropertyById, fetchOpenHouses } from "./client";

// builds a minimal fetch Response stand-in - just the parts fetchProperties
// actually touches (ok, status, json())
function mockResponse({ ok = true, status = 200, body = {} } = {}) {
  return { ok, status, json: async () => body };
}

describe("fetchProperties", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("resolves with the parsed JSON body on a successful response", async () => {
    const payload = { total: 1, limit: 20, offset: 0, results: [{ L_ListingID: "1" }] };
    global.fetch = jest.fn().mockResolvedValue(mockResponse({ body: payload }));

    const data = await fetchProperties();

    expect(data).toEqual(payload);
  });

  test("builds a query string from provided params and omits empty ones", async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValue(mockResponse({ body: { total: 0, limit: 20, offset: 0, results: [] } }));

    await fetchProperties({ city: "Portland", zipcode: "", minPrice: "", beds: "3" });

    expect(global.fetch).toHaveBeenCalledWith(
      "/api/properties?city=Portland&beds=3",
      { signal: undefined },
    );
  });

  test("throws the backend's error message when the response is not ok", async () => {
    global.fetch = jest.fn().mockResolvedValue(
      mockResponse({
        ok: false,
        status: 400,
        body: { error: "limit must be an integer between 1 and 100" },
      }),
    );

    await expect(fetchProperties({ limit: "0" })).rejects.toThrow(
      "limit must be an integer between 1 and 100",
    );
  });

  test("throws a friendly error when the network request fails", async () => {
    global.fetch = jest.fn().mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(fetchProperties()).rejects.toThrow(
      "Unable to reach the server. Please confirm the backend is running.",
    );
  });
});

describe("fetchPropertyById", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("resolves with the parsed property and requests the right URL", async () => {
    const property = { L_ListingID: "1174572339", L_Address: "123 Main St" };
    global.fetch = jest.fn().mockResolvedValue(mockResponse({ body: property }));

    const data = await fetchPropertyById("1174572339");

    expect(data).toEqual(property);
    expect(global.fetch).toHaveBeenCalledWith("/api/properties/1174572339", {
      signal: undefined,
    });
  });

  test("throws the backend's error message when the property isn't found", async () => {
    global.fetch = jest.fn().mockResolvedValue(
      mockResponse({
        ok: false,
        status: 404,
        body: { error: "No property found with listingID 999" },
      }),
    );

    await expect(fetchPropertyById("999")).rejects.toThrow(
      "No property found with listingID 999",
    );
  });

  test("throws a friendly error when the network request fails", async () => {
    global.fetch = jest.fn().mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(fetchPropertyById("1174572339")).rejects.toThrow(
      "Unable to reach the server. Please confirm the backend is running.",
    );
  });
});

describe("fetchOpenHouses", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("resolves with the parsed array and requests the right URL", async () => {
    const openHouses = [{ id: 1, OpenHouseDate: "2026-06-20" }];
    global.fetch = jest.fn().mockResolvedValue(mockResponse({ body: openHouses }));

    const data = await fetchOpenHouses("1174572339");

    expect(data).toEqual(openHouses);
    expect(global.fetch).toHaveBeenCalledWith(
      "/api/properties/1174572339/openhouses",
      { signal: undefined },
    );
  });

  test("throws the backend's error message for an invalid listing ID", async () => {
    global.fetch = jest.fn().mockResolvedValue(
      mockResponse({
        ok: false,
        status: 400,
        body: { error: "listingID must be 1-10 digits" },
      }),
    );

    await expect(fetchOpenHouses("not-an-id")).rejects.toThrow(
      "listingID must be 1-10 digits",
    );
  });

  test("throws a friendly error when the network request fails", async () => {
    global.fetch = jest.fn().mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(fetchOpenHouses("1174572339")).rejects.toThrow(
      "Unable to reach the server. Please confirm the backend is running.",
    );
  });
});
