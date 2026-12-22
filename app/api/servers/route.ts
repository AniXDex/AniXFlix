import { ALL_SERVERS, type ServerHealth } from "@/lib/servers";

const PROBE_TIMEOUT_MS = 3000;
const HEALTH_TTL_MS = 10 * 60 * 1000;
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

// Detect common error pages. HTML alone cannot confirm video playback.
// Checked ONLY in <title> (player JS bundles contain error-handling strings
// like "movie not found", so body matching false-positives).
const DEAD_MARKS = [
  "video not found",
  "content not found",
  "page not found",
  "has been removed",
  "has been deleted",
  "no streams found",
  "no sources found",
  "no stream available",
  "invalid id",
  "invalid imdb",
  "invalid tmdb",
  "episode not found",
  "movie not found",
  "origin is unreachable",
  "just a moment",
  "attention required",
];

const cache = new Map<string, { expires: number; data: ServerHealth[] }>();

async function probe(url: string, signal: AbortSignal): Promise<{ working: boolean; latencyMs: number }> {
  const started = Date.now();
  const latency = () => Date.now() - started;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
  try {
    const requestPage = () => fetch(url, {
      signal: AbortSignal.any([signal, controller.signal]),
      headers: { "User-Agent": UA, Accept: "text/html" },
      redirect: "follow",
      cache: "no-store",
    });
    // A connection reset can be transient. Both attempts share the original deadline.
    const res = await requestPage().catch((error) => {
      if (signal.aborted || controller.signal.aborted || !["ECONNRESET", "EAI_AGAIN", "UND_ERR_SOCKET"].includes(error?.cause?.code)) throw error;
      return requestPage();
    });
    if (!res.ok) return { working: false, latencyMs: latency() };
    const ancestors = res.headers.get("content-security-policy")?.match(/(?:^|;)\s*frame-ancestors\s+([^;]+)/i)?.[1].trim();
    if (ancestors === "'none'" || ancestors === "'self'" ||
        (!ancestors && /^(deny|sameorigin)$/i.test(res.headers.get("x-frame-options") ?? ""))) {
      return { working: false, latencyMs: latency() };
    }
    if (!res.body) return { working: false, latencyMs: latency() };
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let text = "";
    while (text.length < 12000) {
      const { done, value } = await reader.read();
      if (done) break;
      text += decoder.decode(value.subarray(0, 12000), { stream: true });
      if (text.length >= 1024 && /<\/title>|<\/head>/i.test(text)) break;
    }
    // A small HTML wrapper can bootstrap an entire player.
    if (text.length < 1024 && !/<(?:script|video|iframe)\b/i.test(text)) return { working: false, latencyMs: latency() };
    // Dead markers are checked in <title> only: player bundles embed
    // error-handling strings ("movie not found") that false-positive in body.
    const title = (text.slice(0, 12000).match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "")
      .trim().toLowerCase();
    if (/^(?:error\s+)?404(?:$|\s*[-:|]|\s+not found)/.test(title)) return { working: false, latencyMs: latency() };
    for (const mark of DEAD_MARKS) {
      if (title.includes(mark)) return { working: false, latencyMs: latency() };
    }
    return { working: true, latencyMs: latency() };
  } catch {
    return { working: false, latencyMs: latency() };
  } finally {
    clearTimeout(timer);
    controller.abort();
  }
}

export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const tmdbId = params.get("id");
  const mediaType = params.get("type");
  const season = Number(params.get("season") ?? 1);
  const episode = Number(params.get("episode") ?? 1);
  if (!tmdbId || !/^\d{1,10}$/.test(tmdbId) || (mediaType !== "movie" && mediaType !== "tv") ||
      !Number.isSafeInteger(season) || season < 0 || !Number.isSafeInteger(episode) || episode < 1) {
    return new Response("Invalid title or episode", { status: 400 });
  }
  const key = `${tmdbId}:${mediaType}:${season}:${episode}`;
  const hit = cache.get(key);
  const headers = { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store, no-transform", "X-Accel-Buffering": "no" };
  const line = (result: ServerHealth) => JSON.stringify(result) + "\n";
  if (!params.has("retry") && hit && Date.now() < hit.expires) {
    return new Response(hit.data.map(line).join(""), { headers });
  }

  const abort = new AbortController();
  const signal = AbortSignal.any([request.signal, abort.signal]);
  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();
      const data: ServerHealth[] = [];
      await Promise.all(ALL_SERVERS.map(async (def) => {
        const result = await probe(def.url(tmdbId, mediaType === "tv", season, episode), signal);
        if (signal.aborted) return;
        const entry = { name: def.name, ...result };
        data.push(entry);
        controller.enqueue(encoder.encode(line(entry)));
      }));
      if (!signal.aborted && data.some((entry) => entry.working)) {
        if (cache.size >= 500) cache.delete(cache.keys().next().value!);
        const ttl = data.every((entry) => entry.working) ? HEALTH_TTL_MS : 60000;
        cache.set(key, { expires: Date.now() + ttl, data });
      }
      if (!abort.signal.aborted) controller.close();
    },
    cancel() { abort.abort(); },
  });
  return new Response(stream, { headers });
}
