import { RequestHandler, Router } from "express";
import { query, validationResult } from "express-validator";
import { logMessage } from "../modules/util.js";
import { getMovieDetails, searchMovies } from "../modules/tmdb.js";
import { constructMovieResultsDTO } from "../modules/dto.js";

const router = Router();

router.get(
  "/api/movie/details",
  query("id").trim().notEmpty(),
  async (req, res) => {
    const result = validationResult(req);
    try {
      if (result.isEmpty()) {
        const movieData = await getMovieDetails(
          parseInt(req.query?.id as string),
        );
        if (!movieData) {
          throw new Error(`TMDB call failed for movie id ${req.query?.id}.`);
        }

        res.status(200).json(movieData);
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
 
    Movie search endpoint with validation rules and handler function.
*/

const searchValidationRules = [
  query("query").trim().notEmpty().withMessage("Query parameter is required"),
  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Page must be a positive integer"),
  query("release_year")
    .optional()
    .isInt({ min: 1800, max: new Date().getFullYear() })
    .withMessage("Release year must be a valid year"),
  query("include_adult")
    .optional()
    .isBoolean()
    .withMessage("Include adult must be a boolean"),
];

const searchHandler: RequestHandler = async (req, res) => {
  const result = validationResult(req);
  try {
    if (result.isEmpty()) {
      const searchData = await searchMovies(
        req.query.query as string,
        req.query.page ? parseInt(req.query.page as string) : 1,
        req.query.release_year as string | undefined,
        req.query.include_adult === "true",
      );
      res.status(200).json(constructMovieResultsDTO(searchData));
      return;
    }

    res.status(400).json({ errors: result.array() });
  } catch (err: any) {
    res.status(500).send("Internal Server Error");
    logMessage(err.message, "error");
  }
};

router.get("/api/movie/search", searchValidationRules, searchHandler);

// ------------------------------

export default router;
