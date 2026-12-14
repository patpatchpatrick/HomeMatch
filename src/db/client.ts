import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import * as schema from "./schema/index.js";

export function openLocalDatabase() {
  const pool = new pg.Pool({
    host: "127.0.0.1",
    port: 55432,
    user: "homematch",
    database: "homematch",
    password: process.env.POSTGRES_PASSWORD ?? "homematch_local",
    connectionTimeoutMillis: 5000,
  });
  return drizzle(pool, { schema });
}

export function applyMigrations(connection: pg.Pool | pg.Client) {
  return migrate(drizzle(connection), { migrationsFolder: "src/db/migrations" });
}
