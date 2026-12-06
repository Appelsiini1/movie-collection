import { MovieDetails, MovieResultItem } from "@lorenzopant/tmdb";

// Pick<Type, Keys> constructs a type by picking the set of properties Keys (string literal or union of string literals) from Type.

export interface MovieDTO extends MovieDetails {
  poster_url: string;
}

export interface MovieResultDTO extends MovieResultItem {
  poster_url: string;
}

export interface CollectionItem {
  id: number;
  title: string;
  release_date: string;
  type: "movie" | "tv_show";
  poster_path: string;
  added_at: string;
  price: number | null;
  extra_info: string | null;
}

export interface WishlistItem {
  id: number;
  title: string;
  release_date: string;
  type: "movie" | "tv_show";
  poster_path: string;
  ext_link: string;
}

export interface CollectionExtraInfo {
  resolutions: string[] | null;
  fin_subtitle: boolean | null;
  fin_audio: boolean | null;
  disk_type: "Steelbook" | "UHD" | "Blu-ray" | "DVD" | null;
  burn_in_subs: boolean | null;
  extras: boolean | null;
}
