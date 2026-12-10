import { Request, Response, Router } from "express";
import { body, param, validationResult } from "express-validator";
import { logMessage } from "../modules/util.js";
import {
  addToCollection,
  getCollection,
  getCollectionItemById,
  getWishlist,
  getWishlistItemById,
  addToWishlist,
  updateWishlistLink,
  removeFromCollection,
  removeFromWishlist,
  updateCollectionExtraInfo,
} from "../db/queries.js";

const router = Router();

router.get("/api/movie/collection/list", async (_req, res) => {
  try {
    res.status(200).json(await getCollection());
  } catch (err: any) {
    logMessage(err.message, "error");
    res.status(500).send({ error: "Internal Server Error" });
  }
});

router.get(
  "/api/movie/collection/:id",
  param("id").isInt(),
  async (req: Request, res: Response) => {
    const result = validationResult(req);
    if (!result.isEmpty())
      return res.status(400).json({ errors: result.array() });
    try {
      const rawId = req.params.id;
      const id = !Array.isArray(rawId) && rawId ? parseInt(rawId) : NaN;
      const item = await getCollectionItemById(id);
      if (!item)
        return res.status(404).send({ error: "Collection item not found." });
      return res.status(200).json(item);
    } catch (err: any) {
      logMessage(err.message, "error");
      return res.status(500).send({ error: "Internal Server Error" });
    }
  },
);

router.post(
  "/api/movie/collection",
  [
    body("id").isInt(),
    body("title").trim().notEmpty(),
    body("release_date").trim().notEmpty(),
    body("type").isIn(["movie", "tv_show"]),
    body("poster_path").optional().isString(),
  ],
  async (req: Request, res: Response) => {
    const result = validationResult(req);
    if (!result.isEmpty())
      return res.status(400).json({ errors: result.array() });
    try {
      await addToCollection({
        id: Number(req.body.id),
        title: req.body.title,
        release_date: req.body.release_date,
        type: req.body.type,
        poster_path: req.body.poster_path || "",
        added_at: new Date().toISOString(),
        price: req.body.price != null ? Number(req.body.price) : null,
        extra_info: req.body.extra_info || null,
      });
      return res
        .status(201)
        .send({ text: "Collection item added successfully." });
    } catch (err: any) {
      logMessage(err.message, "error");
      if (
        err.message.includes("duplicate key value violates unique constraint")
      ) {
        return res
          .status(409)
          .send({ error: "Collection item already exists." });
      }
      return res.status(500).send({ error: "Internal Server Error" });
    }
  },
);

router.delete(
  "/api/movie/collection/:id",
  param("id").isInt(),
  async (req: Request, res: Response) => {
    const result = validationResult(req);
    if (!result.isEmpty())
      return res.status(400).json({ errors: result.array() });
    try {
      const rawId = req.params.id;
      const id = !Array.isArray(rawId) && rawId ? parseInt(rawId) : NaN;
      await removeFromCollection(id);
      return res.status(204).send();
    } catch (err: any) {
      logMessage(err.message, "error");
      return res.status(500).send({ error: "Internal Server Error" });
    }
  },
);

router.get("/api/movie/wishlist/list", async (_req, res) => {
  try {
    res.status(200).json(await getWishlist());
  } catch (err: any) {
    logMessage(err.message, "error");
    res.status(500).send({ error: "Internal Server Error" });
  }
});

router.get(
  "/api/movie/wishlist/:id",
  param("id").isInt(),
  async (req: Request, res: Response) => {
    const result = validationResult(req);
    if (!result.isEmpty())
      return res.status(400).json({ errors: result.array() });
    try {
      const rawId = req.params.id;
      const id = !Array.isArray(rawId) && rawId ? parseInt(rawId) : NaN;
      const item = await getWishlistItemById(id);
      if (!item)
        return res.status(404).send({ error: "Wishlist item not found." });
      return res.status(200).json(item);
    } catch (err: any) {
      logMessage(err.message, "error");
      return res.status(500).send({ error: "Internal Server Error" });
    }
  },
);

router.post(
  "/api/movie/wishlist",
  [
    body("id").isInt(),
    body("title").trim().notEmpty(),
    body("release_date").trim().notEmpty(),
    body("type").isIn(["movie", "tv_show"]),
    body("poster_path").optional().isString(),
    body("ext_link").optional({ values: "falsy" }).isURL(),
  ],
  async (req: Request, res: Response) => {
    const result = validationResult(req);
    if (!result.isEmpty())
      return res.status(400).json({ errors: result.array() });
    try {
      await addToWishlist({
        id: Number(req.body.id),
        title: req.body.title,
        release_date: req.body.release_date,
        type: req.body.type,
        poster_path: req.body.poster_path || "",
        ext_link: req.body.ext_link || "",
      });
      return res
        .status(201)
        .send({ text: "Wishlist item added successfully." });
    } catch (err: any) {
      logMessage(err.message, "error");
      if (
        err.message.includes("duplicate key value violates unique constraint")
      ) {
        return res.status(409).send({ error: "Wishlist item already exists." });
      }
      return res.status(500).send({ error: "Internal Server Error" });
    }
  },
);

router.patch(
  "/api/movie/wishlist/:id",
  [
    param("id").isInt(),
    body("ext_link").custom((value) => {
      if (value === "") return true;
      if (!/^https?:\/\//i.test(value)) return false;
      try {
        new URL(value);
        return true;
      } catch {
        return false;
      }
    }),
  ],
  async (req: Request, res: Response) => {
    const result = validationResult(req);
    if (!result.isEmpty())
      return res.status(400).json({ errors: result.array() });
    try {
      const id = Number(req.params.id);
      const item = await getWishlistItemById(id);
      if (!item)
        return res.status(404).send({ error: "Wishlist item not found." });
      await updateWishlistLink(id, String(req.body.ext_link || ""));
      return res.status(204).send();
    } catch (err: any) {
      logMessage(err.message, "error");
      return res.status(500).send({ error: "Internal Server Error" });
    }
  },
);

router.delete(
  "/api/movie/wishlist/:id",
  param("id").isInt(),
  async (req: Request, res: Response) => {
    const result = validationResult(req);
    if (!result.isEmpty())
      return res.status(400).json({ errors: result.array() });
    try {
      const rawId = req.params.id;
      const id = !Array.isArray(rawId) && rawId ? parseInt(rawId) : NaN;
      await removeFromWishlist(id);
      return res.status(204).send();
    } catch (err: any) {
      logMessage(err.message, "error");
      return res.status(500).send({ error: "Internal Server Error" });
    }
  },
);

router.patch(
  "/api/movie/collection/:id",
  [
    param("id").isInt(),
    body("extra_info").custom((value) => {
      if (value === null) return true;
      if (typeof value !== "object" || Array.isArray(value)) return false;

      const allowedKeys = [
        "resolutions",
        "fin_subtitle",
        "fin_audio",
        "disk_type",
        "burn_in_subs",
        "extras",
      ];
      if (Object.keys(value).some((key) => !allowedKeys.includes(key)))
        return false;
      if (value.resolutions !== null && !Array.isArray(value.resolutions))
        return false;
      if (
        value.resolutions !== null &&
        value.resolutions.some(
          (resolution: unknown) => typeof resolution !== "string",
        )
      )
        return false;

      for (const key of [
        "fin_subtitle",
        "fin_audio",
        "burn_in_subs",
        "extras",
      ]) {
        if (value[key] !== null && typeof value[key] !== "boolean")
          return false;
      }

      return (
        value.disk_type === null ||
        ["Steelbook", "UHD", "Blu-ray", "DVD"].includes(value.disk_type)
      );
    }),
  ],
  async (req: Request, res: Response) => {
    const result = validationResult(req);
    if (!result.isEmpty())
      return res.status(400).json({ errors: result.array() });
    try {
      const id = Number(req.params.id);
      const item = await getCollectionItemById(id);
      if (!item)
        return res.status(404).send({ error: "Collection item not found." });

      const extraInfo =
        req.body.extra_info === null
          ? null
          : JSON.stringify(req.body.extra_info);
      await updateCollectionExtraInfo(id, extraInfo);
      return res.status(204).send();
    } catch (err: any) {
      logMessage(err.message, "error");
      return res.status(500).send({ error: "Internal Server Error" });
    }
  },
);

export default router;
