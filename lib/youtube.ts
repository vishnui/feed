import { DISCOVER, seedFor } from "./seeds";
import { clamp, ingest, scoreVideo, sourcesByChannel, type YtVideoItem } from "./scoring";
import {
  QUOTA_CAP,
  S,
  findSource,
  notify,
  pendingSources,
  quotaUsedToday,
  rankFeed,
  saveComments,
  saveMeta,
  saveSources,
  saveVideos,
  scoreEnv,
  setStatus,
  spend,
  updateMedians,
} from "./store";
import type { CatKey, DiscoveredChannel, Source, Video } from "./types";

/* ------------------------------------------------------------------
   YouTube Data API v3, reached through this app's /api/youtube route,
   which adds the server's API key. Each call's quota cost is counted
   as it is made.
   ------------------------------------------------------------------ */
const API = "/api/youtube/";

class ApiError extends Error {
  constructor(
    public reason: string,
    message: string,
    public status?: number,
  ) {
    super(message);
  }
}

interface ApiErrorBody {
  error?: { message?: string; status?: string; errors?: { reason?: string }[] };
}

/** Units for requests that have been sent but not yet answered. */
let inFlight = 0;

async function yt<T>(path: string, params: Record<string, string | number | undefined>, cost: number): Promise<T> {
  // Refuse anything that would take today's use past the cap, counting requests still in the air.
  if (quotaUsedToday() + inFlight + cost > QUOTA_CAP) {
    throw new ApiError("quotaCap", "Daily quota cap reached.");
  }
  inFlight += cost;
  try {
    return await send<T>(path, params, cost);
  } finally {
    inFlight -= cost;
  }
}

async function send<T>(path: string, params: Record<string, string | number | undefined>, cost: number): Promise<T> {
  const u = new URL(API + path, location.origin);
  for (const k of Object.keys(params)) {
    const v = params[k];
    if (v != null) u.searchParams.set(k, String(v));
  }
  let r: Response;
  try {
    r = await fetch(u);
  } catch {
    throw new ApiError("network", "Could not reach the server. Check your connection and try again.");
  }
  if (r.ok) {
    spend(cost);
    S.ui.keyMissing = false;
    return (await r.json()) as T;
  }
  let body: ApiErrorBody = {};
  try {
    body = (await r.json()) as ApiErrorBody;
  } catch {
    /* not JSON */
  }
  const er = body.error || {};
  const reason = er.errors?.[0]?.reason || er.status || String(r.status);
  // Requests the route turned away before calling YouTube cost nothing.
  if (reason !== "keyMissing" && reason !== "upstream") spend(cost);
  throw new ApiError(reason, er.message || r.statusText, r.status);
}

/** Turn an API failure into something the visitor can act on. */
function explain(e: unknown): string {
  if (!(e instanceof ApiError)) return "Something went wrong: " + (e instanceof Error ? e.message : String(e));
  const m = (e.message || "").toLowerCase();
  if (e.reason === "network") return e.message;
  if (e.reason === "quotaCap") {
    return `Stopped to stay under ${QUOTA_CAP.toLocaleString("en-US")} of the 10,000 YouTube API units for today (${quotaUsedToday().toLocaleString("en-US")} used). No more requests will be sent until the count resets at midnight Pacific time. Cached videos still work.`;
  }
  if (e.reason === "upstream") return "The server could not reach the YouTube API. Try again in a moment.";
  if (/quota|ratelimit|dailylimit/i.test(e.reason)) {
    return "Today's YouTube API allowance is used up. It resets at midnight Pacific time. Cached videos still work.";
  }
  if (m.includes("api key not valid") || e.reason === "keyInvalid") {
    return "YouTube rejected the API key in YOUTUBE_API_KEY. Check that the whole key was copied into the environment variable, then redeploy.";
  }
  if (m.includes("referer") || m.includes("referrer")) {
    return "This key has a website restriction, which blocks calls made from the server. In Google Cloud, set the key's application restriction to None and restrict it to YouTube Data API v3 instead.";
  }
  if (/accessNotConfigured|SERVICE_DISABLED/i.test(e.reason) || m.includes("has not been used") || m.includes("is disabled")) {
    return "YouTube Data API v3 is not enabled for this key's project. Enable it in Google Cloud (APIs & Services, Library), wait a minute, then refresh.";
  }
  return "YouTube API error: " + (e.message || e.reason);
}

/** Record a failed run. A missing server key shows the setup panel instead of an error. */
function fail(e: unknown) {
  if (e instanceof ApiError && e.reason === "keyMissing") {
    S.ui.keyMissing = true;
    S.ui.error = null;
  } else {
    S.ui.error = explain(e);
  }
  S.ui.status = "";
}

/** Errors that will repeat on every call, so the whole run should stop. */
function isFatal(e: unknown): boolean {
  if (!(e instanceof ApiError)) return true;
  if (["network", "keyMissing", "upstream", "quotaCap"].includes(e.reason)) return true;
  if (e.status === 400 && /key/i.test(e.message || "")) return true;
  return e.status === 403 && !/commentsDisabled|playlist|videoNotFound|forbidden$/i.test(e.reason);
}

/** Run fn over items, n at a time. Per-item failures are skipped unless they are fatal. */
async function pool<T>(items: T[], n: number, fn: (item: T) => Promise<void>) {
  let i = 0;
  let fatal: unknown = null;
  const worker = async () => {
    while (i < items.length && !fatal) {
      const it = items[i++];
      try {
        await fn(it);
      } catch (e) {
        if (isFatal(e)) fatal = e;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, worker));
  if (fatal) throw fatal;
}

interface ChannelList {
  items?: {
    id: string;
    snippet: { title: string; customUrl?: string };
    contentDetails: { relatedPlaylists: { uploads: string } };
    statistics: { subscriberCount?: string };
  }[];
}

const plain = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Does a channel title look like one of the names we expect? Guards against a wrong ID in the seed list. */
function nameFits(title: string, names: string[]) {
  const t = plain(title);
  return !!t && names.map(plain).some((n) => n && (t.includes(n) || n.includes(t)));
}

async function resolveSource(s: Source) {
  const seed = s.seed ? seedFor(s.h) : undefined;
  // Ways to find the channel, most reliable first. Each costs one unit and we stop at the first hit.
  const tries: { by: Record<string, string>; names?: string[] }[] = [];
  if (s.id) tries.push({ by: { id: s.id } });
  else {
    if (seed?.id) tries.push({ by: { id: seed.id }, names: [seed.n, ...(seed.aka || [])] });
    for (const h of seed?.alt || []) tries.push({ by: { forHandle: "@" + h } });
    if (s.h) tries.push({ by: { forHandle: "@" + s.h } });
  }
  let it: NonNullable<ChannelList["items"]>[number] | undefined;
  for (const t of tries) {
    const j = await yt<ChannelList>("channels", { part: "snippet,contentDetails,statistics", maxResults: 1, ...t.by }, 1);
    const hit = j.items?.[0];
    if (hit && (!t.names || nameFits(hit.snippet.title, t.names))) {
      it = hit;
      break;
    }
  }
  if (!it) {
    s.st = "missing";
    return;
  }
  s.id = it.id;
  s.up = it.contentDetails.relatedPlaylists.uploads;
  s.subs = Number(it.statistics.subscriberCount) || 0;
  if (!s.n) s.n = it.snippet.title;
  if (!s.h && it.snippet.customUrl) s.h = it.snippet.customUrl.replace(/^@/, "");
  s.st = "ok";
}

interface PlaylistItems {
  items?: { contentDetails: { videoId: string } }[];
  nextPageToken?: string;
}

async function uploadsOf(s: Source, depth: number): Promise<string[]> {
  const ids: string[] = [];
  let token: string | undefined;
  do {
    let j: PlaylistItems;
    try {
      j = await yt<PlaylistItems>("playlistItems", { part: "contentDetails", playlistId: s.up, maxResults: 50, pageToken: token }, 1);
    } catch (e) {
      if (isFatal(e)) throw e;
      return ids;
    }
    for (const it of j.items || []) ids.push(it.contentDetails.videoId);
    token = j.nextPageToken;
  } while (token && ids.length < depth);
  return ids.slice(0, depth);
}

async function fetchDetails(ids: string[]): Promise<Video[]> {
  const chunks: string[][] = [];
  for (let i = 0; i < ids.length; i += 50) chunks.push(ids.slice(i, i + 50));
  const out: Video[] = [];
  await pool(chunks, 4, async (chunk) => {
    const j = await yt<{ items?: YtVideoItem[] }>("videos", { part: "snippet,contentDetails,statistics", id: chunk.join(","), maxResults: 50 }, 1);
    for (const it of j.items || []) {
      const v = ingest(it);
      if (v) out.push(v);
    }
  });
  return out;
}

/** Look up new channels, read each channel's latest uploads, and score any video not yet cached. */
export async function refresh() {
  if (S.ui.busy) return;
  S.ui.busy = true;
  S.ui.error = null;
  notify(false);
  try {
    const todo = pendingSources();
    if (todo.length) {
      setStatus(`Finding ${todo.length} channels…`);
      await pool(todo, 6, resolveSource);
      saveSources();
    }
    const live = S.sources.filter((s) => !s.off && s.up);
    const found = new Set<string>();
    let done = 0;
    await pool(live, 6, async (s) => {
      for (const id of await uploadsOf(s, S.settings.depth)) found.add(id);
      setStatus(`Reading uploads: ${++done} of ${live.length} channels`);
    });
    const now = Date.now();
    // Fetch what is new, and re-fetch recent videos whose like and view counts are still moving.
    const need = [...found].filter((id) => {
      const v = S.videos[id];
      return !v || (now - v.p < 30 * 864e5 && now - v.f > 3 * 864e5);
    });
    setStatus(`Scoring ${need.length} new videos…`);
    for (const v of await fetchDetails(need)) S.videos[v.id] = v;
    updateMedians();
    saveVideos();
    saveSources();
    S.meta.lastRefresh = Date.now();
    saveMeta();
    S.ui.status = "";
    notify();
    if (S.settings.comments) {
      rankFeed();
      await commentPass();
    }
  } catch (e) {
    fail(e);
  } finally {
    S.ui.busy = false;
    notify();
  }
}

/* Comment evidence: do the top comments talk about learning? One unit per video, cached for good. */
const LEARN = /\b(learn(?:ed|t|ing)?|underst(?:and|ood)|explain(?:ed|s|ing)?|explanation|clear(?:ly|est)?|taught|teach(?:er|ing|es)?|lecture|professor|notes|insight(?:ful|s)?|informative|educational|helpful|useful|concepts?|finally (?:get|got)|thank(?:s| you)|best (?:video|explanation|resource))\b/i;

interface CommentThreads {
  items?: { snippet?: { topLevelComment?: { snippet?: { textDisplay?: string } } } }[];
}

async function commentPass() {
  const top = S.ui.feed.slice(0, 24).map((c) => c.v.id).filter((id) => !S.csig[id]);
  if (!top.length) return;
  await pool(top, 4, async (id) => {
    try {
      const j = await yt<CommentThreads>("commentThreads", { part: "snippet", videoId: id, maxResults: 30, order: "relevance", textFormat: "plainText" }, 1);
      const texts = (j.items || []).map((it) => it.snippet?.topLevelComment?.snippet?.textDisplay || "");
      const n = texts.length;
      const k = texts.filter((t) => LEARN.test(t)).length;
      const share = (k + 1.5) / (n + 5);
      S.csig[id] = { n, s: n >= 5 ? Math.round(clamp((share - 0.12) / 0.45) * 100) / 100 : null };
    } catch (e) {
      if (isFatal(e)) throw e;
      S.csig[id] = { n: 0, s: null };
    }
  });
  saveComments();
}

interface SearchList {
  items?: { id?: { videoId?: string }; snippet?: { channelId?: string } }[];
}

/** Search YouTube, score the results with the learning score, and rank the channels behind the best ones. */
export async function discover(cat: CatKey, custom?: string) {
  if (S.ui.busy) return;
  const queries = custom ? [custom] : DISCOVER[cat];
  S.ui.busy = true;
  S.ui.error = null;
  notify(false);
  try {
    const known = sourcesByChannel(S.sources);
    const ids = new Set<string>();
    let qi = 0;
    for (const q of queries) {
      setStatus("Searching: " + q);
      const j = await yt<SearchList>(
        "search",
        { part: "snippet", q, type: "video", maxResults: 25, order: "relevance", relevanceLanguage: "en", videoEmbeddable: "true", videoDuration: qi++ % 2 ? "medium" : "long" },
        100,
      );
      for (const it of j.items || []) {
        const id = it.id?.videoId;
        if (id && !known[it.snippet?.channelId || ""]) ids.add(id);
      }
    }
    const vids = await fetchDetails([...ids]);
    const pseudo: Source = { c: cat, p: 0.4, broad: true };
    const env = scoreEnv();
    const by: Record<string, DiscoveredChannel> = {};
    for (const v of vids) {
      const c = (by[v.ch] = by[v.ch] || { id: v.ch, n: v.cn, items: [], avg: 0, rank: 0 });
      c.items.push({ v, sc: scoreVideo(v, pseudo, env) });
    }
    const chans = Object.values(by).map((c) => {
      c.items.sort((a, b) => b.sc.total - a.sc.total);
      const top = c.items.slice(0, 3);
      c.avg = top.reduce((a, x) => a + x.sc.total, 0) / top.length;
      c.rank = c.avg * (1 + 0.15 * Math.min(c.items.length - 1, 3));
      return c;
    });
    chans.sort((a, b) => b.rank - a.rank);
    S.ui.discover = { cat, chans: chans.slice(0, 12) };
    S.ui.status = "";
  } catch (e) {
    fail(e);
  } finally {
    S.ui.busy = false;
    notify();
  }
}

/** Keep a channel found by search as a source, along with the videos already fetched for it. */
export function addDiscovered(channelId: string) {
  const d = S.ui.discover;
  const c = d?.chans.find((x) => x.id === channelId);
  if (!d || !c || findSource(channelId)) return;
  S.sources.push({ id: channelId, n: c.n, c: d.cat, p: 0.7, broad: true, st: "new", note: "Added from search" });
  for (const x of c.items) S.videos[x.v.id] = x.v;
  d.chans = d.chans.filter((x) => x.id !== channelId);
  saveSources();
  saveVideos();
  notify();
  void refresh();
}
