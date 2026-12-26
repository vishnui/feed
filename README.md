# Learning feed

A personal YouTube feed ranked for learning instead of engagement. It covers three topics: startups, mechanical engineering, and go-to-market and sales. Clicking a video plays it in an embedded player beside the list.

This is a standard [Next.js](https://nextjs.org) App Router project in TypeScript, created with `create-next-app`. It has one page and no server-side code or environment variables: everything runs in the browser.

## Run it

```sh
npm install
npm run dev
```

Open <http://localhost:3000>. On first load the page asks for a YouTube Data API v3 key and walks through creating one. The key is free and stays in your browser's local storage. Restrict it in Google Cloud to the YouTube Data API and to the addresses you serve the site from, for example `http://localhost:3000/*` and your production domain. The first load uses about 165 of the 10,000 free units a day.

Other scripts: `npm run build`, `npm start`, `npm run lint`.

## Deploy

The project deploys to Vercel as is. Import the repository and accept the detected Next.js settings. No environment variables are needed.

## Layout

| Path | What it holds |
| --- | --- |
| `app/` | Root layout, the single page, global styles |
| `components/` | Client components: header, player, feed list, score breakdown, sources and tuning |
| `lib/seeds.ts` | Topics, the starting channels, and the searches used to find new ones |
| `lib/scoring.ts` | Feature extraction, the learning score, and the feed re-rank |
| `lib/youtube.ts` | YouTube Data API calls, refresh, comment evidence, source discovery |
| `lib/store.ts` | App state, local storage, and the actions components call |
| `lib/player.ts` | The embedded YouTube player and watch-progress tracking |

## How ranking works

Each video gets a learning score out of 100. The breakdown is shown beside the player, and the weights are adjustable under **Sources & tuning**. Raw view counts and watch time are never used.

| Signal | What it rewards |
| --- | --- |
| Depth | 8 to 50 minute videos over clips |
| Substance | Chapters, reference links, lecture and tutorial formats |
| On topic | Match to the three topics |
| Trusted source | A curated weight for each channel |
| Viewer approval | Likes and comments per view |
| Freshness | Recency, decaying slowly for fundamentals and faster for sales tactics |
| Standout | Views relative to that channel's own median |
| Comment evidence | Top comments that talk about learning or understanding |

Shorts, clickbait titles and entertainment categories are penalised. Rating a video "Taught me something" or "Not useful" shifts that channel and similar titles. The list discounts repeat videos from one channel, keeps the three topics balanced, and does not autoplay.

**Find new sources** runs YouTube searches (100 units each), scores the results the same way, and suggests the channels behind the best ones.

## Sources

The 57 starting channels are in `lib/seeds.ts`. Their handles have not been checked against the live API. Any that do not resolve show as "Not found" in the app and can be re-added by link.

## Data

Watch history, ratings, sources and the API key live in the browser's local storage for the address the site is served from. Use **Download my data** before changing browser or domain.

## Status

Tested in Chromium against a mocked YouTube Data API. Not yet run against the real API or a real embedded player.
