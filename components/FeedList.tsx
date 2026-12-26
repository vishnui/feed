"use client";

import { ago } from "@/lib/format";
import { CATS } from "@/lib/seeds";
import { S, listFor, useStore } from "@/lib/store";
import VideoCard from "./VideoCard";

/** The right-hand column for the Feed, Saved and History views. */
export default function FeedList() {
  useStore();
  const view = S.ui.view;
  const items = view === "saved" || view === "history" ? listFor(view) : S.ui.feed;

  let title: string;
  let aside: string;
  let empty: string;
  if (view === "saved") {
    title = "Saved for later";
    aside = `${items.length} videos`;
    empty = 'Use "Save for later" under the player to build a queue.';
  } else if (view === "history") {
    title = "Watched";
    aside = `${items.length} videos`;
    empty = "Videos you finish or mark as watched appear here.";
  } else {
    title = S.ui.cat === "all" ? "Ranked for learning" : CATS[S.ui.cat].label;
    aside = `${items.length} videos · ${S.meta.lastRefresh ? "Updated " + ago(S.meta.lastRefresh) : "Not loaded yet"}`;
    empty = Object.keys(S.videos).length
      ? 'Nothing left in this topic. Turn off "Hide watched" under Sources & tuning, or refresh.'
      : S.ui.busy
        ? "Loading your first feed…"
        : "No videos cached yet. Choose Refresh.";
  }

  return (
    <>
      <div className="list-head">
        <h2>{title}</h2>
        <span className="small">{aside}</span>
      </div>
      <div className="status" id="status">
        {S.ui.status}
      </div>
      {items.length ? (
        <div className="feed">
          {items.map((c) => (
            <VideoCard key={c.v.id} c={c} />
          ))}
        </div>
      ) : (
        <div className="empty">{empty}</div>
      )}
    </>
  );
}
