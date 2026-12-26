# Learning feed

A personal YouTube feed ranked for learning instead of engagement. It covers three topics: startups, mechanical engineering, and go-to-market and sales. Clicking a video plays it in an embedded player beside the list.

This is a standard [Next.js](https://nextjs.org) App Router project in TypeScript, created with `create-next-app`. It has one page and one API route. The route forwards requests to the YouTube Data API and adds the API key, which is read from an environment variable and never sent to the browser.

## Run it

```sh
npm install
cp .env.example .env.local   # then put your key in it
npm run dev
```

Open <http://localhost:3000>. The first load uses about 165 of the 10,000 free units a day.

The app stops sending YouTube requests once a browser's count for the day would pass 9,500 units, and starts again when the count resets at midnight Pacific time. The count is kept per browser, so it does not see units spent from other browsers or devices. For a limit that covers everything, lower the "Queries per day" quota for the API in the Google Cloud console.

Other scripts: `npm run build`, `npm start`, `npm run lint`.

## API key

The app needs one environment variable:

| Variable | Value |
| --- | --- |
| `YOUTUBE_API_KEY` | A YouTube Data API v3 key |

To create a key, make a project at <https://console.cloud.google.com>, enable **YouTube Data API v3** under APIs & Services, then create an API key under Credentials. Restrict the key to the YouTube Data API. Leave its application restriction as None: requests come from the server, so a website restriction would block them.

If the variable is missing, the page says so and shows these steps.

## Deploy

Import the repository on Vercel and accept the detected Next.js settings. Add `YOUTUBE_API_KEY` under the project's Settings, Environment Variables, then redeploy.

The `/api/youtube` route is public, like the rest of the site. It only forwards the five read-only resources the feed uses, but anyone who finds the URL can spend the key's daily quota. Turn on Vercel's deployment protection if that matters to you.

## Layout

| Path | What it holds |
| --- | --- |
| `app/` | Root layout, the single page, global styles |
| `app/api/youtube/[resource]/route.ts` | Forwards YouTube Data API requests and adds the key |
| `components/` | Client components: header, player, feed list, score breakdown, sources and tuning |
| `lib/seeds.ts` | Topics, the starting channels, and the searches used to find new ones |
| `lib/scoring.ts` | Feature extraction, the learning score, and the feed re-rank |
| `lib/youtube.ts` | Calls to the API route, refresh, comment evidence, source discovery |
| `lib/store.ts` | App state, local storage, and the actions components call |
| `lib/player.ts` | The embedded YouTube player and watch-progress tracking |

## How ranking works

Each video gets a learning score out of 100. The breakdown is shown beside the player, and the weights are adjustable under **Sources & tuning**. Watch time is never used.

| Signal | What it rewards |
| --- | --- |
| Depth | 8 to 50 minute videos over clips |
| Substance | Chapters, reference links, lecture and tutorial formats |
| On topic | Match to the three topics |
| Views | Total views, on a log scale from 1,000 to 1,000,000 |
| Viewer approval | Likes and comments per view |
| Standout | Views relative to that channel's own median |
| Comment evidence | Top comments that talk about learning or understanding |

Shorts, clickbait titles and entertainment categories are penalised. Rating a video "Taught me something" or "Not useful" shifts that channel and similar titles. The list discounts repeat videos from one channel, keeps the three topics balanced, and does not autoplay.

**Find new sources** runs YouTube searches (100 units each), scores the results the same way, and suggests the channels behind the best ones.

## Sources

The 59 starting channels are in `lib/seeds.ts`. Each carries a channel ID read from the channel's own YouTube page, and is accepted only if the channel's name matches; handles are the fallback. Any channel that still does not resolve shows as "Not found" in the app and can be re-added by link.

The startup and go-to-market lists lean on what top venture firms publish and point to: three of the four channels behind the YC Library's videos (the fourth, Stanford Online, is a general course channel), First Round's own channel (the only one First Round Review embeds more than twice), and the channels of firms such as a16z, Sequoia, Benchmark, Kleiner Perkins, Bessemer, Greylock, Khosla and NFX. S3 and Relentless are hard-tech picks with no venture-firm link.

After changing the list, raise `SEED_REV` in the same file. Browsers then pick up new names and topics, look up any seed they had marked "Not found" once more, and drop any untouched seed named in `RETIRED`, along with its cached videos. Channels you added yourself, and anything saved or watched, stay.

## Data

Watch history, ratings, sources and cached videos live in the browser's local storage for the address the site is served from. Use **Download my data** before changing browser or domain.

## Status

Tested in Chromium against a mocked YouTube Data API. The API route has been run against the real API only with an invalid key, to confirm errors pass through. The feed has not yet run with a real key or a real embedded player.
