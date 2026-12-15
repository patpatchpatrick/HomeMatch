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

// The demo has no owner credentials. Ingestion and migration CLIs stay local.
export function openDemoDatabase() {
  const password = process.env.READER_PASSWORD;
  if (!password) throw new Error("Missing demo reader password");
  const pool = new pg.Pool({
    host: "db",
    port: 5432,
    user: "homematch_reader",
    database: "homematch",
    password,
    max: 4,
    connectionTimeoutMillis: 3500,
    statement_timeout: 5000,
  });
  pool.on("error", () => console.error("Demo database connection lost"));
  return drizzle(pool, { schema });
}

export function applyMigrations(connection: pg.Pool | pg.Client) {
  return migrate(drizzle(connection), { migrationsFolder: "src/db/migrations" });
}
