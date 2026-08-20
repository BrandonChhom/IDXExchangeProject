// idx-internship/backend/src/routes/propertiesRoutes.js

// Block 1: import and router
import express from "express";
import pool from "../db.js";

// router for all property related API endpoints
const router = express.Router();

// Block 2: validate optional text
// checks text filters like city and zipcode
// removes whitespace and checks if they are non-empty strings
function validateOptionalText(value, name) {
  if (value === undefined) {
    return { valid: true }; // missing filters are allowed bc all property filters are optional
  }

  if (typeof value !== "string") {
    return {
      valid: false,
      error: `${name} must be a non-empty string`,
    };
  }

  // removes whitespace from beginning and end of string
  const trimmedValue = value.trim();

  // reject unexpected values and string containing only whitespace
  if (trimmedValue === "") {
    return {
      valid: false,
      error: `${name} must be a non-empty string`,
    };
  }
  // return clean value so code doesn't use raw request input
  return {
    valid: true,
    value: trimmedValue,
  };
}

// Block 3: validate optional number
// checks numeric filters like minPrice maxPrice beds baths
function validateOptionalNumber(value, name, { integerRequired = false } = {}) {
  if (value === undefined) {
    return { valid: true };
  }

  if (typeof value !== "string") {
    return {
      valid: false,
      error: integerRequired
        ? `${name} must be a non-negative integer`
        : `${name} must be a non-negative number`,
    };
  }

  const trimmedValue = value.trim();

  // reject empty string or else nummer() will icorrectly convert to 0
  if (trimmedValue === "") {
    return {
      valid: false,
      error: integerRequired
        ? `${name} must be a non-negative integer`
        : `${name} must be a non-negative number`,
    };
  }
  // string to number conversion
  const parsedValue = Number(trimmedValue);

  // rejcts bad inputs like NaN, abc, Infinity
  if (
    !Number.isFinite(parsedValue) ||
    parsedValue < 0 ||
    (integerRequired && !Number.isInteger(parsedValue)) // rejects decimal if int required
  ) {
    return {
      valid: false,
      error: integerRequired
        ? `${name} must be a non-negative integer`
        : `${name} must be a non-negative number`,
    };
  }

  // sucessful results!
  return {
    valid: true,
    value: parsedValue,
  };
}

// Block 3.4: sorting whitelist
// SQL identifiers (column names) cannot be sent as `?` placeholders the way
// values can - a prepared statement would quote them as a literal string
// instead of treating them as a column. The only safe way to let the client
// influence ORDER BY is to never use their input directly: the client sends
// a short alias, and we look up the real column name in this fixed map. Any
// alias that isn't a key here is rejected, so no client-controlled text can
// ever reach the SQL string.
const SORTABLE_COLUMNS = {
  price: "L_SystemPrice",
  // ListingContractDate is the RETS "date listed" field. It is a true DATE
  // column and is populated on all 53,122 rows, unlike OnMarketDate which
  // has gaps.
  date: "ListingContractDate",
  sqft: "LM_Int2_3",
  beds: "L_Keyword2",
};

const SORT_ORDERS = {
  asc: "ASC",
  desc: "DESC",
};

const DEFAULT_SORT_ORDER = "ASC";

// resolves the client's sortBy/sortOrder into a literal ORDER BY fragment
// built only from values this module controls
function validateSort(rawSortBy, rawSortOrder) {
  let sortOrder = DEFAULT_SORT_ORDER;

  if (rawSortOrder !== undefined) {
    if (typeof rawSortOrder !== "string") {
      return { valid: false, error: "sortOrder must be one of: asc, desc" };
    }

    const normalizedOrder = SORT_ORDERS[rawSortOrder.trim().toLowerCase()];

    if (normalizedOrder === undefined) {
      return { valid: false, error: "sortOrder must be one of: asc, desc" };
    }

    sortOrder = normalizedOrder;
  }

  // sortOrder is still validated on its own above, so a bad sortOrder is
  // reported even when no sortBy was sent
  if (rawSortBy === undefined) {
    return { valid: true, orderByClause: "" };
  }

  if (typeof rawSortBy !== "string") {
    return {
      valid: false,
      error: `sortBy must be one of: ${Object.keys(SORTABLE_COLUMNS).join(", ")}`,
    };
  }

  const column = SORTABLE_COLUMNS[rawSortBy.trim().toLowerCase()];

  if (column === undefined) {
    return {
      valid: false,
      error: `sortBy must be one of: ${Object.keys(SORTABLE_COLUMNS).join(", ")}`,
    };
  }

  // id is appended as a tie-breaker: sort columns like beds or sqft have
  // thousands of duplicate values, and without a unique final key MySQL is
  // free to order tied rows differently between queries - which makes
  // LIMIT/OFFSET paging repeat or skip rows across pages.
  //
  // The tie-breaker deliberately follows the same direction as the primary
  // sort. InnoDB silently appends the primary key to every secondary index,
  // so idx_L_SystemPrice is physically (L_SystemPrice, id) - meaning
  // "ORDER BY L_SystemPrice DESC, id DESC" can be answered by scanning that
  // index backwards and stopping after LIMIT rows. Mixing directions
  // ("... DESC, id ASC") matches no index ordering, so MySQL falls back to
  // a full scan plus filesort of all 53k rows. Either direction is equally
  // deterministic for paging, so we pick the one the indexes can serve.
  return {
    valid: true,
    orderByClause: ` ORDER BY ${column} ${sortOrder}, id ${sortOrder}`,
  };
}

// Block 3.5: Validating Listing ID

function validateListingID(value) {
  if (typeof value !== "string") {
    return {
      valid: false,
      error: "listingID must be a non-empty string",
    };
  }

  const trimmedValue = value.trim();

  if (!/^\d+$/.test(trimmedValue) || trimmedValue.length > 10) {
    return {
      valid: false,
      error: "listingID must be 1-10 digits",
    };
  }

  return {
    valid: true,
    value: trimmedValue,
  };
}

// Block 4: starting route and pagination
router.get("/", async (request, response) => {
  // handle property search requests with optional filters and pagination

  // reads pagination values from url
  // default values for limit and offset if not provided in query
  let limit = request.query.limit === undefined ? 20 : request.query.limit;
  let offset = request.query.offset === undefined ? 0 : request.query.offset;

  // convert string to num
  if (typeof limit === "string") {
    limit = Number(limit);
  }
  // same here for offset
  if (typeof offset === "string") {
    offset = Number(offset);
  }

  // rejects invalid limit and offset values like abc, 0, 2.5, 200
  // valid limits is 1-100 and valid offsets is 0 or greater
  // also sends back error message to client if invalid values & stops function immediately
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    return response.status(400).json({
      error: "limit must be an integer between 1 and 100",
    });
  }

  if (!Number.isInteger(offset) || offset < 0) {
    return response.status(400).json({
      error: "offset must be an integer greater than or equal to 0",
    });
  }

  // Block 5: validate filters and build query
  // stores filters that have already been checked and cleaned
  const filters = {};
  // request.query -> raw input from url
  // filters -> checked input thats safe enough to use

  // Block 6: validate city and zipcode
  if (request.query.city !== undefined) {
    const cityValidation = validateOptionalText(request.query.city, "city");

    if (!cityValidation.valid) {
      return response.status(400).json({ error: cityValidation.error });
    }

    filters.city = cityValidation.value;
  }

  if (request.query.zipcode !== undefined) {
    const zipcodeValidation = validateOptionalText(
      request.query.zipcode,
      "zipcode",
    );

    if (!zipcodeValidation.valid) {
      return response.status(400).json({ error: zipcodeValidation.error });
    }

    filters.zipcode = zipcodeValidation.value;
  }

  // Block 7: validate minPrice, maxPrice, beds, baths aka number filters
  const minPriceValidation = validateOptionalNumber(
    request.query.minPrice,
    "minPrice",
    { integerRequired: true },
  );
  const maxPriceValidation = validateOptionalNumber(
    request.query.maxPrice,
    "maxPrice",
    { integerRequired: true },
  );
  const bedsValidation = validateOptionalNumber(request.query.beds, "beds", {
    integerRequired: true,
  });
  const bathsValidation = validateOptionalNumber(request.query.baths, "baths");

  // Block 8: stopping on invalid numbers
  if (!minPriceValidation.valid) {
    return response.status(400).json({ error: minPriceValidation.error });
  }

  if (!maxPriceValidation.valid) {
    return response.status(400).json({ error: maxPriceValidation.error });
  }

  if (!bedsValidation.valid) {
    return response.status(400).json({ error: bedsValidation.error });
  }

  if (!bathsValidation.valid) {
    return response.status(400).json({ error: bathsValidation.error });
  }

  // Block 9: comparing min and max price if provided
  // returning error if minPrice is greater than maxPrice
  if (
    minPriceValidation.value !== undefined &&
    maxPriceValidation.value !== undefined &&
    minPriceValidation.value > maxPriceValidation.value
  ) {
    return response.status(400).json({
      error: "minPrice cannot be greater than maxPrice",
    });
  }

  // Block 10: saving validated numbers to filters object
  // if users provided it
  if (minPriceValidation.value !== undefined) {
    filters.minPrice = minPriceValidation.value;
  }

  if (maxPriceValidation.value !== undefined) {
    filters.maxPrice = maxPriceValidation.value;
  }

  if (bedsValidation.value !== undefined) {
    filters.beds = bedsValidation.value;
  }

  if (bathsValidation.value !== undefined) {
    filters.baths = bathsValidation.value;
  }

  // Block 11: Buidling sql condtions and matching parameter values for prepared statement
  const conditions = [];
  const values = [];

  // push condition/rule then value
  if (filters.city !== undefined) {
    // normalize city casing and surrounding whitespace on both sides.
    conditions.push("LOWER(TRIM(L_City)) = LOWER(TRIM(?))");
    values.push(filters.city);
  }

  if (filters.zipcode !== undefined) {
    conditions.push("L_Zip = ?");
    values.push(filters.zipcode);
  }

  if (filters.minPrice !== undefined) {
    conditions.push("L_SystemPrice >= ?");
    values.push(filters.minPrice);
  }

  if (filters.maxPrice !== undefined) {
    conditions.push("L_SystemPrice <= ?");
    values.push(filters.maxPrice);
  }

  if (filters.beds !== undefined) {
    conditions.push("L_Keyword2 = ?");
    values.push(filters.beds);
  }

  if (filters.baths !== undefined) {
    conditions.push("LM_Dec_3 = ?");
    values.push(filters.baths);
  }

  // Block 12: building where clause and executing query
  let whereClause = "";
  // joining all active filer rules (must be true) with AND or else leave query unfiltered
  if (conditions.length > 0) {
    whereClause = ` WHERE ${conditions.join(" AND ")}`;
  }

  // Block 12.5: sorting
  // resolved after the filters so an invalid sort is reported the same way
  // as an invalid filter, and stays empty when the client sends no sortBy
  // (preserving the original unsorted behaviour of this endpoint)
  const sortValidation = validateSort(
    request.query.sortBy,
    request.query.sortOrder,
  );

  if (!sortValidation.valid) {
    return response.status(400).json({ error: sortValidation.error });
  }

  const orderByClause = sortValidation.orderByClause;

  // Block 13: counting total results for pagination

  try {
    const countQuery = `SELECT COUNT(*) AS total FROM rets_property${whereClause}`;
    const [countResults] = await pool.query(countQuery, values); // send the count query and its values to mysql then wait for answer
    const total = countResults[0]?.total ?? 0; // use returned total or zero if missing

    // Block 14: property query
    // no more using select * to avoid returning unecessary data
    // only return the fields that are needed for the client to display the property list
    const selectQuery = `
  SELECT
    L_ListingID,
    L_Address,
    L_City,
    L_State,
    L_Zip,
    L_SystemPrice,
    L_Keyword2,
    LM_Dec_3,
    LM_Int2_3,
    L_Photos,
    LMD_MP_Latitude,
    LMD_MP_Longitude
  FROM rets_property
  ${whereClause}${orderByClause}
  LIMIT ? OFFSET ?
`; // append limit and offset to the end of the query so that mysql can paginate results

    // Block 15: reading query results
    const [results] = await pool.query(selectQuery, [...values, limit, offset]);

    // Block 16: sending back results to client
    // return total number of matches and the current page of results
    return response.status(200).json({
      total,
      limit,
      offset,
      results,
    });
  } catch (error) {
    console.error("Failed to fetch properties", error.message);
    return response.status(500).json({
      error: "Failed to fetch properties",
    });
  }
});

// Block 17: get open houses for a listing ID
// registered above /:id so it doesn't get shadowed by the generic ID route
router.get("/:id/openhouses", async (request, response) => {
  const idCheck = validateListingID(request.params.id);

  if (!idCheck.valid) {
    return response.status(400).json({ error: idCheck.error });
  }

  try {
    // confirm the property exists before looking for its open houses
    const [propertyRows] = await pool.query(
      "SELECT L_ListingID FROM rets_property WHERE L_ListingID = ?",
      [idCheck.value],
    );

    if (propertyRows.length === 0) {
      return response.status(404).json({
        error: `No property found with listingID ${idCheck.value}`,
      });
    }

    // ordered by date first, then start time within that date
    const [openHouseRows] = await pool.query(
      "SELECT * FROM rets_openhouse WHERE L_ListingID = ? ORDER BY OpenHouseDate, OH_StartTime",
      [idCheck.value],
    );

    return response.status(200).json(openHouseRows);
  } catch (error) {
    console.error("Failed to fetch open houses", error.message);
    return response.status(500).json({
      error: "Failed to fetch open houses",
    });
  }
});

// Block 18: get a single property by listing ID
router.get("/:id", async (request, response) => {
  const idCheck = validateListingID(request.params.id);

  if (!idCheck.valid) {
    return response.status(400).json({ error: idCheck.error });
  }

  try {
    const [rows] = await pool.query(
      "SELECT * FROM rets_property WHERE L_ListingID = ?",
      [idCheck.value],
    );

    if (rows.length === 0) {
      return response.status(404).json({
        error: `No property found with listingID ${idCheck.value}`,
      });
    }

    return response.status(200).json(rows[0]);
  } catch (error) {
    console.error("Failed to fetch property", error.message);
    return response.status(500).json({
      error: "Failed to fetch property",
    });
  }
});

export default router;
