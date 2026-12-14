import "dotenv/config";
import { openLocalDatabase } from "./client.js";
import { PostgresSearchBackend } from "../search/postgres.js";

const db = openLocalDatabase();
try {
  console.table(await new PostgresSearchBackend(db.$client).coverage());
  if (process.env.npm_lifecycle_event === "db:stats") {
    console.table(
      (
        await db.$client.query(`
      SELECT city, state,count(*) AS homes,count(price) AS prices,count(bedrooms) AS beds,
        count(bathrooms) AS baths,count(lot_size) AS lots,count(year_built) AS years,
        count(hoa_fee) AS hoa,count(square_footage) AS sizes,
        count(*) FILTER (WHERE price<=650000 AND bedrooms>=3) AS demo_matches
      FROM properties JOIN listings ON properties.id=listings.property_id
      WHERE listing_type='sale' AND status='active' GROUP BY city,state ORDER BY city,state
    `)
      ).rows,
    );
    console.table((await db.$client.query("SELECT * FROM provider_api_usage")).rows);
  }
} finally {
  await db.$client.end();
}
