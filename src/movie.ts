import {TMDB} from "@lorenzopant/tmdb";

const tmdb = new TMDB(process.env.TMDB_API_KEY || "");
