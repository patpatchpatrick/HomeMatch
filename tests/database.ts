import pg from "pg";
import { randomUUID } from "node:crypto";
import { applyMigrations } from "../src/db/client.js";
// Never read application credentials or DATABASE_URL in the integration suite.
const settings = {
  host: "127.0.0.1",
  port: 55433,
  user: "homematch_test",
  password: "homematch_test_local",
  connectionTimeoutMillis: 4000,
};
export function isolatedDatabase() {
  const database = "homematch_test_" + randomUUID().replaceAll("-", "");
  const admin = new pg.Client({ ...settings, database: "homematch_test" });
  const db = new pg.Client({ ...settings, database });
  const pool = new pg.Pool({ ...settings, database });
  let created = false;

  async function init() {
    await admin.connect();
    await admin.query(`CREATE DATABASE ${database} TEMPLATE template0`);
    created = true;
    await db.connect();
    await applyMigrations(db);
  }

  async function close() {
    try {
      await pool.end();
      await db.end();
      if (created) await admin.query(`DROP DATABASE ${database}`);
    } finally {
      await admin.end();
    }
  }
  return { pool, db, init, close };
}
