-- Week 9: indexes supporting the new GET /api/properties sorting options.
--
-- Background
-- ----------
-- Week 3 already indexed the columns the API *filters* on:
--   idx_L_SystemPrice (L_SystemPrice)
--   idx_L_Keyword2    (L_Keyword2)
--   idx_LM_Dec_3      (LM_Dec_3)
--   idx_L_City / idx_L_Zip
--   idx_city_beds_price ((LOWER(TRIM(L_City))), L_Keyword2, L_SystemPrice)
--
-- Sorting introduced two *new* access patterns those indexes do not cover:
-- ordering the whole table by listing date or by square footage. EXPLAIN
-- confirmed both were full table scans plus a filesort of all 53,122 rows
-- just to return the first 20:
--
--   ORDER BY ListingContractDate DESC  ->  type: ALL, key: NULL,
--                                          rows: 34716, Extra: Using filesort
--                                          (measured 14.74s)
--   ORDER BY LM_Int2_3 DESC            ->  type: ALL, key: NULL,
--                                          rows: 34716, Extra: Using filesort
--                                          (measured 5.65s)
--
-- Price and beds sorting are deliberately NOT indexed again here. InnoDB
-- appends the primary key to every secondary index, so the existing
-- single-column idx_L_SystemPrice is physically (L_SystemPrice, id) and
-- already satisfies "ORDER BY L_SystemPrice <dir>, id <dir>" with a plain
-- (or backward) index scan. Adding (L_SystemPrice, id) explicitly would be
-- a redundant duplicate of an index that already exists.
--
-- Single-column indexes are enough for the two below, for the same reason:
-- the implicit trailing `id` is what makes the tie-breaker sortable from the
-- index. The API always emits the tie-breaker in the same direction as the
-- primary sort so these indexes can be scanned forwards or backwards.

-- Serves: ORDER BY ListingContractDate ASC|DESC, id ASC|DESC
CREATE INDEX idx_ListingContractDate
ON rets_property (ListingContractDate);

-- Serves: ORDER BY LM_Int2_3 ASC|DESC, id ASC|DESC
CREATE INDEX idx_LM_Int2_3
ON rets_property (LM_Int2_3);

-- Deliberately NOT created: idx_city_listing_date
-- ------------------------------------------------
-- A composite ((LOWER(TRIM(L_City))), ListingContractDate) was built and
-- measured for the "filter by city, sort by newest" combination, then
-- dropped again, because the evidence did not support keeping it:
--
--   * The optimizer never chose it on its own. For a common city it
--     preferred a backward scan of idx_ListingContractDate; for a rare city
--     it preferred idx_city_beds_price. The composite never even appeared
--     in possible_keys for those queries.
--   * Forcing it with FORCE INDEX did produce a tighter row estimate
--     (36 rows vs 204) and a Backward index scan, but repeated timings were
--     indistinguishable from the optimizer's own plan - both land in the
--     3-7ms range, which is measurement noise at this size.
--
-- Since the city+date query is already ~78x faster purely from
-- idx_ListingContractDate above (1.17s -> ~0.015s), a second index leading
-- with the same city expression as idx_city_beds_price would add write
-- amplification and disk usage on a 53k-row table for no measurable read
-- benefit. Recorded here so the analysis is not repeated later.
