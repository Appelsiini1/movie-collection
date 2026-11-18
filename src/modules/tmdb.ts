import { TMDB } from "@lorenzopant/tmdb";

const tmdb = new TMDB(process.env.TMDB_API_KEY || "");

export async function getMovieDetails(movieId: number) {
  try {
    const movieDetails = await tmdb.movies.details({ movie_id: movieId });
    return movieDetails;
  } catch (error) {
    console.error("Error fetching movie details:", error);
    throw error;
  }
}

export async function getTvShowDetails(tvShowId: number) {
  try {
    const tvShowDetails = await tmdb.tv_series.details({ series_id: tvShowId });
    return tvShowDetails;
  } catch (error) {
    console.error("Error fetching TV show details:", error);
    throw error;
  }
}

export async function searchMovies(
  query: string,
  page: number = 1,
  release_year?: string,
  include_adult: boolean = false,
) {
  try {
    const searchResults = await tmdb.search.movies({
      query,
      page,
      year: release_year,
      include_adult,
    });
    return searchResults;
  } catch (error) {
    console.error("Error searching for movies:", error);
    throw error;
  }
}

export async function searchTvShows(
  query: string,
  page: number = 1,
  first_air_date_year?: number,
  include_adult: boolean = false,
) {
  try {
    const searchResults = await tmdb.search.tv_series({
      query,
      page,
      first_air_date_year,
      include_adult,
    });
    return searchResults;
  } catch (error) {
    console.error("Error searching for TV shows:", error);
    throw error;
  }
}

export function getPosterUrl(
  path: string | undefined,
  size:
    | "original"
    | "w92"
    | "w154"
    | "w185"
    | "w342"
    | "w500"
    | "w780"
    | undefined = "w500",
) {
  let imageUrl: string;
  if (!path) {
    imageUrl = "https://via.placeholder.com/500x750?text=No+Image";
  } else {
    imageUrl = tmdb.images.poster(path, size);
  }
  return imageUrl;
}
