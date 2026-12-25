"use client";
import { ArrowUp } from "lucide-react";
import Link from "next/link";
import React from "react";

function Footer() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="mt-20 border-t border-white/10 px-8 py-16 text-white bg-[#09090b] relative">
      <div className="max-w-[1400px] mx-auto flex flex-col md:flex-row items-start justify-between gap-8">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold">AniXFlix</h2>
          </div>
          <p className="text-sm text-white/50 max-w-xl">
            This site does not store any files on our server, we only linked to the media which is hosted on 3rd party services.
          </p>
          <div className="flex items-center gap-5 text-sm text-white/70 mt-1">
            <Link href="https://github.com/anixdex" target="_blank" className="flex items-center gap-2 hover:text-white transition-colors group">
              {/* GitHub Primer Octicons: mark-github-16 */}
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 16 16" fill="currentColor" className="shrink-0">
                <path d="M6.766 11.328c-2.063-.25-3.516-1.734-3.516-3.656 0-.781.281-1.625.75-2.188-.203-.515-.172-1.609.063-2.062.625-.078 1.468.25 1.968.703.594-.187 1.219-.281 1.985-.281.765 0 1.39.094 1.953.265.484-.437 1.344-.765 1.969-.687.218.422.25 1.515.046 2.047.5.593.766 1.39.766 2.203 0 1.922-1.453 3.375-3.547 3.64.531.344.89 1.094.89 1.954v1.625c0 .468.391.734.86.547C13.781 14.359 16 11.53 16 8.03 16 3.61 12.406 0 7.984 0 3.563 0 0 3.61 0 8.031a7.88 7.88 0 0 0 5.172 7.422c.422.156.828-.125.828-.547v-1.25c-.219.094-.5.156-.75.156-1.031 0-1.64-.562-2.078-1.609-.172-.422-.36-.672-.719-.719-.187-.015-.25-.093-.25-.187 0-.188.313-.328.625-.328.453 0 .844.281 1.25.86.313.452.64.655 1.031.655s.641-.14 1-.5c.266-.265.47-.5.657-.656" />
              </svg>
              <span>GitHub</span>
            </Link>
            <span>&middot;</span>
            <Link href="/privacy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <span>&middot;</span>
            <Link href="/dmca" className="hover:text-white transition-colors">
              DMCA
            </Link>
          </div>
        </div>

        <button 
          onClick={scrollToTop}
          aria-label="Scroll to top"
          className="w-12 h-12 rounded-full border border-white/10 flex items-center justify-center hover:bg-white/10 transition-colors shrink-0"
        >
          <ArrowUp size={20} className="text-white/70" />
        </button>
      </div>
    </footer>
  );
}

export default Footer;
