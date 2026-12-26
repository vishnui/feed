export type CatKey = "startups" | "mech" | "gtm";
export type CatFilter = CatKey | "all";
export type View = "feed" | "saved" | "history" | "sources";
export type SourceState = "new" | "ok" | "missing";

/** A channel the feed reads from. Short keys keep the stored copy small. */
export interface Source {
  /** YouTube handle, without the @ */
  h?: string;
  /** Channel ID (UC…), known once the channel has been looked up */
  id?: string;
  /** Display name */
  n?: string;
  /** Home topic */
  c: CatKey;
  /** Prior trust, 0 to 1 */
  p: number;
  /** Covers many subjects, so each video must match the topic on its own */
  broad?: boolean;
  note?: string;
  seed?: 1;
  st?: SourceState;
  /** Uploads playlist ID */
  up?: string;
  subs?: number;
  /** Median views of this channel's cached videos */
  med?: number;
  /** Number of cached videos */
  nv?: number;
  off?: boolean;
}

/** A cached video with the features the ranker needs, computed once at ingest. */
export interface Video {
  id: string;
  ch: string;
  cn: string;
  /** Title */
  t: string;
  /** Published, ms since epoch */
  p: number;
  /** Duration in seconds */
  d: number;
  /** Views */
  v: number;
  /** Likes, or null when hidden */
  l: number | null;
  /** Comments, or null when disabled */
  c: number | null;
  /** YouTube category ID */
  cat: number;
  /** 1 when the uploader supplied captions */
  cap: number;
  /** Chapter count from the description */
  chap: number;
  /** Reference links in the description, excluding social and shop links */
  ref: number;
  /** Description length */
  dl: number;
  /** Instructional wording, 0 to 1 */
  ins: number;
  /** Hype wording, 0 to 1 */
  hy: number;
  /** Lexical match to each topic, 0 to 1 */
  rel: Record<CatKey, number>;
  /** Fetched, ms since epoch */
  f: number;
}

export type WeightKey =
  | "depth"
  | "substance"
  | "relevance"
  | "trust"
  | "approval"
  | "freshness";
export type PartKey = WeightKey | "standout" | "comments";

export interface Score {
  total: number;
  parts: Record<PartKey, number>;
  hype: number;
  gate: number;
  personal: number;
  cat: CatKey;
  /** Likes per view, or null when likes are hidden */
  ratio: number | null;
  /** Comment evidence, or null when comments have not been read */
  cs: number | null;
}

export interface Candidate {
  v: Video;
  sc: Score;
  src?: Source;
  explore?: boolean;
}

export interface Feedback {
  s: 1 | -1;
  ch: string;
  t: string;
  at: number;
}

export interface Watched {
  at: number;
  ch: string;
  t: string;
  done: 0 | 1;
}

export interface UserData {
  watched: Record<string, Watched>;
  /** Resume position in seconds */
  progress: Record<string, number>;
  fb: Record<string, Feedback>;
  saved: Record<string, number>;
}

export interface Settings {
  hideWatched: boolean;
  minMin: number;
  depth: number;
  comments: boolean;
  weights: Record<WeightKey, number>;
}

export interface CommentSignal {
  n: number;
  s: number | null;
}

export interface DiscoveredChannel {
  id: string;
  n: string;
  items: Candidate[];
  avg: number;
  rank: number;
}

export interface Discovery {
  cat: CatKey;
  chans: DiscoveredChannel[];
}

export interface Affinity {
  ch: Record<string, number>;
  term: Record<string, number>;
}

export interface ScoreEnv {
  weights: Record<WeightKey, number>;
  csig: Record<string, CommentSignal>;
  aff: Affinity;
  now: number;
}
