// idx-internship/backend/src/routes/propertiesRoutes.test.js

import { jest } from "@jest/globals";

// The database pool is replaced with a mock so these tests never need MySQL
// or Docker: they assert on the SQL this route *generates* and on the
// validation it performs, which is exactly the behaviour sorting introduced.
// unstable_mockModule is the ESM equivalent of jest.mock - it has to run
// before app.js is imported, hence the dynamic imports below.
const mockQuery = jest.fn();

jest.unstable_mockModule("../db.js", () => ({
  default: { query: mockQuery },
}));

const { default: app } = await import("../app.js");
const { default: request } = await import("supertest");

// the route runs a COUNT query first, then the SELECT for the current page
function mockCountThenRows(total = 1, rows = [{ L_ListingID: "1" }]) {
  mockQuery
    .mockResolvedValueOnce([[{ total }]])
    .mockResolvedValueOnce([rows]);
}

// the SELECT is always the route's second pool.query call
function getSelectSql() {
  return mockQuery.mock.calls[1][0];
}

function getSelectValues() {
  return mockQuery.mock.calls[1][1];
}

beforeEach(() => {
  mockQuery.mockReset();
});

describe("GET /api/properties - sorting", () => {
  test("adds no ORDER BY when the client sends no sort options", async () => {
    mockCountThenRows();

    const response = await request(app).get("/api/properties?limit=5");

    expect(response.status).toBe(200);
    expect(getSelectSql()).not.toMatch(/ORDER BY/i);
  });

  test("sorts by price ascending", async () => {
    mockCountThenRows();

    const response = await request(app).get(
      "/api/properties?sortBy=price&sortOrder=asc",
    );

    expect(response.status).toBe(200);
    expect(getSelectSql()).toMatch(/ORDER BY L_SystemPrice ASC, id ASC/);
  });

  test("sorts by price descending", async () => {
    mockCountThenRows();

    await request(app).get("/api/properties?sortBy=price&sortOrder=desc");

    expect(getSelectSql()).toMatch(/ORDER BY L_SystemPrice DESC, id DESC/);
  });

  test("maps every supported sortBy alias to its RETS column", async () => {
    const expectedColumns = {
      price: "L_SystemPrice",
      date: "ListingContractDate",
      sqft: "LM_Int2_3",
      beds: "L_Keyword2",
    };

    for (const [alias, column] of Object.entries(expectedColumns)) {
      mockQuery.mockReset();
      mockCountThenRows();

      const response = await request(app).get(`/api/properties?sortBy=${alias}`);

      expect(response.status).toBe(200);
      expect(getSelectSql()).toMatch(new RegExp(`ORDER BY ${column} ASC, id ASC`));
    }
  });

  test("defaults to ascending when sortOrder is omitted", async () => {
    mockCountThenRows();

    await request(app).get("/api/properties?sortBy=sqft");

    expect(getSelectSql()).toMatch(/ORDER BY LM_Int2_3 ASC, id ASC/);
  });

  test("accepts sortBy/sortOrder case-insensitively", async () => {
    mockCountThenRows();

    await request(app).get("/api/properties?sortBy=PRICE&sortOrder=DESC");

    expect(getSelectSql()).toMatch(/ORDER BY L_SystemPrice DESC, id DESC/);
  });

  test("appends a unique id tie-breaker so paging cannot repeat rows", async () => {
    mockCountThenRows();

    // beds has only ~27 distinct values across 53k rows, so without a
    // unique final sort key MySQL may order tied rows differently per query
    await request(app).get("/api/properties?sortBy=beds&sortOrder=desc");

    expect(getSelectSql()).toMatch(/ORDER BY L_Keyword2 DESC, id DESC/);
  });

  test("points the tie-breaker the same way as the primary sort", async () => {
    // this is a performance contract, not a cosmetic one: InnoDB appends the
    // primary key to secondary indexes, so "col DESC, id DESC" can be served
    // by a backward index scan (20 rows), while "col DESC, id ASC" matches no
    // index ordering and forces a full scan + filesort of every row.
    // Verified with EXPLAIN against the real table - see
    // sql/week9_sorting_indexes.sql.
    for (const order of ["asc", "desc"]) {
      mockQuery.mockReset();
      mockCountThenRows();

      await request(app).get(`/api/properties?sortBy=price&sortOrder=${order}`);

      const orderByMatch = getSelectSql().match(/ORDER BY \S+ (ASC|DESC), id (ASC|DESC)/);

      expect(orderByMatch).not.toBeNull();
      expect(orderByMatch[1]).toBe(orderByMatch[2]);
    }
  });
});

describe("GET /api/properties - sorting validation", () => {
  test("rejects an unknown sortBy with 400", async () => {
    const response = await request(app).get("/api/properties?sortBy=bathrooms");

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("sortBy must be one of: price, date, sqft, beds");
    expect(mockQuery).not.toHaveBeenCalled();
  });

  test("rejects a raw column name, not just a nonsense word", async () => {
    // a client must not be able to sort by an arbitrary column just because
    // that column happens to exist
    const response = await request(app).get("/api/properties?sortBy=L_SystemPrice");

    expect(response.status).toBe(400);
    expect(mockQuery).not.toHaveBeenCalled();
  });

  test("rejects a SQL injection attempt in sortBy", async () => {
    const response = await request(app).get(
      "/api/properties?sortBy=price;DROP TABLE rets_property",
    );

    expect(response.status).toBe(400);
    expect(mockQuery).not.toHaveBeenCalled();
  });

  test("rejects an invalid sortOrder with 400", async () => {
    const response = await request(app).get(
      "/api/properties?sortBy=price&sortOrder=sideways",
    );

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("sortOrder must be one of: asc, desc");
    expect(mockQuery).not.toHaveBeenCalled();
  });

  test("rejects a SQL injection attempt in sortOrder", async () => {
    const response = await request(app).get(
      "/api/properties?sortBy=price&sortOrder=ASC, (SELECT 1)",
    );

    expect(response.status).toBe(400);
    expect(mockQuery).not.toHaveBeenCalled();
  });

  test("rejects an invalid sortOrder even when sortBy is absent", async () => {
    const response = await request(app).get("/api/properties?sortOrder=sideways");

    expect(response.status).toBe(400);
    expect(mockQuery).not.toHaveBeenCalled();
  });
});

describe("GET /api/properties - sorting combined with filters and paging", () => {
  test("keeps parameterized filters while sorting", async () => {
    mockCountThenRows();

    const response = await request(app).get(
      "/api/properties?city=Portland&minPrice=200000&sortBy=price&sortOrder=desc",
    );

    expect(response.status).toBe(200);

    const sql = getSelectSql();
    // filters still use ? placeholders - sorting must not turn them into
    // inlined literals
    expect(sql).toMatch(/LOWER\(TRIM\(L_City\)\) = LOWER\(TRIM\(\?\)\)/);
    expect(sql).toMatch(/L_SystemPrice >= \?/);
    expect(sql).toMatch(/ORDER BY L_SystemPrice DESC, id DESC/);
    // WHERE has to come before ORDER BY, which has to come before LIMIT
    expect(sql.indexOf("WHERE")).toBeLessThan(sql.indexOf("ORDER BY"));
    expect(sql.indexOf("ORDER BY")).toBeLessThan(sql.indexOf("LIMIT"));

    expect(getSelectValues()).toEqual(["Portland", 200000, 20, 0]);
  });

  test("applies sorting and pagination together", async () => {
    mockCountThenRows(100);

    const response = await request(app).get(
      "/api/properties?limit=20&offset=40&sortBy=price&sortOrder=asc",
    );

    expect(response.status).toBe(200);
    expect(getSelectSql()).toMatch(/ORDER BY L_SystemPrice ASC, id ASC/);
    expect(getSelectValues()).toEqual([20, 40]);
    expect(response.body.offset).toBe(40);
  });

  test("still rejects invalid pagination when sorting is valid", async () => {
    const response = await request(app).get(
      "/api/properties?limit=0&sortBy=price",
    );

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("limit must be an integer between 1 and 100");
  });
});

describe("GET /api/properties - existing behaviour is preserved", () => {
  test("returns the documented response shape with no query params", async () => {
    mockCountThenRows(87, [{ L_ListingID: "1", L_City: "Portland" }]);

    const response = await request(app).get("/api/properties");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      total: 87,
      limit: 20,
      offset: 0,
      results: [{ L_ListingID: "1", L_City: "Portland" }],
    });
  });

  test("still validates existing filters", async () => {
    const response = await request(app).get("/api/properties?beds=abc");

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("beds must be a non-negative integer");
  });

  test("still rejects minPrice greater than maxPrice", async () => {
    const response = await request(app).get(
      "/api/properties?minPrice=900000&maxPrice=100000",
    );

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("minPrice cannot be greater than maxPrice");
  });

  test("returns 500 when the database query fails", async () => {
    mockQuery.mockRejectedValueOnce(new Error("connection lost"));

    const response = await request(app).get("/api/properties?sortBy=price");

    expect(response.status).toBe(500);
    expect(response.body.error).toBe("Failed to fetch properties");
  });
});
