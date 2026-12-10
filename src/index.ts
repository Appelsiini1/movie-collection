import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { type Server } from "node:http";

import { initDbTables } from "./db/init.js";
import { logMessage } from "./modules/util.js";
import movieRoutes from "./routes/movieRoutes.js";
import tvShowRoutes from "./routes/tvShowRoutes.js";
import dbRoutes from "./routes/dbRoutes.js";
import { closeDbPool } from "./db/connection.js";

const PORT = 9000;
const app = express();
let server: Server;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.locals.dbReady = 0;

app.use(express.static(path.join(__dirname, "public")));
app.use(express.json());

app.use((req, res, next) => {
  const apiHost = `${req.protocol}://${req.headers.host}`;
  const csp = `default-src 'self'; img-src 'self' data: blob: https://image.tmdb.org ${apiHost}; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'`;
  res.setHeader("Content-Security-Policy", csp);
  next();
});

app.use(movieRoutes);
app.use(tvShowRoutes);
app.use(dbRoutes);

initDbTables().then(() => {
  server = app.listen(PORT, () => {
    app.locals.dbReady = 1;
    logMessage(`Server online at http://localhost:${PORT}`, "info");
  });
});

function shutdown(signal: string) {
  console.log(`${signal} received, shutting down...`);
  server.close(async (err) => {
    // stop accepting new connections, wait for in-flight requests
    try {
      await closeDbPool(); // close DB pool, queues, etc.
    } catch (e) {
      console.error(e);
    }
    process.exit(err ? 1 : 0);
  });

  // safety net in case something hangs
  setTimeout(() => process.exit(1), 8000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

export default app;
