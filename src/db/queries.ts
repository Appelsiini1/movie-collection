import { CollectionItem, WishlistItem } from "../types.js";
import { execQuery } from "./connection.js";

export async function getWishlist() {
  const result = await execQuery("SELECT * FROM wishlist");
  return result?.rows;
}

export async function getCollection() {
  const result = await execQuery("SELECT * FROM collection");
  return result?.rows;
}

export async function addToWishlist(item: WishlistItem) {
  await execQuery(
    {
      text: `INSERT INTO wishlist (id, title, release_date, type, poster_path, ext_link) 
            VALUES ($1, $2, $3, $4, $5, $6)`,
      values: [
        item.id,
        item.title,
        item.release_date,
        item.type,
        item.poster_path,
        item.ext_link,
      ],
    },
    "transaction",
  );
}

export async function addToCollection(item: CollectionItem) {
  await execQuery(
    {
      text: `INSERT INTO collection (id, title, release_date, type, poster_path, added_at, price, extra_info) 
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      values: [
        item.id,
        item.title,
        item.release_date,
        item.type,
        item.poster_path,
        item.added_at,
        item.price,
        item.extra_info,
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

export async function getWishlistItemById(id: number) {
  const result = await execQuery(
    {
      text: `SELECT * FROM wishlist WHERE id = $1`,
      values: [id],
    },
    "transaction",
  );
  return result?.rows[0];
}

export async function getCollectionItemById(id: number) {
  const result = await execQuery(
    {
      text: `SELECT * FROM collection WHERE id = $1`,
      values: [id],
    },
    "transaction",
  );
  return result?.rows[0];
}

export async function updateWishlistLink(id: number, extLink: string) {
  await execQuery(
    {
      text: "UPDATE wishlist SET ext_link = $1 WHERE id = $2",
      values: [extLink, id],
    },
    "transaction",
  );
}

export async function updateCollectionExtraInfo(
  id: number,
  extraInfo: string | null,
) {
  await execQuery(
    {
      text: "UPDATE collection SET extra_info = $1 WHERE id = $2",
      values: [extraInfo, id],
    },
    "transaction",
  );
}
