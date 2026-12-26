import { S, markWatched, notify, saveUser } from "./store";

/* ------------------------------------------------------------------
   Embedded YouTube player. The IFrame Player API reports progress, so
   finished videos are marked watched and unfinished ones resume. If the
   API script cannot load, a plain embed plays the video without tracking.
   ------------------------------------------------------------------ */
interface YTPlayer {
  loadVideoById(o: { videoId: string; startSeconds?: number }): void;
  getCurrentTime(): number;
  getDuration(): number;
}
interface YTNamespace {
  Player: new (
    el: HTMLElement,
    opts: {
      width: string;
      height: string;
      videoId: string;
      host: string;
      playerVars: Record<string, string | number>;
      events: { onStateChange: (e: { data: number }) => void; onError: (e: { data: number }) => void };
    },
  ) => YTPlayer;
}
declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let host: HTMLElement | null = null;
let ytPlayer: YTPlayer | null = null;
let api: Promise<boolean> | null = null;
let ticker: ReturnType<typeof setInterval> | undefined;

/** The Player component hands over the element the player is built in. */
export function attachHost(el: HTMLElement | null) {
  if (el === host) return;
  host = el;
  ytPlayer = null;
  clearInterval(ticker);
}

function ensureApi(): Promise<boolean> {
  if (api) return api;
  api = new Promise((resolve) => {
    const timeout = setTimeout(() => resolve(false), 6000);
    window.onYouTubeIframeAPIReady = () => {
      clearTimeout(timeout);
      resolve(true);
    };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    s.onerror = () => {
      clearTimeout(timeout);
      resolve(false);
    };
    document.head.appendChild(s);
  });
  return api;
}

/** Remember where the current video is, and count it as watched once 90% through. */
export function saveProgress() {
  const id = S.ui.current;
  if (!id || !ytPlayer) return;
  let t = 0;
  let d = 0;
  try {
    t = ytPlayer.getCurrentTime() || 0;
    d = ytPlayer.getDuration() || 0;
  } catch {
    return;
  }
  if (t < 5) return;
  if (d && t / d >= 0.9) {
    delete S.user.progress[id];
    markWatched(id, true, true);
  } else {
    S.user.progress[id] = Math.floor(t);
    saveUser();
  }
}

function onStateChange(e: { data: number }) {
  clearInterval(ticker);
  if (e.data === 1) ticker = setInterval(saveProgress, 5000); // playing
  if (e.data === 2) saveProgress(); // paused
  if (e.data === 0) {
    // ended
    const id = S.ui.current;
    if (!id) return;
    delete S.user.progress[id];
    markWatched(id, true, true);
    S.ui.ask = !S.user.fb[id];
    notify();
  }
}

function onError(e: { data: number }) {
  const code = e.data;
  S.ui.playerError =
    code === 101 || code === 150
      ? "The channel has switched off embedding for this video."
      : code === 153
        ? "YouTube refused this embed because the page did not identify itself. Open the site over http or https, not as a file."
        : code === 100
          ? "This video was removed or made private."
          : `The player could not load this video (error ${code}).`;
  notify(false);
}

/** Play a video in the embedded player, resuming where it was left. */
export async function play(id: string) {
  saveProgress();
  S.ui.current = id;
  S.ui.started = true;
  S.ui.ask = false;
  S.ui.playerError = null;
  notify(false);
  const start = Math.floor(S.user.progress[id] || 0);
  const ok = await ensureApi();
  if (S.ui.current !== id || !host) return;
  if (ok && window.YT?.Player) {
    if (ytPlayer) {
      ytPlayer.loadVideoById({ videoId: id, startSeconds: start });
      return;
    }
    const el = document.createElement("div");
    host.replaceChildren(el);
    ytPlayer = new window.YT.Player(el, {
      width: "100%",
      height: "100%",
      videoId: id,
      host: "https://www.youtube.com",
      playerVars: { autoplay: 1, rel: 0, playsinline: 1, start, origin: location.origin },
      events: { onStateChange, onError },
    });
  } else {
    const f = document.createElement("iframe");
    f.src = `https://www.youtube.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0&playsinline=1${start ? "&start=" + start : ""}`;
    f.title = "Video player";
    f.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    f.allowFullscreen = true;
    f.referrerPolicy = "strict-origin-when-cross-origin";
    host.replaceChildren(f);
  }
}
