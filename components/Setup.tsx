"use client";

import type { FormEvent } from "react";
import { CATS, CAT_KEYS } from "@/lib/seeds";
import { S, setKey, useStore } from "@/lib/store";
import { refresh } from "@/lib/youtube";

/** Save the key from a form with an input named "key", then load the feed. */
export function submitKey(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  const form = e.currentTarget;
  const key = String(new FormData(form).get("key") || "").trim();
  if (!key) return;
  form.reset();
  setKey(key);
  void refresh();
}

/** First-run panel: how to get an API key, and which channels the feed starts from. */
export default function Setup() {
  useStore();
  return (
    <>
      <div className="panel setup">
        <h2>Connect the YouTube Data API</h2>
        <p>The feed reads public video data with your own free API key. The key stays in this browser.</p>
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
            Under <b>APIs &amp; Services, Credentials</b>, choose <b>Create credentials, API key</b>.
          </li>
          <li>
            Edit the key: restrict it to YouTube Data API v3, and to the website <code>{window.location.origin + "/*"}</code>.
          </li>
          <li>Paste it below.</li>
        </ol>
        <form className="row" onSubmit={submitKey}>
          <input
            className="field grow"
            id="key-input"
            name="key"
            type="password"
            autoComplete="off"
            placeholder="AIza…"
            aria-label="YouTube Data API key"
          />
          <button className="btn primary">Save key and load feed</button>
        </form>
        <p className="small gap-top">
          The first load reads {S.sources.length} channels and uses about {S.sources.length * 3} of the 10,000 free units a day.
        </p>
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
