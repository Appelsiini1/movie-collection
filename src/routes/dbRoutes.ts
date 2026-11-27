import { RequestHandler, Router } from "express";
import { query, validationResult } from "express-validator";
import { logMessage } from "../modules/util";
import {
  addToCollection,
  getCollectionItemById,
  addToWishlist,
} from "../db/queries";

const router = Router();

// CollectionItem endpoints with validation rules and handler function.
// Get

const collectionValidationRules = [
  query("id").trim().notEmpty().isInt().withMessage("ID must be an integer"),
];

const collectionHandler: RequestHandler = async (req, res) => {
  const result = validationResult(req);
  try {
    if (result.isEmpty()) {
      const movieData = await getCollectionItemById(
        parseInt(req.query?.id as string),
      );
      if (!movieData) {
        throw new Error(`Collection item not found for ID ${req.query?.id}.`);
      }

      res.status(200).json(movieData);
      return;
    }

    res.status(400).send("Invalid request.");
  } catch (err: any) {
    res.status(500).send("Internal Server Error");
    logMessage(err.message, "error");
  }
};

router.get(
  "/api/movie/collection",
  collectionValidationRules,
  collectionHandler,
);

// Post

const collectionInsertValidationRules = [
  query("id").trim().notEmpty().isInt().withMessage("ID must be an integer"),
  query("title").trim().notEmpty().withMessage("Title is required"),
  query("release_date")
    .trim()
    .notEmpty()
    .isISO8601()
    .withMessage("Release date must be a valid date"),
  query("type")
    .trim()
    .notEmpty()
    .isIn(["movie", "tv_show"])
    .withMessage("Type must be either 'movie' or 'tv_show'"),
  query("poster_path").trim().notEmpty().withMessage("Poster path is required"),
  query("added_at")
    .optional()
    .isISO8601()
    .withMessage("Added at must be a valid date"),
  query("price")
    .optional()
    .isFloat({ min: 0 })
    .withMessage("Price must be a non-negative number"),
  query("extra_info").optional().trim(),
];

const collectionInsertHandler: RequestHandler = async (req, res) => {
  const result = validationResult(req);
  try {
    if (result.isEmpty()) {
      if (!req.query?.added_at) {
        req.query.added_at = new Date().toISOString();
      }
      await addToCollection({
        id: parseInt(req.query?.id as string),
        title: req.query?.title as string,
        release_date: req.query?.release_date as string,
        type: req.query?.type as "movie" | "tv_show",
        poster_path: req.query?.poster_path as string,
        added_at: req.query?.added_at as string,
        price: req.query?.price ? parseFloat(req.query?.price as string) : null,
        extra_info: req.query?.extra_info as string | null,
      });

      res.status(200).send("Collection item added successfully.");
      return;
    }

    res.status(400).send("Invalid request.");
  } catch (err: any) {
    res.status(500).send("Internal Server Error");
    logMessage(err.message, "error");
  }
};

router.post(
  "/api/movie/collection",
  collectionInsertValidationRules,
  collectionInsertHandler,
);

// ------------------------------

// WishlistItem endpoints with validation rules and handler function.
// Get

const wishlistValidationRules = [
  query("id").trim().notEmpty().isInt().withMessage("ID must be an integer"),
];

const wishlistHandler: RequestHandler = async (req, res) => {
  const result = validationResult(req);
  try {
    if (result.isEmpty()) {
      const movieData = await getCollectionItemById(
        parseInt(req.query?.id as string),
      );
      if (!movieData) {
        throw new Error(`Wishlist item not found for ID ${req.query?.id}.`);
      }

      res.status(200).json(movieData);
      return;
    }

    res.status(400).send("Invalid request.");
  } catch (err: any) {
    res.status(500).send("Internal Server Error");
    logMessage(err.message, "error");
  }
};

router.get("/api/movie/wishlist", wishlistValidationRules, wishlistHandler);

// Post

const wishlistInsertValidationRules = [
  query("id").trim().notEmpty().isInt().withMessage("ID must be an integer"),
  query("title").trim().notEmpty().withMessage("Title is required"),
  query("release_date")
    .trim()
    .notEmpty()
    .isISO8601()
    .withMessage("Release date must be a valid date"),
  query("type")
    .trim()
    .notEmpty()
    .isIn(["movie", "tv_show"])
    .withMessage("Type must be either 'movie' or 'tv_show'"),
  query("poster_path").trim().notEmpty().withMessage("Poster path is required"),
  query("ext_link").trim().notEmpty().withMessage("External link is required"),
];

const wishlistInsertHandler: RequestHandler = async (req, res) => {
  const result = validationResult(req);
  try {
    if (result.isEmpty()) {
      await addToWishlist({
        id: parseInt(req.query?.id as string),
        title: req.query?.title as string,
        release_date: req.query?.release_date as string,
        type: req.query?.type as "movie" | "tv_show",
        poster_path: req.query?.poster_path as string,
        ext_link: req.query?.ext_link as string,
      });

      res.status(200).send("Wishlist item added successfully.");
      return;
    }

    res.status(400).send("Invalid request.");
  } catch (err: any) {
    res.status(500).send("Internal Server Error");
    logMessage(err.message, "error");
  }
};

router.post(
  "/api/movie/wishlist",
  wishlistInsertValidationRules,
  wishlistInsertHandler,
);

export default router;
