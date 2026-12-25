"use client";

import { useState, useRef } from "react";
import MovieCard from "@/components/movie/MovieCard";
import { Movie } from "@/types/types";
import { fetchCategoryMovies } from "@/app/actions/category";
import { motion } from "framer-motion";

const CATEGORIES = [
  "Most popular", "Most rating", "Most recent", "Action & Adventure", 
  "Animation", "Comedy", "Crime", "Documentary", "Drama", "Family", 
  "Kids", "Mystery", "News", "Reality", "Sci-Fi & Fantasy"
];

interface CategoryPageClientProps {
  type: "movie" | "tv";
  initialMovies: Movie[];
}

export default function CategoryPageClient({ type, initialMovies }: CategoryPageClientProps) {
  const [activeCategory, setActiveCategory] = useState(CATEGORIES[0]);
  const [movies, setMovies] = useState<Movie[]>(initialMovies);
  const [isLoading, setIsLoading] = useState(false);

  const request = useRef(0);
  async function selectCategory(category: string) {
    if (category === activeCategory) return;
    const current = ++request.current;
    setActiveCategory(category);
    if (category === CATEGORIES[0]) {
      setMovies(initialMovies);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const data = await fetchCategoryMovies(type, category).catch(() => []);
    if (current === request.current) {
      setMovies(data);
      setIsLoading(false);
    }
  }

  return (
    <div className="bg-[#09090b] min-h-screen pt-24 px-4 md:px-14 xl:px-20 pb-20">
      
      {/* Category Nav Bar */}
      <div className="flex items-center gap-2 md:gap-8 overflow-x-auto scrollbar-hide md:border-b border-white/10 mb-5 md:mb-8 pb-1 w-full relative z-20">
        {CATEGORIES.filter(category => type === 'tv' || !['Kids', 'News', 'Reality'].includes(category)).map((category) => (
          <button
            key={category}
            onClick={() => selectCategory(category)}
            aria-pressed={activeCategory === category}
            className={`whitespace-nowrap text-sm font-semibold md:pb-3 transition-colors relative max-md:px-4 max-md:h-10 max-md:rounded-full max-md:bg-white/10 max-md:aria-pressed:bg-red-600 ${
              activeCategory === category 
                ? "text-white" 
                : "text-white/70 md:text-white/40 hover:text-white/70"
            }`}
          >
            {category === 'Most rating' ? 'Top Rated' : category === 'Most recent' ? (type === 'tv' ? 'On Air' : 'Now Playing') : category}
            {activeCategory === category && (
              <motion.div 
                layoutId="activeCategoryIndicator"
                className="hidden md:block absolute bottom-0 left-0 right-0 h-[2px] bg-red-600 rounded-t-full"
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
              />
            )}
          </button>
        ))}
      </div>

      {/* Movie Grid */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-2 border-red-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : (
        <>
          {movies.length > 0 ? (
            <div
              key={activeCategory}
              className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-6 relative z-20"
            >
              {movies.map((movie) => (
                <MovieCard key={movie.publicId} movie={movie} isPortrait={false} />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-white/40">
              <p>No content found for this category.</p>
            </div>
          )}
        </>
      )}

    </div>
  );
}
