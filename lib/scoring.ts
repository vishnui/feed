import { CAT_KEYS } from "./seeds";
import type {
  Affinity,
  Candidate,
  CatFilter,
  CatKey,
  PartKey,
  Score,
  ScoreEnv,
  Settings,
  Source,
  UserData,
  Video,
  WeightKey,
} from "./types";

/* ------------------------------------------------------------------
   Lexicons. Each video is matched once, when it is first fetched.
   ------------------------------------------------------------------ */
const rx = (list: string[]) => list.map((t) => new RegExp("\\b" + t + "\\b", "i"));

const LEX: Record<CatKey, RegExp[]> = {
  startups: rx(["startups?", "founders?", "co-?founders?", "product[- ]market fit", "fundrais\\w+", "seed round", "series [abc]", "venture capital", "vcs?", "investors?", "pitch(?:es|ing| deck)?", "y combinator", "mvp", "customer discovery", "pivot\\w*", "bootstrap\\w*", "valuation", "cap table", "equity", "unit economics", "runway", "burn rate", "moats?", "business model", "entrepreneur\\w*", "company building", "ceo", "product management", "hiring", "ipo", "acquisition", "scal(?:e|ing) (?:a|your|the) (?:company|startup|business)"]),
  mech: rx(["mechanical", "machine design", "mechanisms?", "gears?", "gearbox\\w*", "bearings?", "shafts?", "fasteners?", "bolt(?:s|ed)?", "weld\\w*", "stress", "strain", "fatigue", "beams?", "torsion", "buckling", "fea", "finite element", "cad", "solidworks", "fusion ?360", "onshape", "toleranc\\w+", "gd&t", "machin(?:e|ed|ing|ist)", "cnc", "lathe", "milling", "injection mou?ld\\w*", "casting", "sheet metal", "dfm", "manufactur\\w+", "3d print\\w*", "additive", "thermodynamics?", "heat transfer", "fluid\\w*", "turbines?", "engines?", "pumps?", "hydraulics?", "pneumatics?", "actuators?", "robot\\w*", "kinematics?", "dynamics", "vibrations?", "control systems?", "pid", "steel", "alumini?um", "composites?", "metrology", "precision", "flexures?", "compliant", "prototyp\\w+", "torque", "motors?", "statics", "mechanics of materials", "strength of materials", "engineering"]),
  gtm: rx(["sales", "selling", "sellers?", "go[- ]to[- ]market", "gtm", "cold call\\w*", "cold emails?", "outbound", "inbound", "prospecting", "discovery calls?", "demos?", "pipeline", "quota", "clos(?:e|ing) (?:the |a |more )?deals?", "objections?", "negotiat\\w+", "pricing", "positioning", "messaging", "icp", "ideal customer", "buyers?", "procurement", "enterprise sales", "account executives?", "sdrs?", "bdrs?", "revenue", "arr", "churn", "retention", "customer success", "marketing", "demand gen\\w*", "product[- ]led", "plg", "meddp?icc?", "qualification", "forecast\\w*", "cro", "revops", "lead gen\\w*", "funnel", "conversion", "b2b", "first customers?"]),
};
const INSTR = rx(["lectures?", "courses?", "lessons?", "tutorials?", "masterclass", "workshop", "seminar", "how to", "explained", "explains?", "explainer", "introduction to", "intro to", "fundamentals?", "basics", "principles", "primer", "guide", "101", "deep dive", "case stud(?:y|ies)", "teardown", "breakdown", "walkthrough", "step[- ]by[- ]step", "frameworks?", "playbook", "lessons? (?:from|learned)", "analysis", "theory", "derivation", "how \\w+(?: \\w+){0,3} works?", "understanding", "(?:part|episode|lecture|module|class) ?#?\\d+", "office hours"]);
const HYPE = /\b(insane|shocking|you won'?t believe|destroy(?:ed|s)?|gone wrong|exposed|crazy|mind[- ]?blowing|get rich|millionaire|passive income|overnight|quit my job|changed my life|must watch|game[- ]?changer|unbelievable|secrets?|hacks?)\b/gi;
const FLUFF = /\b(reacts?|reaction|prank|challenge|vlog|giveaway|unboxing|roast|drama)\b/i;
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
const ACRONYMS = new Set(["SAAS", "MEDDIC", "MEDDICC", "MEDDPICC", "BANT", "SPIN", "NASA", "FMEA", "HVAC", "GD&T", "CMOS", "MEMS", "DARPA", "TSMC", "ASML", "HTML", "JSON"]);
const SOCIAL = /(instagram|twitter|x\.com|facebook|tiktok|patreon|amzn|amazon|linkedin|discord|twitch|spotify|apple\.com|youtube\.com|youtu\.be|bit\.ly|linktr\.ee|merch|shop|store|geni\.us)/i;
const STOP = new Set("about after again also because before being between could does from have into just like made make more most much only other over some such than that their them then there these they this those through very what when where which while with would your will here were been why how the and for you are not but can all one out get has had his her its who our new now way may any".split(" "));
/** YouTube category IDs: Entertainment, Comedy, Gaming, Music, Sports */
const LIGHT_CATEGORIES = [24, 23, 20, 10, 17];

export const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const r2 = (x: number) => Math.round(x * 100) / 100;
const hits = (res: RegExp[], text: string) => res.reduce((n, r) => n + (r.test(text) ? 1 : 0), 0);

function relevanceOf(title: string, tags: string, desc: string): Record<CatKey, number> {
  const out = {} as Record<CatKey, number>;
  for (const k of CAT_KEYS) {
    const w = 3 * hits(LEX[k], title) + 2 * hits(LEX[k], tags) + Math.min(hits(LEX[k], desc), 6);
    out[k] = r2(1 - Math.exp(-w / 5));
  }
  return out;
}

function instructionalOf(title: string, desc: string) {
  return r2(1 - Math.exp(-(2 * hits(INSTR, title) + Math.min(hits(INSTR, desc), 3)) / 2.5));
}

function hypeOf(title: string, desc: string, cat: number) {
  let h = 0;
  const words = title.split(/\s+/).filter((w) => /[A-Za-z]{4,}/.test(w));
  const caps = words.filter((w) => w === w.toUpperCase() && !ACRONYMS.has(w.replace(/[^A-Z&]/g, ""))).length;
  if (words.length) h += Math.min(0.5, (0.6 * caps) / words.length + (caps >= 2 ? 0.15 : 0));
  h += Math.min(0.3, 0.12 * (title.match(/!/g) || []).length);
  if (/\?\?|\?!|!\?/.test(title)) h += 0.1;
  h += Math.min(0.5, 0.25 * (title.match(HYPE) || []).length);
  if (EMOJI.test(title)) h += 0.15;
  if (/#shorts/i.test(title + " " + desc)) h += 0.6;
  if (FLUFF.test(title)) h += 0.4;
  if (LIGHT_CATEGORIES.includes(cat)) h += 0.25;
  return r2(clamp(h));
}

function chaptersOf(desc: string) {
  const m = desc.match(/^\s*[\[(]?(?:\d{1,2}:)?\d{1,2}:\d{2}[\])]?\s*[-–—:]?\s*\S/gm);
  return m && m.length >= 3 ? m.length : 0;
}

function refsOf(desc: string) {
  const urls = desc.match(/https?:\/\/[^\s)>\]]+/g) || [];
  return urls.filter((u) => !SOCIAL.test(u)).length;
}

/** Seconds in an ISO 8601 duration such as PT1H2M3S. */
export function isoDur(s: string | undefined) {
  const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(s || "");
  return m ? (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0) : 0;
}

/** The parts of a YouTube Data API `videos` item that the feed reads. */
export interface YtVideoItem {
  id: string;
  snippet?: {
    channelId?: string;
    channelTitle?: string;
    title?: string;
    description?: string;
    publishedAt?: string;
    categoryId?: string;
    liveBroadcastContent?: string;
    tags?: string[];
  };
  contentDetails?: { duration?: string; caption?: string };
  statistics?: { viewCount?: string; likeCount?: string; commentCount?: string };
}

/** Turn an API item into a compact cached record. Live and upcoming streams are skipped. */
export function ingest(it: YtVideoItem): Video | null {
  const sn = it.snippet || {};
  const cd = it.contentDetails || {};
  const st = it.statistics || {};
  if (sn.liveBroadcastContent && sn.liveBroadcastContent !== "none") return null;
  const d = isoDur(cd.duration);
  if (!d) return null;
  const title = sn.title || "";
  const desc = sn.description || "";
  const tags = (sn.tags || []).join(" ");
  const cat = Number(sn.categoryId) || 0;
  return {
    id: it.id,
    ch: sn.channelId || "",
    cn: sn.channelTitle || "",
    t: title,
    p: Date.parse(sn.publishedAt || "") || 0,
    d,
    v: Number(st.viewCount) || 0,
    l: st.likeCount != null ? Number(st.likeCount) : null,
    c: st.commentCount != null ? Number(st.commentCount) : null,
    cat,
    cap: cd.caption === "true" ? 1 : 0,
    chap: chaptersOf(desc),
    ref: refsOf(desc),
    dl: desc.length,
    ins: instructionalOf(title, desc),
    hy: hypeOf(title, desc, cat),
    rel: relevanceOf(title, tags, desc),
    f: Date.now(),
  };
}

/* ------------------------------------------------------------------
   Learning score
   ------------------------------------------------------------------ */
export const DEFAULT_WEIGHTS: Record<WeightKey, number> = {
  depth: 18,
  substance: 22,
  relevance: 18,
  views: 15,
  approval: 12,
};

/** Stored weights, keeping only the signals that still exist. */
export function cleanWeights(stored: Partial<Record<string, unknown>> | undefined): Record<WeightKey, number> {
  const out = { ...DEFAULT_WEIGHTS };
  for (const k of Object.keys(out) as WeightKey[]) {
    const x = stored?.[k];
    if (typeof x === "number" && isFinite(x)) out[k] = x;
  }
  return out;
}
/** Signals that always contribute and are not exposed as sliders. */
const FIXED_WEIGHTS = { standout: 5, comments: 5 };

export function allWeights(weights: Record<WeightKey, number>): Record<PartKey, number> {
  return { ...weights, ...FIXED_WEIGHTS };
}

/** Peaks for 12 to 50 minute videos; clips score near zero. */
function depthOf(sec: number) {
  const m = sec / 60;
  if (m < 1) return 0;
  if (m < 3) return 0.05;
  if (m < 8) return 0.3 + (0.5 * (m - 3)) / 5;
  if (m < 12) return 0.8 + (0.2 * (m - 8)) / 4;
  if (m <= 50) return 1;
  if (m <= 120) return 1 - (0.15 * (m - 50)) / 70;
  if (m <= 240) return 0.85 - (0.25 * (m - 120)) / 120;
  return 0.5;
}

/** Total views on a log scale: 1,000 scores nothing, 1,000,000 or more scores full marks. */
function viewsOf(views: number) {
  return clamp((Math.log10(views + 1) - 3) / 3);
}

const tokens = (t: string) => (t.toLowerCase().match(/[a-z][a-z0-9&-]{3,}/g) || []).filter((w) => !STOP.has(w));

/** What the viewer's ratings and finished videos say about channels and title words. */
export function affinityOf(user: UserData): Affinity {
  const ch: Record<string, number> = {};
  const term: Record<string, number> = {};
  for (const f of Object.values(user.fb)) {
    ch[f.ch] = (ch[f.ch] || 0) + f.s;
    for (const w of new Set(tokens(f.t || ""))) term[w] = (term[w] || 0) + f.s;
  }
  for (const w of Object.values(user.watched)) if (w.done && w.ch) ch[w.ch] = (ch[w.ch] || 0) + 0.4;
  return { ch, term };
}

/** A video moves out of its channel's home topic only when it matches another clearly better. */
function catOf(v: Video, src?: Source): CatKey {
  let best: CatKey = src ? src.c : CAT_KEYS[0];
  let top = src ? (v.rel[src.c] || 0) + 0.25 : -1;
  for (const k of CAT_KEYS) {
    if ((v.rel[k] || 0) > top) {
      best = k;
      top = v.rel[k];
    }
  }
  return best;
}

export function scoreVideo(v: Video, src: Source | undefined, env: ScoreEnv): Score {
  const cat = catOf(v, src);
  const lex = v.rel[cat] || 0;
  const broad = !src || !!src.broad;
  const days = Math.max(0, (env.now - v.p) / 864e5);

  const edu = v.cat === 27 ? 1 : v.cat === 28 || v.cat === 26 ? 0.7 : LIGHT_CATEGORIES.includes(v.cat) ? 0 : 0.4;
  let approval = 0.5;
  let ratio: number | null = null;
  if (v.l != null && v.v >= 50) {
    ratio = v.l / v.v;
    // Smoothed likes per view, so a handful of early likes cannot top the list.
    approval = clamp(((v.l + 12) / (v.v + 400) - 0.01) / 0.045);
  }
  if (v.c != null && v.v >= 50) approval = 0.85 * approval + 0.15 * clamp(v.c / (v.v + 400) / 0.004);
  const cs = env.csig[v.id];
  const commentScore = cs && cs.s != null ? cs.s : null;

  const parts: Record<PartKey, number> = {
    depth: depthOf(v.d),
    substance: clamp(
      (0.3 * Math.min(v.chap, 10)) / 10 +
        0.3 * v.ins +
        (0.15 * Math.min(v.ref, 4)) / 4 +
        0.15 * edu +
        0.05 * v.cap +
        (0.05 * Math.min(v.dl, 1500)) / 1500,
    ),
    relevance: broad ? lex : 0.55 + 0.45 * lex,
    views: viewsOf(v.v),
    approval,
    // Views against this channel's own median, so a small channel's best work still stands out.
    standout: src && src.med && days > 21 ? clamp(0.5 + Math.log2((v.v + 1) / (src.med + 1)) / 6) : 0.5,
    comments: commentScore != null ? commentScore : 0.5,
  };

  const W = allWeights(env.weights);
  let sum = 0;
  let tot = 0;
  for (const k of Object.keys(W) as PartKey[]) {
    sum += W[k] * parts[k];
    tot += W[k];
  }
  // Broad channels only pass videos that match the topic.
  const gate = broad ? clamp((lex - 0.08) / 0.22) : 1;
  let termSum = 0;
  for (const w of new Set(tokens(v.t))) termSum += env.aff.term[w] || 0;
  const personal = 0.6 * Math.tanh((env.aff.ch[v.ch] || 0) / 2.5) + 0.4 * Math.tanh(termSum / 4);
  const base = (tot ? sum / tot : 0) * 100 * (1 - 0.65 * v.hy) * gate * (v.d < 180 ? 0.15 : 1);
  return {
    total: clamp(base + 9 * personal, 0, 100),
    parts,
    hype: v.hy,
    gate,
    personal,
    cat,
    ratio,
    cs: commentScore,
  };
}

export type ReasonTone = "" | "good" | "warn" | "explore";

/** Short labels explaining a card's rank. */
export function reasons(c: Candidate): [ReasonTone, string][] {
  const { v, sc } = c;
  const out: [ReasonTone, string][] = [];
  if (c.explore) out.push(["explore", "New source for you"]);
  if (v.chap >= 3) out.push(["good", v.chap + " chapters"]);
  if (v.ins >= 0.55) out.push(["good", "Lecture or tutorial format"]);
  if (sc.ratio != null && sc.parts.approval >= 0.7) out.push(["good", (sc.ratio * 100).toFixed(1) + "% liked"]);
  if (v.ref >= 2) out.push(["", v.ref + " references"]);
  if (sc.cs != null && sc.cs >= 0.65) out.push(["good", "Learners in comments"]);
  if (sc.parts.standout >= 0.8) out.push(["", "Standout for this channel"]);
  if (sc.personal > 0.2) out.push(["", "Matches what you rated useful"]);
  if (v.hy >= 0.3) out.push(["warn", "Hype-style title"]);
  return out.slice(0, 4);
}

export interface FeedInput {
  videos: Record<string, Video>;
  sources: Source[];
  user: UserData;
  settings: Settings;
  cat: CatFilter;
  env: ScoreEnv;
}

export function sourcesByChannel(sources: Source[]) {
  const m: Record<string, Source> = {};
  for (const s of sources) if (s.id) m[s.id] = s;
  return m;
}

/**
 * Score every cached video, then pick greedily so that each extra video from
 * one channel is discounted, topics stay balanced in the combined view, and
 * every seventh slot favours a source the viewer has not watched yet.
 */
export function buildFeed({ videos, sources, user, settings, cat, env }: FeedInput): Candidate[] {
  const by = sourcesByChannel(sources);
  const cands: Candidate[] = [];
  for (const v of Object.values(videos)) {
    const src = by[v.ch];
    if (!src || src.off) continue;
    if (user.fb[v.id] && user.fb[v.id].s < 0) continue;
    if (v.d < settings.minMin * 60) continue;
    if (settings.hideWatched && user.watched[v.id]) continue;
    const sc = scoreVideo(v, src, env);
    if (sc.gate === 0 || (cat !== "all" && sc.cat !== cat)) continue;
    cands.push({ v, sc, src });
  }
  cands.sort((a, b) => b.sc.total - a.sc.total);

  const seen = new Set(Object.values(user.watched).map((w) => w.ch));
  const rest = cands.slice(0, 500);
  const out: Candidate[] = [];
  const chN: Record<string, number> = {};
  const catN: Record<string, number> = {};
  while (out.length < 120 && rest.length) {
    const slot = seen.size > 0 && out.length % 7 === 5;
    let bi = 0;
    let bs = -1;
    for (let i = 0; i < rest.length; i++) {
      const c = rest[i];
      let s = c.sc.total * Math.pow(0.8, chN[c.v.ch] || 0);
      if (cat === "all") s *= Math.pow(0.93, Math.max(0, (catN[c.sc.cat] || 0) - out.length / 3));
      if (slot && !seen.has(c.v.ch) && !chN[c.v.ch]) s *= 1.35;
      if (s > bs) {
        bs = s;
        bi = i;
      }
    }
    const c = rest.splice(bi, 1)[0];
    c.explore = slot && !seen.has(c.v.ch) && !chN[c.v.ch];
    out.push(c);
    chN[c.v.ch] = (chN[c.v.ch] || 0) + 1;
    catN[c.sc.cat] = (catN[c.sc.cat] || 0) + 1;
  }
  return out;
}
