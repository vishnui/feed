"use client";

import { useEffect } from "react";
import { saveProgress } from "@/lib/player";
import { S, pendingSources, quotaLeft, useStore } from "@/lib/store";
import { refresh } from "@/lib/youtube";
import FeedList from "./FeedList";
import Header from "./Header";
import BrandMark from "./BrandMark";
import MiniBar from "./MiniBar";
import NowPlaying from "./NowPlaying";
import Player from "./Player";
import Setup from "./Setup";
import SourcesPanel from "./SourcesPanel";

const SIX_HOURS = 6 * 3600e3;

/**
 * The interface is client-side: sources, cached videos and ratings live in
 * local storage, and the server renders only the empty frame. YouTube calls
 * go through the /api/youtube route, which holds the API key.
 */
export default function FeedApp() {
  const version = useStore();
  const ready = version >= 0;

  useEffect(() => {
    // Refresh when the cache is stale or a source is waiting to be looked up, unless today's cap is spent.
    const due = Date.now() - S.meta.lastRefresh > SIX_HOURS || pendingSources().length > 0;
    if (due && quotaLeft() > 0) void refresh();
    window.addEventListener("beforeunload", saveProgress);
    return () => window.removeEventListener("beforeunload", saveProgress);
  }, []);

  if (!ready) {
    return (
      <header className="top">
        <div className="top-in">
          <h1 className="brand">
            <BrandMark />
            Learning feed
          </h1>
        </div>
      </header>
    );
  }

  const lost = S.sources.filter((s) => s.st === "missing" && !s.off);
  return (
    <>
      <Header />
      {lost.length > 0 && S.ui.view !== "sources" && (
        <div className="notice">
          <div>
            {lost.length} channel{lost.length > 1 ? "s" : ""} could not be found on YouTube:{" "}
            {lost.map((s) => s.n || s.h).join(", ")}. Remove or re-add them under Sources &amp; tuning.
          </div>
        </div>
      )}
      {S.ui.error && (
        <div className="notice error" role="alert">
          <div>{S.ui.error}</div>
        </div>
      )}
      <main className={`bench ${S.ui.started ? "playing" : "idle"} view-${S.ui.view}`}>
        <section className="stage" aria-label="Player">
          {/* On a phone this pair stays pinned to the top of the screen while the list scrolls. */}
          <div className="stick">
            <Player />
            <MiniBar />
          </div>
          <NowPlaying />
        </section>
        <section aria-live="polite">
          {S.ui.view === "sources" ? (
            <SourcesPanel />
          ) : S.ui.keyMissing ? (
            <Setup />
          ) : (
            <FeedList />
          )}
        </section>
      </main>
    </>
  );
}
