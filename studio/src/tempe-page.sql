WITH eligible AS (
  SELECT p.id, l.id AS offer, p.bedrooms,
    (p.features #>> '{nearby,park,miles}')::float8 AS miles
  FROM properties p JOIN listings l ON l.property_id = p.id
  WHERE p.city = 'Tempe' AND p.state = 'AZ'
    AND l.listing_type = 'sale' AND l.status = 'active'
    AND l.price <= 650000 AND p.bedrooms >= 3
)
SELECT id, offer,
  (CASE WHEN miles <= 0.5 THEN 3 ELSE 0 END
   + CASE WHEN bedrooms >= 4 THEN 2 ELSE 0 END) / 5.0 AS score,
  CASE WHEN miles > 0.5 THEN 3 ELSE 0 END
   + CASE WHEN bedrooms < 4 THEN 2 ELSE 0 END AS misses
FROM eligible
ORDER BY score DESC, misses, id, offer
LIMIT 6 OFFSET 0;
