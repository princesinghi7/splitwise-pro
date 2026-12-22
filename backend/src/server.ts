import "dotenv/config";
import { createApp } from "./app";
import { loadConfig } from "./config/env";
import { connectMongo, disconnectMongo } from "./db/connect";
import { createMemoryRepositories } from "./repositories/memory";
import { createMongoRepositories } from "./repositories/mongo";

async function main() {
  const config = loadConfig();

  let repos;
  if (config.USE_IN_MEMORY_DB) {
    console.warn("⚠  USE_IN_MEMORY_DB=true: data lives in memory and is lost on restart (dev only).");
    repos = createMemoryRepositories();
  } else {
    await connectMongo(config.MONGODB_URI as string);
    console.log("✔ Connected to MongoDB");
    repos = createMongoRepositories();
  }

  const app = createApp({ repos, config });
  const server = app.listen(config.PORT, () => {
    console.log(`✔ SplitWise Pro API listening on http://localhost:${config.PORT} (${config.NODE_ENV})`);
  });

  const shutdown = (signal: string) => {
    console.log(`\n${signal} received, shutting down…`);
    server.close(async () => {
      if (!config.USE_IN_MEMORY_DB) await disconnectMongo();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

main().catch((err) => {
  console.error("✖ Failed to start:", err instanceof Error ? err.message : err);
  process.exit(1);
});
