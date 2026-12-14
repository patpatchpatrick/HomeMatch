import "dotenv/config";
import { applyMigrations, openLocalDatabase } from "./client.js";

const db = openLocalDatabase();
try {
  await applyMigrations(db.$client);
  console.log("HomeMatch migrations are current.");
} finally {
  await db.$client.end();
}
