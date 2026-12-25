"use client";
import { Movie } from "@/types/types";
import { useState } from "react";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "../ui/carousel";
import MovieCard from "./MovieCard";

interface Props {
  title: string;
  movies: Movie[];
  series?: Movie[];
  isTop10?: boolean;
}

function MoviesRow({ title, movies, series, isTop10 = false }: Props) {
  const [activeTab, setActiveTab] = useState<"movies" | "series">("movies");
  const showSeries = !!series?.length && (activeTab === 'series' || !movies.length);
  const list = showSeries ? series : movies;
  const currentList = isTop10 ? list.slice(0, 10) : list;
  if (!currentList.length) return null;

  return (
    <section aria-label={title} className="swipe-row media-row flex flex-col gap-3 md:gap-7 relative min-h-[180px] md:min-h-[300px]">
      
      {/* Section Header */}
      <div className="flex items-end justify-between">
        <div className="flex items-center gap-3">
          {/* Red Accent Line */}
          <div className="w-1 h-6 md:h-7 bg-red-600 rounded-full"></div>
          <h2 className="font-bold text-xl md:text-2xl text-white tracking-tight">{title}</h2>
        </div>

        {/* Tabs for all rows */}
        {!!series?.length && !!movies.length && (
          <div className="row-tabs flex items-center gap-4 border-b border-white/10 pb-1 z-40 relative mr-4">
            <button 
              aria-pressed={!showSeries}
              onClick={() => setActiveTab("movies")}
              className={`text-sm font-bold pb-2 border-b-2 transition-colors ${activeTab === 'movies' ? 'text-white border-red-600' : 'text-white/50 border-transparent hover:text-white'}`}
            >
              Movies
            </button>
            <button 
              aria-pressed={showSeries}
              onClick={() => setActiveTab("series")}
              className={`text-sm font-bold pb-2 border-b-2 transition-colors ${activeTab === 'series' ? 'text-white border-red-600' : 'text-white/50 border-transparent hover:text-white'}`}
            >
              Series
            </button>
          </div>
        )}
      </div>

      {/* Carousel */}
      <Carousel key={activeTab} opts={{ align: "start", slidesToScroll: 3, breakpoints: { '(max-width: 767px)': { active: false } } }} className="w-full relative group/carousel">
        <CarouselContent className="">
          {currentList.map((movie, index) => (
            <CarouselItem
              key={movie.id}
              className={
                isTop10 
                  ? 'basis-[40%] sm:basis-1/3 md:basis-1/4 lg:basis-[14.28%] xl:basis-[12.5%]' 
                  : 'basis-[40%] sm:basis-1/3 md:basis-[30%] lg:basis-1/5 xl:basis-1/6'
              }
            >
              <MovieCard movie={movie} isPortrait={isTop10} rank={isTop10 ? index + 1 : undefined} />
            </CarouselItem>
          ))}
        </CarouselContent>
        <div className="absolute top-1/2 -translate-y-1/2 left-0 right-0 pointer-events-none px-4 hidden md:flex justify-between opacity-0 group-hover/carousel:opacity-100 transition-opacity duration-300">
          <CarouselPrevious className="relative pointer-events-auto w-12 h-12 bg-black/50 border-white/10 hover:bg-black/80 hover:scale-110 transition-all text-white backdrop-blur-sm -left-6" />
          <CarouselNext className="relative pointer-events-auto w-12 h-12 bg-black/50 border-white/10 hover:bg-black/80 hover:scale-110 transition-all text-white backdrop-blur-sm -right-6" />
        </div>
      </Carousel>

    </section>
  );
}

export default MoviesRow;
