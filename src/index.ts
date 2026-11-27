import express from "express";
import path from "node:path";

import { initDbTables } from "./db/init";
import { logMessage } from "./modules/util";
import movieRoutes from "./routes/movieRoutes";
import tvShowRoutes from "./routes/tvShowRoutes";
import dbRoutes from "./routes/dbRoutes";

const PORT = 9000;
const app = express();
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
  app.listen(PORT, () => {
    app.locals.dbReady = 1;
    logMessage(`Server online at http://localhost:${PORT}`, "info");
  });
});

export default app;
