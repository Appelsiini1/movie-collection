import { MovieDetails, MovieResultItem } from "@lorenzopant/tmdb";

// Pick<Type, Keys> constructs a type by picking the set of properties Keys (string literal or union of string literals) from Type.

export interface MovieDTO extends MovieDetails {
  poster_url: string;
}

export interface MovieResultDTO extends MovieResultItem {
  poster_url: string;
}
