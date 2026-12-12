import { getConfig } from "@/config/env";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  try {
    getConfig();
    const { checkDatabaseConnection } = await import("@/db/client");
    const databaseReady = await checkDatabaseConnection();
    if (!databaseReady) throw new Error("database_unavailable");
    return Response.json(
      { status: "ready" },
      { headers: { "cache-control": "no-store" } },
    );
  } catch (error) {
    logger.warn({ error, health: "readiness" }, "Readiness check failed");
    return Response.json(
      { status: "not_ready" },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }
}
