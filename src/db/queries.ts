import { execQuery } from "./connection";

export async function getWishlist() {
  const result = await execQuery("SELECT * FROM wishlist");
  return result?.rows;
}

export async function getCollection() {
  const result = await execQuery("SELECT * FROM collection");
  return result?.rows;
}

export async function addToWishlist(item: {
  id: number;
  title: string;
  release_date: string;
  type: "movie" | "tv_show";
  poster_path: string;
}) {
  await execQuery(
    {
      text: `INSERT INTO wishlist (id, title, release_date, type, poster_path) 
            VALUES ($1, $2, $3, $4, $5)`,
      values: [
        item.id,
        item.title,
        item.release_date,
        item.type,
        item.poster_path,
      ],
    },
    "transaction",
  );
}

export async function addToCollection(item: {
  id: number;
  title: string;
  release_date: string;
  type: "movie" | "tv_show";
  poster_path: string;
}) {
  await execQuery(
    {
      text: `INSERT INTO collection (id, title, release_date, type, poster_path) 
            VALUES ($1, $2, $3, $4, $5)`,
      values: [
        item.id,
        item.title,
        item.release_date,
        item.type,
        item.poster_path,
      ],
    },
    "transaction",
  );
}

export async function removeFromWishlist(id: number) {
  await execQuery(
    {
      text: `DELETE FROM wishlist WHERE id = $1`,
      values: [id],
    },
    "transaction",
  );
}

export async function removeFromCollection(id: number) {
  await execQuery(
    {
      text: `DELETE FROM collection WHERE id = $1`,
      values: [id],
    },
    "transaction",
  );
}
