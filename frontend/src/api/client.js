// idx-internship/frontend/src/api/client.js

// requests go to a relative /api/... path so the Create React App dev server
// proxy (see "proxy" in package.json) forwards them to the Express backend
// on http://localhost:5000 during local development
const PROPERTIES_ENDPOINT = "/api/properties";

// builds a query string from filter/pagination params, skipping any value
// that wasn't actually provided so the backend sees only real filters
function buildQueryString(params) {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === null || value === undefined || value === "") return;
    searchParams.set(key, value);
  });

  const queryString = searchParams.toString();
  return queryString ? `?${queryString}` : "";
}

// reads the backend's { error: "..." } shape when available, otherwise
// falls back to a generic message built from the HTTP status
async function extractErrorMessage(response) {
  try {
    const data = await response.json();
    if (data && typeof data.error === "string" && data.error.trim() !== "") {
      return data.error;
    }
  } catch {
    // response body wasn't valid JSON - fall through to the generic message
  }

  return `Request failed with status ${response.status}`;
}

// shared request/error handling for every endpoint below - each exported
// function only has to know its own URL, not how to fetch or report errors
async function requestJson(url, { signal } = {}) {
  let response;
  try {
    response = await fetch(url, { signal });
  } catch (networkError) {
    if (networkError.name === "AbortError") {
      throw networkError;
    }
    throw new Error("Unable to reach the server. Please confirm the backend is running.");
  }

  if (!response.ok) {
    throw new Error(await extractErrorMessage(response));
  }

  return response.json();
}

// fetches a page of properties from GET /api/properties
// params: pagination/filter values (e.g. { limit, offset, city })
// options.signal: optional AbortSignal so callers can cancel on unmount
export async function fetchProperties(params = {}, { signal } = {}) {
  const url = `${PROPERTIES_ENDPOINT}${buildQueryString(params)}`;
  return requestJson(url, { signal });
}

// fetches a single property from GET /api/properties/:id
export async function fetchPropertyById(id, { signal } = {}) {
  return requestJson(`${PROPERTIES_ENDPOINT}/${id}`, { signal });
}

// fetches a listing's open houses from GET /api/properties/:id/openhouses
// resolves to a plain array - unlike fetchProperties, this endpoint isn't
// wrapped in a { results: [...] } envelope
export async function fetchOpenHouses(id, { signal } = {}) {
  return requestJson(`${PROPERTIES_ENDPOINT}/${id}/openhouses`, { signal });
}
