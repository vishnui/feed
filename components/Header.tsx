"use client";

import { useEffect, useRef } from "react";
import { CATS, CAT_KEYS } from "@/lib/seeds";
import { QUOTA_CAP, S, quotaLeft, quotaUsedToday, setCat, setView, useStore } from "@/lib/store";
import type { CatFilter, View } from "@/lib/types";
import { refresh } from "@/lib/youtube";

export default function Header() {
  useStore();
  const paused = quotaLeft() <= 0;
  const ref = useRef<HTMLElement>(null);

  // The player column sticks just below the header, whose height changes when it wraps.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      document.documentElement.style.setProperty("--top-h", el.offsetHeight + "px");
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const cats: [CatFilter, string][] = [["all", "All topics"], ...CAT_KEYS.map((k): [CatFilter, string] => [k, CATS[k].label])];
  const saved = Object.keys(S.user.saved).length;
  const views: [View, string][] = [
    ["feed", "Feed"],
    ["saved", saved ? `Saved ${saved}` : "Saved"],
    ["history", "History"],
    ["sources", "Sources & tuning"],
  ];

  return (
    <header className="top" ref={ref}>
      <div className="top-in">
        <h1 className="brand">Learning feed</h1>
        <nav className="tabs" aria-label="Topic">
          {cats.map(([k, label]) => (
            <button key={k} className="tab" data-act="cat" data-id={k} aria-pressed={S.ui.cat === k} onClick={() => setCat(k)}>
              {k !== "all" && <i className={"dot " + k} />}
              {label}
            </button>
          ))}
        </nav>
        <span className="spacer" />
        <nav className="tabs" aria-label="View">
          {views.map(([k, label]) => (
            <button key={k} className="tab" data-act="view" data-id={k} aria-pressed={S.ui.view === k} onClick={() => setView(k)}>
              {label}
            </button>
          ))}
        </nav>
        <span
          className={"quota num" + (paused ? " paused" : "")}
          id="quota"
          title={`YouTube Data API units this browser has used today. The free allowance is 10,000 a day and resets at midnight Pacific. The app stops sending requests at ${QUOTA_CAP.toLocaleString("en-US")}.`}
        >
          API {quotaUsedToday().toLocaleString("en-US")} / 10,000{paused ? " · paused" : ""}
        </span>
        <button className="btn primary" id="refresh" disabled={S.ui.busy} onClick={() => void refresh()}>
          {S.ui.busy ? "Working…" : "Refresh"}
        </button>
      </div>
    </header>
  );
}
