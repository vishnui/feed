# Learning feed

A personal YouTube feed ranked for learning instead of engagement. It covers three topics: startups, mechanical engineering, and go-to-market and sales. Clicking a video plays it in an embedded player beside the list.

The whole app is one static file, `index.html`. There is no build step and no server-side code.

## Run it

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000>. The page must be served over http or https: YouTube refuses to play inside a page opened as a file.

On first load the page asks for a YouTube Data API v3 key and walks through creating one. The key is free, stays in your browser, and should be restricted to the address you serve the page from. The first load uses about 165 of the 10,000 free units a day.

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

The 57 starting channels are listed in the `SEEDS` array near the top of the script in `index.html`. Their handles have not been checked against the live API. Any that do not resolve show as "Not found" in the app and can be re-added by link.

## Data

Watch history, ratings, sources and the API key live in the browser's local storage for the address the page is served from. Use **Download my data** before changing browser, port or domain.

## Status

Tested in Chromium against a mocked YouTube Data API. Not yet run against the real API or a real embedded player.
