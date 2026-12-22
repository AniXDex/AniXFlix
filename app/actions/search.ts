"use server";
import { tmdb } from "@/lib/tmdb";
import { mapTmdbToAnix } from "@/lib/mapTmdbToAnix";
import type { Movie } from "@/types/types";

type Filter = "all" | "movie" | "tv";

export async function searchContent(query: string, filter: Filter = "all"): Promise<Movie[]> {
  if (!query) return [];
  const results = await tmdb.search(query);
  return results
    .filter((item) => item.media_type === "movie" || item.media_type === "tv")
    .filter((item) => filter === "all" || item.media_type === filter)
    .map((item) => mapTmdbToAnix(item));
}

export async function searchContentPage(query: string, page = 1, filter: Filter = "all") {
  if (!query) return { results: [], totalPages: 0 };
  const data = await tmdb.searchPage(query, page);
  const results = data.results
    .filter((item) => filter === "all" || item.media_type === filter)
    .map((item) => mapTmdbToAnix(item));
  return { results, totalPages: data.totalPages };
}

export async function getTrendingContent() {
  const [trendingMovieData, trendingTvData, popularMovieData, popularTvData] = await Promise.all([
    tmdb.getTrending("movie"),
    tmdb.getTrending("tv"),
    tmdb.getPopular("movie"),
    tmdb.getPopular("tv"),
  ]);
  return {
    trendingMovies: trendingMovieData.slice(0, 12).map((m) => mapTmdbToAnix(m, true, true)),
    trendingTv: trendingTvData.slice(0, 12).map((m) => mapTmdbToAnix(m, true, true)),
    popularMovies: popularMovieData.slice(0, 12).map((m) => mapTmdbToAnix(m)),
    popularTv: popularTvData.slice(0, 12).map((m) => mapTmdbToAnix(m)),
  };
}

export async function getSuggestions(query: string): Promise<Movie[]> {
  if (!query || query.trim().length < 2) return [];
  return (await searchContent(query)).slice(0, 4);
}

export async function getProviderContent(providerId: string, type: "movie" | "tv"): Promise<Movie[]> {
  try {
    const data = await tmdb.getDiscover(type, { withWatchProviders: providerId });
    return data.slice(0, 12).map((m) => mapTmdbToAnix(m));
  } catch {
    return [];
  }
}

export async function getProviderContentPage(providerId: string, type: "movie" | "tv", page = 1) {
  try {
    const data = await tmdb.getDiscoverPage(type, { withWatchProviders: providerId, page });
    return {
      results: data.results.map((m) => mapTmdbToAnix(m)),
      totalPages: data.totalPages,
    };
  } catch {
    return { results: [], totalPages: 0 };
  }
}
