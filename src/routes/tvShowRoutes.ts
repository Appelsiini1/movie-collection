import { RequestHandler, Router } from "express";
import { query, validationResult } from "express-validator";
import { logMessage } from "../modules/util.js";
import { getTvShowDetails, searchTvShows } from "../modules/tmdb.js";

const router = Router();

router.get(
  "/api/tv/details",
  query("id").trim().notEmpty(),
  async (req, res) => {
    const result = validationResult(req);
    try {
      if (result.isEmpty()) {
        const tvData = await getTvShowDetails(
          parseInt(req.query?.id as string),
        );
        if (!tvData) {
          throw new Error(`TMDB call failed for TV show id ${req.query?.id}.`);
        }

        res.status(200).json(tvData);
        return;
      }

      res.status(400).send("Invalid request.");
    } catch (err: any) {
      res.status(500).send("Internal Server Error");
      logMessage(err.message, "error");
    }
  },
);

/* ------------------------------
 
    TV show search endpoint with validation rules and handler function.
*/

const searchValidationRules = [
  query("query").trim().notEmpty().withMessage("Query parameter is required"),
  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Page must be a positive integer"),
  query("first_air_date_year")
    .optional()
    .isInt({ min: 1800, max: new Date().getFullYear() })
    .withMessage("First air date year must be a valid year"),
  query("include_adult")
    .optional()
    .isBoolean()
    .withMessage("Include adult must be a boolean"),
];

const searchHandler: RequestHandler = async (req, res) => {
  const result = validationResult(req);
  try {
    if (result.isEmpty()) {
      const searchData = await searchTvShows(
        req.query.query as string,
        req.query.page ? parseInt(req.query.page as string) : 1,
        req.query.first_air_date_year
          ? parseInt(req.query.first_air_date_year as string)
          : undefined,
        req.query.include_adult === "true",
      );
      res.status(200).json(searchData);
      return;
    }

    res.status(400).json({ errors: result.array() });
  } catch (err: any) {
    res.status(500).send("Internal Server Error");
    logMessage(err.message, "error");
  }
};

router.get("/api/tv/search", searchValidationRules, searchHandler);

// ------------------------------

export default router;
