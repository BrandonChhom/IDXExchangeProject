// idx-internship/frontend/src/components/PropertySort.js

import "./PropertySort.css";

// The single source of truth for sorting on the client. Each option pairs the
// label the user sees with the exact sortBy/sortOrder the API expects, so the
// two can never drift apart, and the <select> only ever holds a value from
// this list. `value` is a plain string because that is what an <option> can
// carry; the API params are looked up from it rather than parsed out of it.
export const SORT_OPTIONS = [
  { value: "default", label: "Default", params: {} },
  { value: "price-asc", label: "Price: Low to High", params: { sortBy: "price", sortOrder: "asc" } },
  { value: "price-desc", label: "Price: High to Low", params: { sortBy: "price", sortOrder: "desc" } },
  { value: "date-desc", label: "Newest", params: { sortBy: "date", sortOrder: "desc" } },
  { value: "date-asc", label: "Oldest", params: { sortBy: "date", sortOrder: "asc" } },
  { value: "sqft-asc", label: "Sq Ft: Low to High", params: { sortBy: "sqft", sortOrder: "asc" } },
  { value: "sqft-desc", label: "Sq Ft: High to Low", params: { sortBy: "sqft", sortOrder: "desc" } },
  { value: "beds-asc", label: "Beds: Low to High", params: { sortBy: "beds", sortOrder: "asc" } },
  { value: "beds-desc", label: "Beds: High to Low", params: { sortBy: "beds", sortOrder: "desc" } },
];

// "Default" means "send no sort params at all", which preserves the API's
// original unsorted behaviour and is what filters reset back to
export const DEFAULT_SORT = "default";

// translates the selected option into the query params the API client sends
export function getSortParams(sortValue) {
  const option = SORT_OPTIONS.find((candidate) => candidate.value === sortValue);
  return option ? option.params : {};
}

// controlled component: ListingsPage owns the selected value, this only
// reports changes upward, mirroring how PropertyFilters reports its submit
function PropertySort({ value, onChange }) {
  return (
    <div className="property-sort">
      <label htmlFor="sort-by" className="property-sort__label">
        Sort by
      </label>
      <select
        id="sort-by"
        className="property-sort__select"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {SORT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export default PropertySort;
