// idx-internship/frontend/src/components/PropertyFilters.js

import { useState } from "react";
import "./PropertyFilters.css";

// all fields start empty; empty strings are what the <input>/<select>
// elements need for a controlled, blank starting value
const INITIAL_FILTERS = {
  city: "",
  zipcode: "",
  minPrice: "",
  maxPrice: "",
  beds: "",
  baths: "",
};

// PropertyFilters owns the "draft" values the user is currently typing.
// It never fetches anything itself - it just reports finished decisions
// (submit / clear) up to ListingsPage via the two callback props.
function PropertyFilters({ onSearch, onClear }) {
  const [draftFilters, setDraftFilters] = useState(INITIAL_FILTERS);

  // one handler for every field: read the input's `name` to know which key
  // of the filters object to update, and spread the rest so we don't lose
  // the other fields (state must be replaced, not mutated)
  function handleChange(event) {
    const { name, value } = event.target;
    setDraftFilters((previous) => ({ ...previous, [name]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    onSearch(draftFilters);
  }

  function handleClear() {
    setDraftFilters(INITIAL_FILTERS);
    onClear();
  }

  return (
    <form className="property-filters" onSubmit={handleSubmit}>
      <div className="property-filters__field">
        <label htmlFor="filter-city">City</label>
        <input
          id="filter-city"
          name="city"
          type="text"
          value={draftFilters.city}
          onChange={handleChange}
        />
      </div>

      <div className="property-filters__field">
        <label htmlFor="filter-zipcode">ZIP Code</label>
        <input
          id="filter-zipcode"
          name="zipcode"
          type="text"
          value={draftFilters.zipcode}
          onChange={handleChange}
        />
      </div>

      <div className="property-filters__field">
        <label htmlFor="filter-min-price">Min Price</label>
        <input
          id="filter-min-price"
          name="minPrice"
          type="number"
          min="0"
          value={draftFilters.minPrice}
          onChange={handleChange}
        />
      </div>

      <div className="property-filters__field">
        <label htmlFor="filter-max-price">Max Price</label>
        <input
          id="filter-max-price"
          name="maxPrice"
          type="number"
          min="0"
          value={draftFilters.maxPrice}
          onChange={handleChange}
        />
      </div>

      <div className="property-filters__field">
        <label htmlFor="filter-beds">Beds</label>
        <select
          id="filter-beds"
          name="beds"
          value={draftFilters.beds}
          onChange={handleChange}
        >
          <option value="">Any</option>
          <option value="1">1</option>
          <option value="2">2</option>
          <option value="3">3</option>
          <option value="4">4</option>
          <option value="5">5</option>
        </select>
      </div>

      <div className="property-filters__field">
        <label htmlFor="filter-baths">Baths</label>
        <select
          id="filter-baths"
          name="baths"
          value={draftFilters.baths}
          onChange={handleChange}
        >
          <option value="">Any</option>
          <option value="1">1</option>
          <option value="1.5">1.5</option>
          <option value="2">2</option>
          <option value="2.5">2.5</option>
          <option value="3">3</option>
          <option value="3.5">3.5</option>
          <option value="4">4</option>
        </select>
      </div>

      <div className="property-filters__actions">
        <button type="submit" className="property-filters__submit">
          Search
        </button>
        <button
          type="button"
          className="property-filters__clear"
          onClick={handleClear}
        >
          Clear Filters
        </button>
      </div>
    </form>
  );
}

export default PropertyFilters;
