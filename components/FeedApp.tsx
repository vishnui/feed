"use client";

import { useEffect } from "react";
import { saveProgress } from "@/lib/player";
import { S, useStore } from "@/lib/store";
import { refresh } from "@/lib/youtube";
import FeedList from "./FeedList";
import Header from "./Header";
import NowPlaying from "./NowPlaying";
import Player from "./Player";
import Setup from "./Setup";
import SourcesPanel from "./SourcesPanel";

const SIX_HOURS = 6 * 3600e3;

/**
 * The whole app is client-side: sources, cached videos, ratings and the API
 * key live in local storage. The server renders only the empty frame.
 */
export default function FeedApp() {
  const version = useStore();
  const ready = version >= 0;

  useEffect(() => {
    if (S.key && Date.now() - S.meta.lastRefresh > SIX_HOURS) void refresh();
    window.addEventListener("beforeunload", saveProgress);
    return () => window.removeEventListener("beforeunload", saveProgress);
  }, []);

  if (!ready) {
    return (
      <header className="top">
        <div className="top-in">
          <h1 className="brand">Learning feed</h1>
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
      <main className="bench">
        <section className="stage" aria-label="Player">
          <Player />
          <NowPlaying />
        </section>
        <section aria-live="polite">
          {S.ui.view === "sources" ? (
            <SourcesPanel />
          ) : S.key ? (
            <FeedList />
          ) : (
            <Setup />
          )}
        </section>
      </main>
    </>
  );
}
