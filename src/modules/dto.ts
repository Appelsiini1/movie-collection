import {
  MovieDetails,
  PaginatedResponse,
  MovieResultItem,
} from "@lorenzopant/tmdb";
import { MovieDTO, MovieResultDTO } from "../types.js";
import { getPosterUrl } from "./tmdb.js";

export function constructMovieDTO(movieDetails: MovieDetails): MovieDTO {
  const imageUrl = getPosterUrl(movieDetails.poster_path, "w500");
  return {
    ...movieDetails,
    poster_url: imageUrl,
  };
}

export function constructMovieResultsDTO(
  search_results: PaginatedResponse<MovieResultItem>,
): PaginatedResponse<MovieResultDTO> {
  const movieDTOResults: MovieResultDTO[] = search_results.results.map(
    (movie) => {
      const imageUrl = getPosterUrl(movie.poster_path, "w500");
      return {
        ...movie,
        poster_url: imageUrl,
      };
    },
  );
  return {
    ...search_results,
    results: movieDTOResults,
  };
}
