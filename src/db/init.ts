import { execQuery } from "./connection";

export async function initDbTables() {
  await execQuery(
    "CREATE TABLE IF NOT EXISTS wishlist (\
    id          INTEGER PRIMARY KEY,\
    title       TEXT,\
    release_date TEXT,\
    type        TEXT,\
    poster_path TEXT,\
    ext_link     TEXT,\
);", // Release date refers to first air date for TV shows and release date for movies
  );

  await execQuery(
    "CREATE TABLE IF NOT EXISTS collection (\
    id          INTEGER PRIMARY KEY,\
    title       TEXT,\
    release_date TEXT,\
    type        TEXT,\
    poster_path TEXT,\
    added_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,\
    price       REAL,\
    extra_info  TEXT,\
);", // Release date refers to first air date for TV shows and release date for movies
  );
}
