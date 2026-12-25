"use client";
import { memo } from "react";
import Link from "next/link";
import { Star, Heart } from "lucide-react";
import { useStore } from "@/store/useStore";
import type { Movie } from "@/types/types";

interface Props {
  movie: Movie;
  isPortrait?: boolean;
  rank?: number;
}

function MovieCard({ movie, isPortrait, rank }: Props) {
  const id = movie.publicId || movie.id;
  const saved = useStore(s => s.watchlist.some(item => (item.publicId || item.id) === id));
  const poster = movie.thumbnailUrl || movie.backdropUrl || '/logo.svg';
  const landscape = `/api/images/${movie.mediaType || 'movie'}/${id}?fallback=${encodeURIComponent(movie.backdropUrl || poster)}`;

  return (
    <article className="movie-card relative min-w-0">
      <Link href={`/detail/${id}?v=${movie.mediaType === 'tv' ? 2 : 1}`} prefetch={false} className="group block">
        <div className={`relative aspect-[2/3] ${isPortrait ? '' : 'md:aspect-video'} overflow-hidden rounded-2xl bg-[#141417]`}>
          <picture>
            {!isPortrait && <source media="(min-width: 768px)" srcSet={landscape} />}
            {/* TMDB serves pre-sized images. Request only the art for this viewport. */}
            <img src={poster} alt="" loading="lazy" decoding="async"
              onError={event => {
                const image = event.currentTarget;
                image.parentElement?.querySelector('source')?.remove();
                if (image.getAttribute('src') !== '/logo.svg') image.src = '/logo.svg';
              }}
              className="absolute inset-0 h-full w-full object-cover md:group-hover:scale-105 motion-safe:transition-transform duration-300" />
          </picture>
          {rank && <div className="chart-rank absolute top-0 left-0 bg-red-600 text-white flex flex-col items-center px-2 py-1 rounded-br-2xl shadow-lg min-w-10">
            <span className="text-[8px] font-bold tracking-wider max-md:sr-only">TOP</span>
            <span className="text-sm font-black leading-tight"><span className="hidden md:inline">{rank < 10 ? '0' : ''}</span>{rank}</span>
          </div>}
        </div>
        <h3 className="mt-2 md:mt-3 truncate font-bold text-white text-sm md:text-base group-hover:text-red-500">{movie.title}</h3>
        <div className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[11px] md:text-xs text-white/60 font-medium">
          {movie.rating && <span className="inline-flex items-center gap-1 text-white/90"><Star size={11} className="text-red-600 fill-red-600"/>{movie.rating} ·</span>}
          {movie.releaseYear && <span>{movie.releaseYear} ·</span>}
          {movie.mediaType === 'tv' ? 'TV Show' : 'Movie'}
        </div>
      </Link>
      <button aria-pressed={saved} aria-label={`My List: ${movie.title}`}
        onClick={() => saved ? useStore.getState().removeFromWatchlist(id) : useStore.getState().addToWatchlist(movie)}
        className="absolute top-0 right-0 p-1.5 md:p-2">
        <span className="grid size-8 place-items-center bg-black/60 rounded-full">
          <Heart size={16} className={saved ? 'text-red-500 fill-red-500' : 'text-white'} />
        </span>
      </button>
    </article>
  );
}

export default memo(MovieCard);
