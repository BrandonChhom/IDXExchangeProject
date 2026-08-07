// idx-internship/frontend/src/utils/parseOpenHouseRemarks.test.js

import { parseOpenHouseRemarks } from "./parseOpenHouseRemarks";

describe("parseOpenHouseRemarks", () => {
  test("extracts OpenHouseRemarks from a JSON string (the real API shape)", () => {
    const allData = JSON.stringify({
      OpenHouseDate: "2026-06-20",
      OpenHouseRemarks: "Welcome to this charming home.",
      OpenHouseStatus: "Active",
    });

    expect(parseOpenHouseRemarks(allData)).toBe("Welcome to this charming home.");
  });

  test("returns null when OpenHouseRemarks is null (the common real-world case)", () => {
    const allData = JSON.stringify({ OpenHouseDate: "2026-06-20", OpenHouseRemarks: null });

    expect(parseOpenHouseRemarks(allData)).toBeNull();
  });

  test("returns null when all_data is malformed JSON", () => {
    expect(parseOpenHouseRemarks("{not valid json")).toBeNull();
  });

  test("returns null when all_data is null, undefined, or an empty string", () => {
    expect(parseOpenHouseRemarks(null)).toBeNull();
    expect(parseOpenHouseRemarks(undefined)).toBeNull();
    expect(parseOpenHouseRemarks("")).toBeNull();
  });

  test("returns null when OpenHouseRemarks is a blank string", () => {
    const allData = JSON.stringify({ OpenHouseRemarks: "   " });

    expect(parseOpenHouseRemarks(allData)).toBeNull();
  });

  test("handles an already-parsed object defensively", () => {
    expect(parseOpenHouseRemarks({ OpenHouseRemarks: "Already an object" })).toBe(
      "Already an object",
    );
  });
});
