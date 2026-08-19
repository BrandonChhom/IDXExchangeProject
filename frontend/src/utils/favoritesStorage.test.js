// idx-internship/frontend/src/utils/favoritesStorage.test.js

import {
  FAVORITES_STORAGE_KEY,
  readFavorites,
  writeFavorites,
  toFavoriteSnapshot,
} from "./favoritesStorage";

const apiProperty = {
  L_ListingID: "1174572339",
  L_Address: "2003 Lynbrook Avenue",
  L_City: "Hacienda Heights",
  L_State: "CA",
  L_Zip: "91745",
  L_SystemPrice: 950000,
  L_Keyword2: 5,
  LM_Dec_3: "3.0",
  LM_Int2_3: 1812,
  L_Photos: JSON.stringify([
    "https://example.com/1.jpg",
    "https://example.com/2.jpg",
    "https://example.com/3.jpg",
  ]),
  // fields the card never renders - these must not be persisted
  L_Remarks: "A very long description that would bloat storage".repeat(20),
  all_data: "{}",
};

beforeEach(() => {
  window.localStorage.clear();
});

describe("toFavoriteSnapshot", () => {
  test("keeps only the fields PropertyCard renders", () => {
    const snapshot = toFavoriteSnapshot(apiProperty);

    expect(Object.keys(snapshot).sort()).toEqual(
      [
        "L_Address",
        "L_City",
        "L_Keyword2",
        "L_ListingID",
        "L_Photos",
        "L_State",
        "L_SystemPrice",
        "LM_Dec_3",
        "LM_Int2_3",
      ].sort(),
    );
    expect(snapshot.L_Remarks).toBeUndefined();
    expect(snapshot.all_data).toBeUndefined();
  });

  test("trims the photo array so stored favorites stay small", () => {
    const snapshot = toFavoriteSnapshot(apiProperty);

    expect(JSON.parse(snapshot.L_Photos)).toEqual(["https://example.com/1.jpg"]);
    // the whole point of trimming: a snapshot must stay far smaller than the
    // raw API row it came from
    expect(JSON.stringify(snapshot).length).toBeLessThan(
      JSON.stringify(apiProperty).length / 2,
    );
  });

  test("keeps L_Photos parseable when the property has no photos", () => {
    expect(JSON.parse(toFavoriteSnapshot({ L_ListingID: "1" }).L_Photos)).toEqual([]);
    expect(
      JSON.parse(toFavoriteSnapshot({ L_ListingID: "1", L_Photos: null }).L_Photos),
    ).toEqual([]);
    expect(
      JSON.parse(
        toFavoriteSnapshot({ L_ListingID: "1", L_Photos: "{not json" }).L_Photos,
      ),
    ).toEqual([]);
  });

  test("accepts an already-parsed photo array", () => {
    const snapshot = toFavoriteSnapshot({
      L_ListingID: "1",
      L_Photos: ["https://example.com/a.jpg", "https://example.com/b.jpg"],
    });

    expect(JSON.parse(snapshot.L_Photos)).toEqual(["https://example.com/a.jpg"]);
  });
});

describe("readFavorites", () => {
  test("returns an empty list when nothing has been saved", () => {
    expect(readFavorites()).toEqual([]);
  });

  test("reads back what writeFavorites stored", () => {
    const snapshot = toFavoriteSnapshot(apiProperty);
    writeFavorites([snapshot]);

    expect(readFavorites()).toEqual([snapshot]);
  });

  test("recovers from malformed JSON instead of throwing", () => {
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, "{not valid json");

    expect(() => readFavorites()).not.toThrow();
    expect(readFavorites()).toEqual([]);
  });

  test("recovers when the stored value is valid JSON but not an array", () => {
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify({ oops: true }));
    expect(readFavorites()).toEqual([]);

    window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify("a string"));
    expect(readFavorites()).toEqual([]);

    window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(42));
    expect(readFavorites()).toEqual([]);
  });

  test("drops unusable entries but keeps the valid ones", () => {
    window.localStorage.setItem(
      FAVORITES_STORAGE_KEY,
      JSON.stringify([
        { L_ListingID: "1", L_Address: "Keep me" },
        null,
        "not an object",
        42,
        [],
        { L_Address: "no id, unusable" },
        { L_ListingID: "   " },
        { L_ListingID: "2", L_Address: "Keep me too" },
      ]),
    );

    // a partly corrupted list must not cost the user everything they saved
    expect(readFavorites()).toEqual([
      { L_ListingID: "1", L_Address: "Keep me" },
      { L_ListingID: "2", L_Address: "Keep me too" },
    ]);
  });

  test("de-duplicates repeated listing ids", () => {
    window.localStorage.setItem(
      FAVORITES_STORAGE_KEY,
      JSON.stringify([
        { L_ListingID: "1", L_Address: "First" },
        { L_ListingID: "1", L_Address: "Duplicate" },
      ]),
    );

    // duplicates would produce duplicate React keys in the favorites grid
    expect(readFavorites()).toHaveLength(1);
    expect(readFavorites()[0].L_Address).toBe("First");
  });

  test("returns an empty list when localStorage itself throws", () => {
    const getItemSpy = jest
      .spyOn(Storage.prototype, "getItem")
      .mockImplementation(() => {
        throw new Error("storage disabled");
      });

    expect(() => readFavorites()).not.toThrow();
    expect(readFavorites()).toEqual([]);

    getItemSpy.mockRestore();
  });
});

describe("writeFavorites", () => {
  test("reports success and persists the value", () => {
    expect(writeFavorites([{ L_ListingID: "1" }])).toBe(true);
    expect(window.localStorage.getItem(FAVORITES_STORAGE_KEY)).toBe(
      JSON.stringify([{ L_ListingID: "1" }]),
    );
  });

  test("reports failure without throwing when the quota is exceeded", () => {
    const setItemSpy = jest
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("QuotaExceededError");
      });

    // a failed save must never take down the page the user is looking at
    expect(() => writeFavorites([{ L_ListingID: "1" }])).not.toThrow();
    expect(writeFavorites([{ L_ListingID: "1" }])).toBe(false);

    setItemSpy.mockRestore();
  });
});
