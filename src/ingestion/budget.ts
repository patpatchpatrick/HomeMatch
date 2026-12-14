import type { Pool } from "pg";

export type Budget = { periodStart: Date; limit: number };

export class BudgetExceeded extends Error {
  constructor() {
    super("Request budget exhausted");
  }
}

// One statement serializes competing reservations for the same provider and period.
// Commit before attempting network I/O. Failed requests never release a reservation.
export async function reserve(pool: Pool, provider: string, budget: Budget, runId: string) {
  if (!Number.isSafeInteger(budget.limit) || budget.limit < 1) throw new BudgetExceeded();
  const result = await pool.query(
    `
    WITH reservation AS (
      INSERT INTO provider_api_usage (provider,period_start,requests_attempted)
      VALUES ($1,$2,1)
      ON CONFLICT (provider,period_start) DO UPDATE
        SET requests_attempted = provider_api_usage.requests_attempted + 1
        WHERE provider_api_usage.requests_attempted < $3
      RETURNING requests_attempted
    )
    UPDATE ingestion_runs SET requests_attempted = requests_attempted + 1
    WHERE id = $4 AND provider = $1 AND status = 'running' AND EXISTS (SELECT 1 FROM reservation)
    RETURNING (SELECT requests_attempted FROM reservation) AS used
  `,
    [provider, budget.periodStart, budget.limit, runId],
  );
  if (!result.rowCount) throw new BudgetExceeded();
  return result.rows[0].used as number;
}
