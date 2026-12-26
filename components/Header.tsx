"use client";

import { useEffect, useRef } from "react";
import { QUOTA_CAP, S, quotaLeft, quotaUsedToday, setView, useStore } from "@/lib/store";
import type { View } from "@/lib/types";
import { refresh } from "@/lib/youtube";
import BrandMark from "./BrandMark";
import Icon, { type IconName } from "./Icon";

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

  const saved = Object.keys(S.user.saved).length;
  const views: [View, string, IconName][] = [
    ["feed", "Feed", "feed"],
    ["saved", "Saved", "saved"],
    ["history", "History", "history"],
    ["sources", "Sources", "tune"],
  ];

  return (
    <header className="top" ref={ref}>
      <div className="top-in">
        <h1 className="brand">
          <BrandMark />
          Learning feed
        </h1>
        <span className="spacer" />
        {/* On a phone this becomes the bar along the bottom of the screen. */}
        <nav className="tabs views" aria-label="View">
          {views.map(([k, label, icon]) => (
            <button key={k} className="tab" data-act="view" data-id={k} aria-pressed={S.ui.view === k} onClick={() => setView(k)}>
              <Icon name={icon} size={22} />
              <span>
                {label}
                {k === "sources" && <span className="wide-only"> &amp; tuning</span>}
              </span>
              {k === "saved" && saved > 0 && <b className="count num">{saved}</b>}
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
          <Icon name="refresh" />
          <span className="lbl">{S.ui.busy ? "Working…" : "Refresh"}</span>
        </button>
      </div>
    </header>
  );
}
