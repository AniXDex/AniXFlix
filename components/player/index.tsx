"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Server } from "lucide-react";
import { ALL_SERVERS, type ServerHealth } from "@/lib/servers";

// These embeds played in browser tests. Generic HTML wrappers can respond
// faster than the actual players, even when their nested video is missing.
const preferred = new Set(["NXShA", "ScreenScape Hindi", "ScreenScape"]);

interface PlayerProps {
  tmdbId: string;
  mediaType: "tv" | "movie";
  season?: number;
  episode?: number;
}

async function readChecks(url: string, signal: AbortSignal, report: (result: ServerHealth) => void) {
  const response = await fetch(url, { signal });
  if (!response.ok || !response.body) throw new Error("Source check unavailable");
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let pending = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    const lines = (pending + value).split("\n");
    pending = lines.pop()!;
    for (const line of lines) if (line) report(JSON.parse(line));
  }
}

export default function MyPlayer(props: PlayerProps) {
  const [attempt, setAttempt] = useState(0);
  return <Player key={attempt} {...props} retry={attempt > 0} onRetry={() => setAttempt(attempt + 1)} />;
}

function Player({ tmdbId, mediaType, season = 1, episode = 1, retry, onRetry }:
  PlayerProps & { retry: boolean; onRetry: () => void }) {
  const query = new URLSearchParams({ id: tmdbId, type: mediaType, season: String(season), episode: String(episode) }).toString();
  const cacheKey = `anixflix_checks_v3:${query}`;
  const [results, setResults] = useState<ServerHealth[]>([]);
  const [checking, setChecking] = useState(true);
  const [allowDefault, setAllowDefault] = useState(false);
  const [manual, setManual] = useState<string>();
  const [loaded, setLoaded] = useState<string>();
  const [failed, setFailed] = useState<string[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    // Start a default embed if the check endpoint is slow or being buffered.
    const fallback = setTimeout(() => setAllowDefault(true), 500);
    const deadline = setTimeout(() => controller.abort(), 5000);
    let disposed = false;
    async function check() {
      try {
        if (retry) sessionStorage.removeItem(cacheKey);
        const cached = JSON.parse(sessionStorage.getItem(cacheKey) ?? "null");
        if (!retry && cached?.expires > Date.now() && Array.isArray(cached.results) && cached.results.length === ALL_SERVERS.length) {
          setResults(cached.results);
          return;
        }
      } catch { /* Storage may be disabled. */ }

      const entries: ServerHealth[] = [];
      await readChecks(`/api/servers?${query}${retry ? "&retry=1" : ""}`, controller.signal, (entry) => {
        if (disposed) return;
        entries.push(entry);
        setResults([...entries]);
      });
      if (!disposed && entries.length === ALL_SERVERS.length && entries.some((r) => r.working)) {
        const ttl = entries.every((r) => r.working) ? 600000 : 60000;
        sessionStorage.setItem(cacheKey, JSON.stringify({ expires: Date.now() + ttl, results: entries }));
      }
    }
    check().catch(() => { /* Keep partial results and manual choices. */ }).finally(() => {
      clearTimeout(fallback);
      clearTimeout(deadline);
      if (!disposed) setChecking(false);
    });
    return () => {
      disposed = true;
      clearTimeout(fallback);
      clearTimeout(deadline);
      controller.abort();
    };
  }, [cacheKey, query, retry]);

  const health = new Map(results.map((r) => [r.name, r]));
  const available = ALL_SERVERS.filter((s) => !failed.includes(s.name) && health.get(s.name)?.working !== false);
  const working = results.filter((r) => r.working && !failed.includes(r.name));
  const firstPreferred = working.find((r) => preferred.has(r.name));
  const pendingPreferred = available.some((s) => preferred.has(s.name) && !health.has(s.name));
  const fallback = available.find((s) => s.name === "NXShA") ?? available.find((s) => preferred.has(s.name)) ?? available[0];
  // Results are in completion order. Preserve manual choices and loaded frames.
  const selectedName = manual ?? loaded ?? firstPreferred?.name
    ?? ((!checking || !pendingPreferred) ? working[0]?.name : undefined)
    ?? ((!checking || allowDefault) ? fallback?.name : undefined);
  const selected = ALL_SERVERS.find((s) => s.name === selectedName);
  const loading = selected && loaded !== selected.name;

  const failSource = useCallback(() => {
    if (!selected) return;
    setFailed((prev) => [...prev, selected.name]);
    setLoaded(undefined);
    setManual(undefined);
    try { sessionStorage.removeItem(cacheKey); } catch { /* Storage may be disabled. */ }
  }, [selected, cacheKey]);

  useEffect(() => {
    if (!loading || manual) return;
    const timer = setTimeout(failSource, 8000);
    return () => clearTimeout(timer);
  }, [loading, manual, failSource]);

  return (
    <div className="flex flex-col w-full h-full flex-1 relative bg-black">
      <div className="relative w-full flex-1 min-h-[40vh] md:min-h-[85vh] bg-black overflow-hidden">
        {(!selected || loading) && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black">
            {(checking || loading) && <Loader2 className="w-10 h-10 text-red-500 animate-spin mb-3" />}
            <p className="text-white/60 text-xs font-medium">
              {selected ? `Loading ${selected.name}...` : checking ? "Checking sources..." : "No responsive source. Retry or choose a server below."}
            </p>
          </div>
        )}
        {selected && <iframe
          key={selected.name}
          title={selected.name}
          src={selected.url(tmdbId, mediaType === "tv", season, episode)}
          onLoad={() => setLoaded(selected.name)}
          onError={failSource}
          className="absolute inset-0 w-full h-full border-none z-10"
          allowFullScreen
          scrolling="no"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; fullscreen; gyroscope; picture-in-picture"
          referrerPolicy="origin"
        />}
      </div>
      <div className="bg-[#0f0f0f] border-t border-white/5 w-full px-4 md:px-8 py-3 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-2 text-white/60 text-xs font-medium">
          <Server className="h-4 w-4" /> Server
          {checking && <Loader2 className="w-3 h-3 animate-spin" />}
          {working.length}/{ALL_SERVERS.length} embed pages responded
        </span>
        {!checking && working.length < ALL_SERVERS.length && <button onClick={onRetry} className="text-xs text-white underline">Retry check</button>}
        {ALL_SERVERS.map((server) => {
          const result = health.get(server.name);
          const unverified = failed.includes(server.name) || result?.working === false;
          return (
            <button key={server.name}
              onClick={() => {
                if (server !== selected) setLoaded(undefined);
                setFailed((prev) => prev.filter((name) => name !== server.name));
                setManual(server.name);
              }}
              title={`${server.name}${server.hindi ? " · Hindi" : ""}${server.ads ? ` · ${server.ads} ads` : ""}${unverified ? " · Unverified, try manually" : result ? ` · ${result.latencyMs}ms` : ""}`}
              className={`px-3 py-1.5 rounded-lg text-xs md:text-[13px] font-bold whitespace-nowrap inline-flex items-center gap-1.5 ${
                server === selected ? "bg-red-600 text-white" : "bg-white/5 text-white/60 hover:text-white hover:bg-white/10"
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${unverified ? "bg-gray-400" : result ? "bg-green-400" : checking ? "bg-yellow-400 animate-pulse" : "bg-gray-400"}`} />
              {server.name}
              {server.hindi && <span className="text-[9px] font-extrabold px-1 rounded bg-white/10">HI</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
