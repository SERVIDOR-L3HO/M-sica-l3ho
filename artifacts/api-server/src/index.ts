import app from "./app";
import { logger } from "./lib/logger";
import { db, songsTable } from "@workspace/db";
import { isNotNull, sql } from "drizzle-orm";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

app.listen(port, async (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");

  // Auto-seed popular artists if DB has fewer than 30 real songs
  try {
    const result = await db
      .select({ c: sql<number>`count(*)::int` })
      .from(songsTable)
      .where(isNotNull(songsTable.audioUrl));
    const realSongCount = result[0]?.c ?? 0;

    if (realSongCount < 30) {
      logger.info({ realSongCount }, "Few real songs found — triggering auto-seed in background");
      fetch(`http://localhost:${port}/api/scrape/seed`).catch(() => {});
    }
  } catch (e) {
    // Non-critical — ignore seed errors
  }
});
