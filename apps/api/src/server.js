import { loadConfig } from "./config.js";
import { connectDatabase } from "./db.js";
import { createApp } from "./app.js";

const config = loadConfig();
const { client, db } = await connectDatabase(config);
const server = createApp({ db, config }).listen(config.port, "0.0.0.0", () =>
  console.log(`Racines API prête sur le port ${config.port}.`),
);
server.requestTimeout = 30000;
server.headersTimeout = 15000;
let shuttingDown = false;
async function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  server.close(async () => {
    await client.close();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
