-- Remove the legacy zero-date default that prevents schema changes
-- under modern MySQL strict SQL modes.
ALTER TABLE rets_property
MODIFY active_check TIMESTAMP NULL DEFAULT NULL;

-- Standalone indexes for individual API filters.
CREATE INDEX idx_L_Keyword2
ON rets_property (L_Keyword2);

CREATE INDEX idx_L_SystemPrice
ON rets_property (L_SystemPrice);

CREATE INDEX idx_LM_Dec_3
ON rets_property (LM_Dec_3);

-- Composite functional index for normalized city, beds, and price searches.
CREATE INDEX idx_city_beds_price
ON rets_property (
  (LOWER(TRIM(L_City))),
  L_Keyword2,
  L_SystemPrice
);
