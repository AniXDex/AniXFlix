<p align="center">
  <img src="public/logo.svg" alt="AniXFlix" width="260" />
</p>

**AniXFlix** is a movie and TV directory for the web and Android. Browse TMDB catalogs, save titles on your device, and open third-party players. AniXFlix does not host video files.

[Features](#features) · [How it works](#how-it-works) · [Quick start](#quick-start) · [Sources](#sources-and-integrations) · [API](#http-api) · [Android](#android)

## Features

| Area | What you can do |
| --- | --- |
| Home | Swipe through featured titles, switch the daily Top 10 between movies and series, and explore cinemas, TV this week, top-rated titles, upcoming releases and genres. The feed refreshes hourly. |
| Browse & search | Filter by genre, popularity, rating or release status. Search movies and series, revisit recent searches, browse platforms and load more results. |
| Title details | Explore ratings, cast, similar titles, seasons and episodes. Add a title to **My List** or open the player. |
| Playback | Switch servers, identify Hindi options, search episodes by number, move between episodes and share a link to a specific season and episode. Tabs include related titles, details, clips and photos. |
| Library | Reopen titles from History or Continue Watching. The latter remembers the title and episode; playback position depends on the embedded player. |
| Mobile | Below 768px, a floating dock, swipeable poster rows and compact player controls replace the desktop layout. The dock hides during playback. Page transitions respect reduced motion. |

## How it works

```mermaid
flowchart TD
    Web[Browser] --> UI[Next.js App Router]
    Android[Flutter WebView] --> UI
    UI --> Catalog[Home, browse and search]
    Catalog --> Details[Title and episode details]
    Catalog --> Data[Server components and actions]
    Details --> Data
    Data <--> TMDB[(TMDB API)]
    UI <--> Library[(Zustand and localStorage)]
    Details --> Player[Player]
    Player --> Checks[Parallel server checks]
    Checks --> Choice[Automatic fallback or manual choice]
    Player --> Embed[Third-party iframe]
    Choice --> Embed
```

The [player](components/player/index.tsx) opens NXShA while checks run. On an iframe error or an eight-second automatic load timeout, it tries ModiPlay, Filmu, ScreenScape and ScreenScape Hindi, then responsive alternatives. VIDOUT is manual only. A successful check means the embed page responded; it cannot confirm video playback.

## Quick start

Use **Node.js 20.9+**, npm and a [TMDB v3 API key](https://developer.themoviedb.org/docs/getting-started). Create `.env.local` in the repository root before starting or building:

```dotenv
TMDB_API_KEY=your_v3_api_key_here
```

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Keep the key server-side and out of Git. No database or separate playback service is required to run the web app.

- **Production:** `npm run build` followed by `npm start`.
- **Checks:** `npm run lint` and `npx tsc --noEmit`.
- **Deployment:** Set `TMDB_API_KEY` in the hosting environment and review [allowed origins](lib/origin.ts) for the movie API.

## Sources and integrations

| Source | Role and implementation |
| --- | --- |
| [TMDB](https://developer.themoviedb.org/) | [Metadata, rankings, search and discovery](lib/tmdb.ts), [title mapping](lib/mapTmdbToAnix.ts), posters, logos and backdrops. Provider discovery uses India (`IN`). |
| [Catalog filters](lib/providers.ts) | Netflix, Amazon Prime, Jio Hotstar, Jio OTT, MX Player, Sony Liv and Zee 5. [K-drama](app/actions/provider.ts) filters Korean-language dramas. These filters are independent of playback servers. |
| [Playback sources](lib/servers.ts) | Embed URLs, Hindi labels and ad estimates. [Playback links](lib/playback.ts) use TMDB IDs, e.g. `/play?tmdbId=1396&type=tv&s=1&e=1`. The [special episode page](app/watch/s2ep6/page.tsx) uses Hubstream. |
| [YouTube](https://www.youtube.com/) & [IconsClub](https://iconsclub.xyz/) | [Trailers and clips](components/player/PlayerTabs.tsx) and [platform logos](lib/iconsclub.ts). |

The [web app](app) uses Next.js 16, React 19 and TypeScript. [UI components](components) use Tailwind CSS 4, Radix, Lucide, Embla and Framer Motion. The [Zustand store](store/useStore.ts) persists lists and searches in `localStorage`; playback selection and checks use `sessionStorage`. Clearing site data removes these records. [Vercel Analytics](app/layout.tsx) and external embeds receive their own network requests.

## HTTP API

All routes use `GET`. See [route handlers](app/api) and [server actions](app/actions) for details.

| Route | Returns |
| --- | --- |
| `/api/movies` | Popular movies by default; `?trending=true` for trending titles or `?featured=true` for the first five. |
| `/api/movies/[movieId]` or `/api/movies/public/[publicId]` | One mapped title, checking movies first and then TV. |
| `/api/images/[type]/[id]` | A `302` redirect to a preferred English backdrop or the supplied `fallback` URL. |
| `/api/servers?id=1396&type=tv&season=1&episode=1` | One JSON line per server check, streamed as NDJSON. Use `type=movie` for films. |

## Android

The [Flutter app](AniXFlixApk/) wraps the hosted website with a splash screen, connectivity checks, an offline screen and Android back navigation. It requires Flutter with Dart `^3.12.2` and the Android SDK.

```sh
cd AniXFlixApk
flutter pub get
flutter run
```

Use `flutter build apk --release` for a release APK. The [WebView](AniXFlixApk/lib/screens/web_view_screen.dart) loads `https://anixflix-iota.vercel.app/` by default. Review its start URL and navigation rules when changing deployments or embed providers.

## Attribution and terms

This product uses the TMDB API but is not endorsed or certified by TMDB. Third-party providers control media availability and playback.

[Privacy](app/%28main%29/privacy/page.tsx) · [DMCA](app/%28main%29/dmca/page.tsx) · [License](LICENSE) — © 2026 AniXDex. All rights reserved.
