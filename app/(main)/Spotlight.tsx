"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Info, Pause, Play, Star } from "lucide-react";
import SafeImage from "@/components/SafeImage";
import PlayButton from "@/components/movie/PlayButton";
import type { Movie } from "@/types/types";

export default function Spotlight({ movies }: { movies: Movie[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const start = useRef<{x: number; y: number} | null>(null);
  const movie = movies[index] || movies[0];

  useEffect(() => {
    if (paused || movies.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => {
      if (!document.hidden && window.scrollY < window.innerHeight) setIndex(i => (i + 1) % movies.length);
    }, 8000);
    return () => clearInterval(timer);
  }, [movies.length, paused]);

  if (!movie) return <div className="h-20" />;
  const detail = `/detail/${movie.publicId}?v=${movie.mediaType === 'tv' ? 2 : 1}`;
  const select = (i: number) => {
    setPaused(true);
    setIndex((i + movies.length) % movies.length);
  };

  return (
    <section aria-label="Featured titles" className="spotlight relative w-full md:h-[90vh] md:-mt-20 overflow-hidden bg-[#09090b]"
      onTouchStart={({ touches }) => {
        start.current = touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null;
      }}
      onTouchEnd={({ changedTouches }) => {
        if (!start.current) return;
        const dx = changedTouches[0].clientX - start.current.x;
        const dy = changedTouches[0].clientY - start.current.y;
        if (Math.abs(dx) > Math.max(45, Math.abs(dy) * 2)) select(index + (dx < 0 ? 1 : -1));
        start.current = null;
      }}>
      <div key={movie.id} className="spotlight-art absolute inset-0">
        <SafeImage src={movie.backdropUrl} alt="" fill priority sizes="100vw" className="object-cover object-top md:opacity-70" />
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-[#09090b] via-[#09090b]/40 to-transparent" />
      <div className="absolute inset-0 hidden md:block bg-gradient-to-r from-[#09090b] via-[#09090b]/40 to-transparent" />
      <nav aria-label="Quick browse" className="absolute top-16 inset-x-4 flex gap-2 md:hidden">
        {([['/', 'Home'], ['/movies', 'Movies'], ['/series', 'Series'], ['/provider/k-drama', 'K-Drama']] as const).map(([href,label]) =>
          <Link key={href} href={href} className="flex-1 text-center content-center h-9 rounded-full border border-white/20 bg-black/45 text-white text-xs font-semibold first:bg-red-600 first:border-red-600">{label}</Link>)}
      </nav>
      <div className="spotlight-copy absolute left-4 md:left-14 lg:left-20 bottom-12 md:bottom-[15%] lg:bottom-[18%] md:max-w-2xl lg:max-w-3xl flex flex-col gap-3 md:gap-4 text-white">
        <Link href={detail} className="drop-shadow-md">
          {movie.logoUrl ? <SafeImage key={movie.id} src={movie.logoUrl} alt={movie.title} priority width={400} height={150} className="w-56 md:w-80 lg:w-96 h-auto max-h-20 md:max-h-[150px] lg:max-h-[200px] object-contain md:object-left drop-shadow-2xl" /> :
            <h1 className="text-3xl md:text-5xl lg:text-6xl font-black uppercase leading-none tracking-tight line-clamp-2">{movie.title}</h1>}
        </Link>
        <div className="flex items-center gap-2 text-xs md:text-sm text-white/85 font-medium md:my-2">
          {movie.rating && <span className="inline-flex items-center gap-1 font-bold"><Star size={14} className="text-red-600 fill-red-600"/>{movie.rating}</span>}
          {[movie.releaseYear, ...(movie.genres?.slice(0, 2) || [movie.mediaType === 'tv' ? 'Series' : 'Movie'])].filter(Boolean).join(' · ')}
        </div>
        <p className="text-white/75 text-[13px] md:text-[15px] font-medium line-clamp-2 md:line-clamp-3 leading-relaxed max-w-2xl md:mb-4 drop-shadow-md md:pr-4">{movie.description}</p>
        <div className="flex items-center gap-3">
          <PlayButton data={{ tmdbId: movie.publicId, mediaType: movie.mediaType || 'movie', season: 1, episode: 1 }} />
          <Link href={detail} className="h-11 md:h-12 px-5 md:px-8 border border-white/25 hover:bg-white/10 flex items-center gap-2 font-bold text-[15px] rounded-full"><Info size={16} /> Details</Link>
        </div>
      </div>
      {movies.length > 1 && <div className="absolute bottom-0 inset-x-0 flex justify-center items-center md:hidden">
        {movies.map((item, i) => <button key={`${item.mediaType}-${item.id}`} aria-label={item.title} aria-pressed={i === index} onClick={() => select(i)} className="grid h-11 w-7 place-items-center"><span className={`rounded-full h-1.5 ${i === index ? 'bg-red-600 w-6' : 'bg-white/40 w-1.5'}`} /></button>)}
        <button aria-label={paused ? 'Resume slideshow' : 'Pause slideshow'} onClick={() => setPaused(!paused)} className="absolute right-3 size-11 grid place-items-center text-white/70 motion-reduce:hidden">{paused ? <Play size={15}/> : <Pause size={15}/>}</button>
      </div>}
    </section>
  );
}
