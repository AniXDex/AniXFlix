import Spotlight from "./Spotlight";
import MoviesRow from "@/components/movie/MoviesRow";
import ProviderRow from "@/components/movie/ProviderRow";
import ContinueWatchingRow from "@/components/ContinueWatchingRow";
import { tmdb } from "@/lib/tmdb";
import { mapTmdbToAnix } from "@/lib/mapTmdbToAnix";

// Next.js config to revalidate homepage data every hour
export const revalidate = 3600;

export default async function Home() {
  // Fetch multiple rows in parallel for speed
  const [
    trendingMovieData,
    trendingTvData,
    topRatedMovieData,
    topRatedTvData,
    actionMovieData,
    actionTvData,
    comedyMovieData,
    comedyTvData,
    animationMovieData,
    animationTvData,
    netflixData,
    netflixSeriesData,
    nowPlayingData,
    upcomingData,
    airingTodayData,
    onTheAirData,
  ] = await Promise.all([
    tmdb.getTrending("movie"),
    tmdb.getTrending("tv"),
    tmdb.getTopRated("movie"),
    tmdb.getTopRated("tv"),
    tmdb.getDiscover("movie", { genreId: "28" }), // Action Movie
    tmdb.getDiscover("tv", { genreId: "10759" }), // Action & Adventure TV
    tmdb.getDiscover("movie", { genreId: "35" }), // Comedy Movie
    tmdb.getDiscover("tv", { genreId: "35" }), // Comedy TV
    tmdb.getDiscover("movie", { genreId: "878" }), // Sci-Fi Movie
    tmdb.getDiscover("tv", { genreId: "10765" }), // Sci-Fi & Fantasy TV
    tmdb.getDiscover("movie", { withWatchProviders: "8" }), // Netflix Movies
    tmdb.getDiscover("tv", { withWatchProviders: "8" }), // Netflix Series
    tmdb.getNowPlaying(), // Recently updated movies (theatrical)
    tmdb.getUpcoming(), // Coming soon movies
    tmdb.getAiringToday(), // Airing today series
    tmdb.getOnTheAir(), // Currently on-air series
  ]);

  // Map to AniXFlix internal format
  const baseTrendingMovies = trendingMovieData.slice(0, 10).map((m) => mapTmdbToAnix(m, true, true));
  
  const spotlight = await Promise.all(
    baseTrendingMovies.slice(0, 5).map(m => tmdb.getSpotlight(m.publicId))
  );
  
  const trendingMovies = baseTrendingMovies.map((movie, index) => {
    const d = spotlight[index];
    if (d) {
      movie.genres = d.genres?.map((genre: { name: string }) => genre.name);
      if (d.images?.backdrops) {
        const backdrops = d.images.backdrops;
        const bestBackdrop = backdrops.find((b: any) => b.iso_639_1 === null) ?? backdrops[0];
        if (bestBackdrop) {
          movie.backdropUrl = `https://image.tmdb.org/t/p/w1280${bestBackdrop.file_path}`;
        }
      }
      if (d.images?.logos) {
        const enLogo = d.images.logos.find((l: any) => l.iso_639_1 === "en") || d.images.logos[0];
        if (enLogo) {
          movie.logoUrl = `https://image.tmdb.org/t/p/w500${enLogo.file_path}`;
        }
      }
    }
    return movie;
  });
  const trendingSeries = trendingTvData.slice(0, 10).map((m) => mapTmdbToAnix(m, true, true));
  
  const topRatedMovies = topRatedMovieData.slice(0, 20).map((m) => mapTmdbToAnix(m));
  const topRatedSeries = topRatedTvData.slice(0, 20).map((m) => mapTmdbToAnix(m));
  
  const actionMovies = actionMovieData.slice(0, 20).map((m) => mapTmdbToAnix(m));
  const actionSeries = actionTvData.slice(0, 20).map((m) => mapTmdbToAnix(m));
  
  const comedyMovies = comedyMovieData.slice(0, 20).map((m) => mapTmdbToAnix(m));
  const comedySeries = comedyTvData.slice(0, 20).map((m) => mapTmdbToAnix(m));
  
  const animationMovies = animationMovieData.slice(0, 20).map((m) => mapTmdbToAnix(m));
  const animationSeries = animationTvData.slice(0, 20).map((m) => mapTmdbToAnix(m));
  
  const netflix = netflixData.slice(0, 20).map((m) => mapTmdbToAnix(m));
  const netflixSeries = netflixSeriesData.slice(0, 20).map((m) => mapTmdbToAnix(m));

  // Freshness rails (same hourly refresh as the rest of the page)
  const latestMovies = nowPlayingData.slice(0, 20).map((m) => mapTmdbToAnix(m));
  const today = new Date().toISOString().slice(0, 10);
  const upcomingMovies = upcomingData.filter(m => m.release_date && m.release_date > today)
    .sort((a, b) => a.release_date!.localeCompare(b.release_date!)).map(m => mapTmdbToAnix(m));
  const airingTodaySeries = airingTodayData.slice(0, 20).map((m) => mapTmdbToAnix(m));
  const onTheAirSeries = onTheAirData.slice(0, 20).map((m) => mapTmdbToAnix(m));

  const featured = [...trendingMovies, ...trendingSeries, ...latestMovies, ...topRatedMovies]
    .filter(movie => movie.backdropUrl).slice(0, 5);
  const airing = [...airingTodaySeries, ...onTheAirSeries.filter(show =>
    !airingTodaySeries.some(today => today.id === show.id))].slice(0, 20);

  return (
    <div className="bg-[#09090b] min-h-screen">
      <Spotlight movies={featured} />
      <div className="relative z-30 flex flex-col gap-7 md:gap-10 mt-4 md:mt-8 px-4 md:px-14 xl:px-20 pb-20">
        <ContinueWatchingRow />
        <MoviesRow title="Top 10 Today" movies={trendingMovies} series={trendingSeries} isTop10 />
        <MoviesRow title="Now in Cinemas" movies={latestMovies} />
        <MoviesRow title="On TV This Week" movies={airing} />
        <ProviderRow initialMovies={netflix} initialSeries={netflixSeries} />
        <MoviesRow title="Top Rated" movies={topRatedMovies} series={topRatedSeries} />
        <MoviesRow title="Coming Soon" movies={upcomingMovies} />
        <MoviesRow title="Sci-Fi & Fantasy" movies={animationMovies} series={animationSeries} />
        <MoviesRow title="Action & Adventure" movies={actionMovies} series={actionSeries} />
        <MoviesRow title="Comedy" movies={comedyMovies} series={comedySeries} />
      </div>
    </div>
  );
}
