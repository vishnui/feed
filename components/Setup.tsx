"use client";

import { CATS, CAT_KEYS } from "@/lib/seeds";
import { S, useStore } from "@/lib/store";
import { refresh } from "@/lib/youtube";

/** Shown when the server has no YOUTUBE_API_KEY: how to set one, and which channels the feed starts from. */
export default function Setup() {
  useStore();
  return (
    <>
      <div className="panel setup">
        <h2>Set the YouTube API key</h2>
        <p>
          The server has no <code>YOUTUBE_API_KEY</code> environment variable, so it cannot read video data yet. The
          key is free and never reaches the browser.
        </p>
        <ol>
          <li>
            Open{" "}
            <a href="https://console.cloud.google.com/projectcreate" target="_blank" rel="noopener noreferrer">
              console.cloud.google.com
            </a>{" "}
            and create a project.
          </li>
          <li>
            Under <b>APIs &amp; Services, Library</b>, find <b>YouTube Data API v3</b> and choose Enable.
          </li>
          <li>
            Under <b>APIs &amp; Services, Credentials</b>, choose <b>Create credentials, API key</b>. Restrict the key
            to YouTube Data API v3 and leave the application restriction as None, because requests come from the
            server.
          </li>
          <li>
            On Vercel, open the project&apos;s <b>Settings, Environment Variables</b>, add{" "}
            <code>YOUTUBE_API_KEY</code> with the key as its value, and redeploy. For local development, put{" "}
            <code>YOUTUBE_API_KEY=…</code> in <code>.env.local</code> and restart the dev server.
          </li>
        </ol>
        <div className="row">
          <button className="btn primary" disabled={S.ui.busy} onClick={() => void refresh()}>
            {S.ui.busy ? "Checking…" : "Check again"}
          </button>
          <span className="small">
            The first load reads {S.sources.length} channels and uses about {S.sources.length * 3} of the 10,000 free
            units a day.
          </span>
        </div>
      </div>
      <div className="panel">
        <h2>Starting sources</h2>
        <p className="small">
          {S.sources.length} channels chosen for how much they teach per minute. You can add or remove any of them later.
        </p>
        {CAT_KEYS.map((k) => (
          <div key={k}>
            <h3>
              <i className={"dot " + k} />
              {CATS[k].label}
            </h3>
            <p className="small">
              {S.sources
                .filter((s) => s.c === k)
                .map((s) => s.n || s.h)
                .join(" · ")}
            </p>
          </div>
        ))}
      </div>
    </>
  );
}
