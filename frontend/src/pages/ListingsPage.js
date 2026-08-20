// idx-internship/frontend/src/pages/ListingsPage.js

import { useEffect, useRef, useState } from "react";
import { fetchProperties } from "../api/client";
import PropertyCard from "../components/PropertyCard";
import PropertyFilters from "../components/PropertyFilters";
import PropertySort, { DEFAULT_SORT, getSortParams } from "../components/PropertySort";
import Pagination from "../components/Pagination";
import ListingsMap from "../components/ListingsMap";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { formatNumber } from "../utils/formatters";
import "./ListingsPage.css";

const PAGE_LIMIT = 20;

// the map loads a real, billed Google Maps script and needs real width to
// be useful next to a 4-column card grid - below this it simply never mounts
const MAP_BREAKPOINT = "(min-width: 1440px)";

function ListingsPage() {
  const [properties, setProperties] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [appliedFilters, setAppliedFilters] = useState({});
  const [currentPage, setCurrentPage] = useState(1);
  const [sort, setSort] = useState(DEFAULT_SORT);
  const [hoveredId, setHoveredId] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const cardRefs = useRef({});
  const showMap = useMediaQuery(MAP_BREAKPOINT);

  const offset = (currentPage - 1) * PAGE_LIMIT;
  const totalPages = Math.ceil(total / PAGE_LIMIT);

  // re-runs whenever appliedFilters, sort or currentPage changes (a new
  // search, a clear, a sort change, or a page change). React always runs
  // this effect's cleanup - which aborts the in-flight request - before
  // starting the next run, so a stale request from a previous
  // search/sort/page can never resolve after a newer one has started.
  //
  // `sort` is a plain string rather than the params object it maps to: an
  // object literal would be a new reference on every render and re-trigger
  // this effect endlessly, whereas a string compares by value.
  useEffect(() => {
    const controller = new AbortController();

    async function loadProperties() {
      setLoading(true);
      setError(null);

      try {
        const data = await fetchProperties(
          { limit: PAGE_LIMIT, offset, ...appliedFilters, ...getSortParams(sort) },
          { signal: controller.signal },
        );
        setProperties(data.results);
        setTotal(data.total);
        // a highlighted pin/card from the previous result set would
        // otherwise point at a listing that's no longer even on screen
        setSelectedId(null);
        setHoveredId(null);
      } catch (fetchError) {
        // request was cancelled by the cleanup below (component unmounted,
        // or a newer search/clear/sort/page change started) - not a real
        // error, nothing to show
        if (fetchError.name === "AbortError") return;
        setError(fetchError.message);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadProperties();

    return () => controller.abort();
  }, [appliedFilters, offset, sort]);

  const hasActiveFilters = Object.values(appliedFilters).some(
    (value) => value !== "" && value !== null && value !== undefined,
  );

  const emptyMessage = hasActiveFilters
    ? "No properties match your current filters."
    : "No properties found.";

  const rangeStart = total === 0 ? 0 : offset + 1;
  const rangeEnd = Math.min(offset + properties.length, total);

  // All three setters run inside the same event handler, so React batches
  // them into a single re-render - the fetch effect above sees one combined
  // change and fires exactly one request, not one per piece of state.
  //
  // A new search resets both the page and the sort: the previous ordering
  // belonged to the previous result set, and page 5 may not exist in the new
  // one.
  function handleSearch(filters) {
    setAppliedFilters(filters);
    setCurrentPage(1);
    setSort(DEFAULT_SORT);
  }

  function handleClear() {
    setAppliedFilters({});
    setCurrentPage(1);
    setSort(DEFAULT_SORT);
  }

  // sorting reorders the entire result set, so the old page number no longer
  // points at the same rows - go back to page 1. The filters stay untouched.
  function handleSortChange(nextSort) {
    setSort(nextSort);
    setCurrentPage(1);
  }

  // note there is deliberately no sort reset here: paging must preserve the
  // active ordering
  function handlePageChange(page) {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // clicking a pin on the map highlights and scrolls to its card
  function handlePinClick(id) {
    setSelectedId(id);
    cardRefs.current[id]?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  // guarded so a leave event for a card the mouse has already left (fast
  // pointer movement between adjacent cards) can't clear a newer hover
  function handleCardMouseLeave(id) {
    setHoveredId((current) => (current === id ? null : current));
  }

  return (
    <main className={showMap ? "listings-page listings-page--with-map" : "listings-page"}>
      <h1 className="listings-page__title">Property Listings</h1>

      <PropertyFilters onSearch={handleSearch} onClear={handleClear} />

      {/* the sort control stays mounted while a request is in flight - if it
          were inside the !loading branch it would vanish and reappear on
          every page change, sort change and search. Only the count text,
          which would otherwise show stale numbers, waits for the response. */}
      {!error && (
        <div className="listings-page__results-bar">
          {loading ? (
            <p className="listings-page__count">Loading properties…</p>
          ) : (
            <p className="listings-page__count">
              Showing {formatNumber(rangeStart) ?? 0}–{formatNumber(rangeEnd) ?? 0} of{" "}
              {formatNumber(total) ?? 0} properties
            </p>
          )}

          <PropertySort value={sort} onChange={handleSortChange} />
        </div>
      )}

      {!loading && error && (
        <p className="listings-page__status listings-page__status--error">
          Unable to load properties: {error}
        </p>
      )}

      {!loading && !error && (
        <>
          {properties.length === 0 ? (
            <p className="listings-page__status">{emptyMessage}</p>
          ) : (
            <div className="listings-page__body">
              <div className="listings-page__main">
                <div className="listings-page__grid">
                  {properties.map((property) => (
                    <div
                      key={property.L_ListingID}
                      ref={(element) => {
                        cardRefs.current[property.L_ListingID] = element;
                      }}
                      className={
                        selectedId === property.L_ListingID
                          ? "listings-page__card listings-page__card--selected"
                          : "listings-page__card"
                      }
                      onMouseEnter={() => setHoveredId(property.L_ListingID)}
                      onMouseLeave={() => handleCardMouseLeave(property.L_ListingID)}
                    >
                      <PropertyCard property={property} />
                    </div>
                  ))}
                </div>

                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={handlePageChange}
                />
              </div>

              {/* only mounts above MAP_BREAKPOINT - narrower viewports never
                  load the Maps script or issue its billed request at all */}
              {showMap && (
                <div className="listings-page__map-panel">
                  <ListingsMap
                    properties={properties}
                    activeId={hoveredId ?? selectedId}
                    onPinClick={handlePinClick}
                  />
                </div>
              )}
            </div>
          )}
        </>
      )}
    </main>
  );
}

export default ListingsPage;
