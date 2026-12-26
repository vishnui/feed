import { useSyncExternalStore } from "react";
import { RETIRED, SEEDS, SEED_REV, seedFor } from "./seeds";
import { DEFAULT_WEIGHTS, affinityOf, cleanWeights, buildFeed, scoreVideo, sourcesByChannel } from "./scoring";
import type {
  Affinity,
  Candidate,
  CatFilter,
  CatKey,
  CommentSignal,
  Discovery,
  ScoreEnv,
  Settings,
  Source,
  UserData,
  Video,
  View,
  WeightKey,
} from "./types";

/* ------------------------------------------------------------------
   One mutable state object, kept in this browser's local storage.
   Components subscribe with useStore() and re-render when it changes.
   ------------------------------------------------------------------ */
const emptyUser = (): UserData => ({ watched: {}, progress: {}, fb: {}, saved: {} });
const defaultSettings = (): Settings => ({
  hideWatched: true,
  minMin: 4,
  depth: 50,
  comments: true,
  weights: { ...DEFAULT_WEIGHTS },
});

export const S = {
  sources: [] as Source[],
  /** Handles of seed channels the visitor removed, so they stay removed */
  removed: [] as string[],
  videos: {} as Record<string, Video>,
  user: emptyUser(),
  settings: defaultSettings(),
  meta: { lastRefresh: 0, day: "", used: 0, seedRev: 0 },
  csig: {} as Record<string, CommentSignal>,
  ui: {
    cat: "all" as CatFilter,
    view: "feed" as View,
    current: null as string | null,
    /** True once the visitor has pressed play, so the poster gives way to the player */
    started: false,
    busy: false,
    /** The server has no YOUTUBE_API_KEY, so nothing can be fetched */
    keyMissing: false,
    status: "",
    error: null as string | null,
    playerError: null as string | null,
    /** Show the "did this teach you something" prompt */
    ask: false,
    discover: null as Discovery | null,
    feed: [] as Candidate[],
  },
};

const load = <T,>(k: string, d: T): T => {
  try {
    const v = localStorage.getItem("lf." + k);
    return v == null ? d : (JSON.parse(v) as T);
  } catch {
    return d;
  }
};
const save = (k: string, v: unknown): boolean => {
  try {
    localStorage.setItem("lf." + k, JSON.stringify(v));
    return true;
  } catch {
    return false;
  }
};

export const saveSources = () => {
  save("sources", S.sources);
  save("removed", S.removed);
};
export const saveUser = () => save("user", S.user);
const saveSettings = () => save("settings", S.settings);
export const saveMeta = () => save("meta", S.meta);
export const saveComments = () => save("csig", S.csig);
export function saveVideos() {
  if (save("videos", S.videos)) return;
  // Storage is full: keep the newest 60% and try once more.
  const ids = Object.keys(S.videos).sort((a, b) => S.videos[b].p - S.videos[a].p);
  for (const id of ids.slice(Math.floor(ids.length * 0.6))) delete S.videos[id];
  save("videos", S.videos);
}

/* ------------------------------------------------------------------
   Subscription
   ------------------------------------------------------------------ */
let version = 0;
let aff: Affinity = { ch: {}, term: {} };
const listeners = new Set<() => void>();

export function scoreEnv(): ScoreEnv {
  return { weights: S.settings.weights, csig: S.csig, aff, now: Date.now() };
}

/** Recompute what the views read: affinities, the ranked feed, and a default selection. */
function derive(force = false) {
  aff = affinityOf(S.user);
  if (S.ui.view !== "feed" && !force) return;
  S.ui.feed = buildFeed({
    videos: S.videos,
    sources: S.sources,
    user: S.user,
    settings: S.settings,
    cat: S.ui.cat,
    env: scoreEnv(),
  });
  if (!S.ui.current && S.ui.feed.length) S.ui.current = S.ui.feed[0].v.id;
}

/** Rank the feed now, whichever view is showing. */
export function rankFeed() {
  derive(true);
}

/** Tell subscribers the state changed. Pass false when ranking inputs did not change. */
export function notify(rerank = true) {
  if (rerank) derive();
  version++;
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const getVersion = () => version;
const getServerVersion = () => -1;

/** Returns -1 on the server and during hydration, when there is no stored state to show. */
export function useStore() {
  return useSyncExternalStore(subscribe, getVersion, getServerVersion);
}

/* ------------------------------------------------------------------
   Start-up
   ------------------------------------------------------------------ */
function mergeSeeds() {
  // The seed list has changed since this browser last looked.
  if (S.meta.seedRev !== SEED_REV) {
    retireSeeds();
    for (const s of S.sources) {
      const seed = s.seed ? seedFor(s.h) : undefined;
      if (!seed) continue;
      // Take the list's current name, topic and note, and give a channel
      // that could not be found one more lookup.
      s.n = seed.n;
      s.c = seed.c;
      s.broad = !!seed.broad;
      s.note = seed.note;
      if (s.st === "missing") s.st = "new";
    }
    S.meta.seedRev = SEED_REV;
    saveSources();
    saveMeta();
  }
  const have = new Set(S.sources.map((s) => (s.h || "").toLowerCase()));
  const ids = new Set(S.sources.map((s) => s.id).filter(Boolean));
  const gone = new Set(S.removed);
  for (const s of SEEDS) {
    const k = s.h.toLowerCase();
    if (have.has(k) || gone.has(k)) continue;
    if (s.id && (ids.has(s.id) || gone.has(s.id))) continue;
    S.sources.push({ h: s.h, n: s.n, c: s.c, broad: !!s.broad, note: s.note, seed: 1, st: "new" });
  }
}

/** Drop starting sources that have left the seed list, with their cached videos. Channels the user added stay. */
function retireSeeds() {
  const retired = new Set(RETIRED.map((h) => h.toLowerCase()));
  const out = S.sources.filter((s) => s.seed && retired.has((s.h || "").toLowerCase()));
  if (!out.length) return;
  S.sources = S.sources.filter((s) => !out.includes(s));
  const kept = new Set(S.sources.map((s) => s.id).filter(Boolean));
  const chans = new Set(out.map((s) => s.id).filter((id) => id && !kept.has(id)));
  let n = 0;
  for (const [id, v] of Object.entries(S.videos)) {
    // Anything saved or watched stays, so Saved and History keep working.
    if (!chans.has(v.ch) || S.user.saved[id] || S.user.watched[id]) continue;
    delete S.videos[id];
    n++;
  }
  if (n) saveVideos();
}

export function updateMedians() {
  const views: Record<string, number[]> = {};
  const count: Record<string, number> = {};
  const old = Date.now() - 30 * 864e5;
  for (const v of Object.values(S.videos)) {
    count[v.ch] = (count[v.ch] || 0) + 1;
    if (v.p < old && v.d >= 180) (views[v.ch] = views[v.ch] || []).push(v.v);
  }
  for (const s of S.sources) {
    const a = ((s.id && views[s.id]) || []).sort((x, y) => x - y);
    s.med = a.length >= 5 ? a[Math.floor(a.length / 2)] : 0;
    s.nv = (s.id && count[s.id]) || 0;
  }
}

function init() {
  // Earlier versions kept the API key in the browser. It now lives on the server.
  try {
    localStorage.removeItem("lf.key");
  } catch {
    /* storage unavailable */
  }
  S.sources = load<Source[]>("sources", []);
  S.removed = load<string[]>("removed", []);
  S.videos = load<Record<string, Video>>("videos", {});
  S.user = { ...emptyUser(), ...load<Partial<UserData>>("user", {}) };
  const st = load<Partial<Settings>>("settings", {});
  S.settings = { ...defaultSettings(), ...st, weights: cleanWeights(st.weights) };
  S.meta = { ...S.meta, ...load<Partial<typeof S.meta>>("meta", {}) };
  S.csig = load<Record<string, CommentSignal>>("csig", {});
  mergeSeeds();
  updateMedians();
  derive();
}
if (typeof window !== "undefined") init();

/* ------------------------------------------------------------------
   Reads
   ------------------------------------------------------------------ */
export function findVideo(id: string): Video | null {
  if (S.videos[id]) return S.videos[id];
  for (const c of S.ui.discover ? S.ui.discover.chans : []) {
    for (const x of c.items) if (x.v.id === id) return x.v;
  }
  return null;
}

/** The source a video belongs to, or a stand-in for search results from unknown channels. */
export function sourceFor(v: Video): Source | undefined {
  const src = sourcesByChannel(S.sources)[v.ch];
  if (src) return src;
  return S.ui.discover ? { c: S.ui.discover.cat, broad: true, n: v.cn } : undefined;
}

/** Saved or watched videos as scored cards, newest first. */
export function listFor(view: "saved" | "history"): Candidate[] {
  const ids =
    view === "saved"
      ? Object.keys(S.user.saved).sort((a, b) => S.user.saved[b] - S.user.saved[a])
      : Object.keys(S.user.watched).sort((a, b) => S.user.watched[b].at - S.user.watched[a].at);
  const by = sourcesByChannel(S.sources);
  const env = scoreEnv();
  const out: Candidate[] = [];
  for (const id of ids) {
    const v = S.videos[id];
    if (v) out.push({ v, src: by[v.ch], sc: scoreVideo(v, by[v.ch], env) });
  }
  return out;
}

/** Mean learning score of each source's cached videos, by channel ID. */
export function averageScores(): Record<string, number> {
  const env = scoreEnv();
  const by = sourcesByChannel(S.sources);
  const sum: Record<string, number> = {};
  const n: Record<string, number> = {};
  for (const v of Object.values(S.videos)) {
    const src = by[v.ch];
    if (!src || v.d < 180) continue;
    sum[v.ch] = (sum[v.ch] || 0) + scoreVideo(v, src, env).total;
    n[v.ch] = (n[v.ch] || 0) + 1;
  }
  const out: Record<string, number> = {};
  for (const ch of Object.keys(sum)) out[ch] = sum[ch] / n[ch];
  return out;
}

export const pacificDay = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
export const quotaUsedToday = () => (S.meta.day === pacificDay() ? S.meta.used : 0);

/** YouTube allows 10,000 units a day. The app stops itself here to leave a margin. */
export const QUOTA_CAP = 9500;
/** Units this browser may still spend today before the app stops sending requests. */
export const quotaLeft = () => Math.max(0, QUOTA_CAP - quotaUsedToday());
/** Sources that have not been looked up on YouTube yet. */
export const pendingSources = () => S.sources.filter((s) => !s.off && !s.up && s.st !== "missing");

/* ------------------------------------------------------------------
   Actions
   ------------------------------------------------------------------ */
/** Count YouTube Data API units against today's allowance, which resets at midnight Pacific. */
export function spend(units: number) {
  const day = pacificDay();
  if (S.meta.day !== day) {
    S.meta.day = day;
    S.meta.used = 0;
  }
  S.meta.used += units;
  saveMeta();
}

export function setStatus(text: string) {
  S.ui.status = text;
  notify(false);
}

export function setError(text: string | null) {
  S.ui.error = text;
  notify(false);
}

export function setCat(cat: CatFilter) {
  S.ui.cat = cat;
  S.ui.view = "feed";
  notify();
}

export function setView(view: View) {
  S.ui.view = view;
  notify();
}

export function toggleSaved(id: string) {
  if (S.user.saved[id]) delete S.user.saved[id];
  else S.user.saved[id] = Date.now();
  saveUser();
  notify();
}

export function markWatched(id: string, done: boolean, quiet = false) {
  const v = findVideo(id);
  S.user.watched[id] = { at: Date.now(), ch: v ? v.ch : "", t: v ? v.t : "", done: done ? 1 : 0 };
  saveUser();
  if (!quiet) notify();
}

export function toggleWatched(id: string) {
  if (S.user.watched[id]) {
    delete S.user.watched[id];
    saveUser();
    notify();
  } else markWatched(id, false);
}

/** Rate a video. Rating it the same way again clears the rating. */
export function setFeedback(id: string, s: 1 | -1) {
  const v = findVideo(id);
  if (!v) return;
  if (S.user.fb[id] && S.user.fb[id].s === s) delete S.user.fb[id];
  else S.user.fb[id] = { s, ch: v.ch, t: v.t, at: Date.now() };
  S.ui.ask = false;
  saveUser();
  notify();
}

export function setWeight(k: WeightKey, value: number) {
  S.settings.weights[k] = value;
  saveSettings();
  notify();
}

export function resetWeights() {
  S.settings.weights = { ...DEFAULT_WEIGHTS };
  saveSettings();
  notify();
}

export function setOption<K extends "hideWatched" | "minMin" | "depth" | "comments">(k: K, value: Settings[K]) {
  S.settings[k] = value;
  saveSettings();
  notify();
}

const sourceKey = (s: Source) => s.id || s.h || "";
export const findSource = (key: string) => S.sources.find((s) => sourceKey(s) === key);

export function toggleSource(key: string) {
  const s = findSource(key);
  if (!s) return;
  s.off = !s.off;
  saveSources();
  notify();
}

export function removeSource(key: string) {
  const s = findSource(key);
  if (!s) return;
  if (s.h) S.removed.push(s.h.toLowerCase());
  if (s.id) S.removed.push(s.id);
  S.sources = S.sources.filter((x) => x !== s);
  saveSources();
  notify();
}

function parseChannel(q: string): { id: string } | { h: string } | null {
  q = q.trim();
  let m = /(UC[\w-]{22})/.exec(q);
  if (m) return { id: m[1] };
  m = /@([\w.-]{3,})/.exec(q);
  if (m) return { h: m[1] };
  if (/^[\w.-]{3,}$/.test(q)) return { h: q };
  return null;
}

/** Add a channel from an @handle, a channel link or a channel ID. Returns false when it was not added. */
export function addSource(query: string, cat: CatKey): boolean {
  const p = parseChannel(query);
  if (!p) {
    setError("That does not look like a channel. Paste an @handle, a channel link or an ID starting with UC.");
    return false;
  }
  const handle = "h" in p ? p.h.toLowerCase() : null;
  const id = "id" in p ? p.id : null;
  if (S.sources.some((s) => (id && s.id === id) || (handle && (s.h || "").toLowerCase() === handle))) {
    setError("That channel is already a source.");
    return false;
  }
  S.sources.push({ ...p, c: cat, broad: false, st: "new" });
  if (handle) S.removed = S.removed.filter((h) => h !== handle);
  S.ui.error = null;
  saveSources();
  notify();
  return true;
}

export function clearCache() {
  S.videos = {};
  S.csig = {};
  saveComments();
  saveVideos();
  updateMedians();
  S.ui.current = null;
  S.ui.feed = [];
  notify();
}

/** Everything personal, as a JSON string for the backup file. */
export function exportData(): string {
  return JSON.stringify({ sources: S.sources, removed: S.removed, user: S.user, settings: S.settings });
}

export function importData(text: string) {
  try {
    const d = JSON.parse(text) as {
      sources?: Source[];
      removed?: string[];
      user?: Partial<UserData>;
      settings?: Partial<Settings>;
    };
    if (Array.isArray(d.sources)) S.sources = d.sources;
    if (Array.isArray(d.removed)) S.removed = d.removed;
    if (d.user) S.user = { ...emptyUser(), ...d.user };
    if (d.settings) {
      S.settings = { ...S.settings, ...d.settings, weights: cleanWeights(d.settings.weights) };
    }
    saveSources();
    saveUser();
    saveSettings();
    updateMedians();
    S.ui.error = null;
    notify();
  } catch {
    setError("That file is not a Learning feed backup.");
  }
}
