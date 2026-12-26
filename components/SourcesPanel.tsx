"use client";

import type { ChangeEvent, FormEvent } from "react";
import { play } from "@/lib/player";
import { CATS, CAT_KEYS } from "@/lib/seeds";
import {
  S,
  addSource,
  averageScores,
  clearCache,
  exportData,
  importData,
  removeSource,
  resetWeights,
  setOption,
  setWeight,
  toggleSource,
  useStore,
} from "@/lib/store";
import type { CatKey, Source, WeightKey } from "@/lib/types";
import { addDiscovered, discover, refresh } from "@/lib/youtube";
import { submitKey } from "./Setup";

const SLIDERS: [WeightKey, string, string][] = [
  ["depth", "Depth", "Favours 8 to 50 minute videos over clips"],
  ["substance", "Substance", "Chapters, references, lecture and tutorial formats"],
  ["relevance", "On topic", "Match to your three topics"],
  ["trust", "Trusted sources", "Your curated weight for each channel"],
  ["approval", "Viewer approval", "Likes and discussion per view, not view counts"],
  ["freshness", "Freshness", "Recency, with slow decay for fundamentals"],
];
const STATE_LABELS = { ok: "Loaded", new: "Not loaded", missing: "Not found", off: "Paused" };

function CatSelect({ id, label }: { id: string; label: string }) {
  return (
    <select className="field" id={id} name="cat" aria-label={label}>
      {CAT_KEYS.map((k) => (
        <option key={k} value={k}>
          {CATS[k].label}
        </option>
      ))}
    </select>
  );
}

function onAdd(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  const form = e.currentTarget;
  const fd = new FormData(form);
  if (addSource(String(fd.get("q") || ""), fd.get("cat") as CatKey)) {
    form.reset();
    void refresh();
  }
}

function onSearch(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  const fd = new FormData(e.currentTarget);
  const q = String(fd.get("q") || "").trim();
  if (q) void discover(fd.get("cat") as CatKey, q);
}

function onExport() {
  const url = URL.createObjectURL(new Blob([exportData()], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "learning-feed-data.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function onImport(e: ChangeEvent<HTMLInputElement>) {
  const file = e.target.files?.[0];
  e.target.value = "";
  if (file) void file.text().then(importData);
}

/** Ranking weights, source discovery, the source list, and the API key. */
export default function SourcesPanel() {
  useStore();
  const avg = averageScores();
  const found = S.ui.discover;
  const noKey = !S.key;

  return (
    <>
      <div className="status" id="status">
        {S.ui.status}
      </div>

      <div className="panel">
        <h2>Ranking weights</h2>
        <p className="small">
          The learning score is a weighted mix of these signals. Raw view counts and watch time are never used.
        </p>
        <div className="sliders">
          {SLIDERS.map(([k, label, tip]) => (
            <SliderRow key={k} k={k} label={label} tip={tip} />
          ))}
        </div>
        <div className="row gap-top">
          <button className="btn small" onClick={resetWeights}>
            Reset weights
          </button>
          <label className="row small">
            <input type="checkbox" id="opt-hide" checked={S.settings.hideWatched} onChange={(e) => setOption("hideWatched", e.target.checked)} />
            Hide watched
          </label>
          <label className="row small">
            <input type="checkbox" id="opt-comments" checked={S.settings.comments} onChange={(e) => setOption("comments", e.target.checked)} />
            Read top comments for learning signals
          </label>
          <label className="row small" htmlFor="opt-min">
            Shortest video
            <select className="field" id="opt-min" value={S.settings.minMin} onChange={(e) => setOption("minMin", Number(e.target.value))}>
              {[1, 4, 8, 15].map((m) => (
                <option key={m} value={m}>
                  {m} min
                </option>
              ))}
            </select>
          </label>
          <label className="row small" htmlFor="opt-depth">
            Uploads per channel
            <select className="field" id="opt-depth" value={S.settings.depth} onChange={(e) => setOption("depth", Number(e.target.value))}>
              {[50, 100, 200].map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="panel">
        <h2>Find new sources</h2>
        <p className="small">
          Searches YouTube, scores what comes back with the same learning score, and ranks the channels behind the best
          results. Each search costs 100 API units.
        </p>
        <div className="row">
          {CAT_KEYS.map((k) => (
            <button key={k} className="btn small" data-act="discover" data-id={k} disabled={noKey || S.ui.busy} onClick={() => void discover(k)}>
              <i className={"dot " + k} /> {CATS[k].label} (300 units)
            </button>
          ))}
        </div>
        <form className="row gap-top" onSubmit={onSearch}>
          <input className="field grow" id="disc-q" name="q" placeholder="Or search one subject, such as: bolted joint design" aria-label="Subject to search" />
          <CatSelect id="disc-cat" label="Topic for this search" />
          <button className="btn small" disabled={noKey || S.ui.busy}>
            Search (100 units)
          </button>
        </form>
        {found && (
          <>
            <h3>
              <i className={"dot " + found.cat} />
              Channels behind the best results
            </h3>
            {found.chans.length ? (
              <div className="tablewrap">
                <table className="src">
                  <thead>
                    <tr>
                      <th>Channel</th>
                      <th>Best result</th>
                      <th className="r">Score</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {found.chans.map((c) => (
                      <tr key={c.id}>
                        <td>
                          {c.n}
                          <div className="small">
                            {c.items.length} result{c.items.length > 1 ? "s" : ""}
                          </div>
                        </td>
                        <td>
                          <button className="btn small" onClick={() => void play(c.items[0].v.id)}>
                            Play
                          </button>{" "}
                          {c.items[0].v.t}
                        </td>
                        <td className="r num">{Math.round(c.avg)}</td>
                        <td>
                          <button className="btn small" data-act="add-found" data-id={c.id} onClick={() => addDiscovered(c.id)}>
                            Add
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="small">No new channels came back for that search.</p>
            )}
          </>
        )}
      </div>

      <div className="panel">
        <h2>Sources</h2>
        <form className="row" onSubmit={onAdd}>
          <input className="field grow" id="add-q" name="q" placeholder="@handle, channel link or channel ID" aria-label="Channel to add" />
          <CatSelect id="add-cat" label="Topic for this channel" />
          <button className="btn small">Add channel</button>
        </form>
        {CAT_KEYS.map((k) => (
          <div key={k}>
            <h3>
              <i className={"dot " + k} />
              {CATS[k].label}
            </h3>
            <div className="tablewrap">
              <table className="src">
                <thead>
                  <tr>
                    <th>Channel</th>
                    <th>State</th>
                    <th className="r">Trust</th>
                    <th className="r">Videos</th>
                    <th className="r">Avg score</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {S.sources
                    .filter((s) => s.c === k)
                    .sort((a, b) => b.p - a.p)
                    .map((s) => (
                      <SourceRow key={s.id || s.h} s={s} avg={s.id ? avg[s.id] : undefined} />
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>

      <div className="panel">
        <h2>API key and data</h2>
        <form className="row" onSubmit={submitKey}>
          <input
            className="field grow"
            id="key-input"
            name="key"
            type="password"
            autoComplete="off"
            placeholder={S.key ? "Key saved. Paste a new one to replace it" : "AIza…"}
            aria-label="YouTube Data API key"
          />
          <button className="btn small">Save key</button>
        </form>
        <div className="row gap-top">
          <button className="btn small" onClick={onExport}>
            Download my data
          </button>
          <label className="btn small" htmlFor="import-file">
            Restore from file
          </label>
          <input type="file" id="import-file" accept="application/json" hidden onChange={onImport} />
          <button className="btn small" onClick={clearCache}>
            Clear cached videos
          </button>
        </div>
        <p className="small gap-top">
          Watch history, ratings and sources live in this browser for this address only. Download a copy before
          changing browser or domain.
        </p>
      </div>
    </>
  );
}

function SliderRow({ k, label, tip }: { k: WeightKey; label: string; tip: string }) {
  const value = S.settings.weights[k];
  return (
    <>
      <label htmlFor={"w-" + k} title={tip}>
        {label}
      </label>
      <input type="range" id={"w-" + k} min={0} max={30} step={1} value={value} onChange={(e) => setWeight(k, Number(e.target.value))} />
      <span className="num">{value}</span>
    </>
  );
}

function SourceRow({ s, avg }: { s: Source; avg: number | undefined }) {
  const key = s.id || s.h || "";
  const state = s.off ? "off" : s.st || "new";
  return (
    <tr>
      <td>
        {s.h ? (
          <a href={"https://www.youtube.com/@" + encodeURIComponent(s.h)} target="_blank" rel="noopener noreferrer">
            {s.n || s.h}
          </a>
        ) : (
          s.n || s.id
        )}
        {s.note && <div className="small">{s.note}</div>}
      </td>
      <td>
        <span className={"state " + state}>{STATE_LABELS[state]}</span>
      </td>
      <td className="r num">{s.p.toFixed(2)}</td>
      <td className="r num">{s.nv || 0}</td>
      <td className="r num">{avg != null ? Math.round(avg) : ""}</td>
      <td className="r">
        <button className="btn small" onClick={() => toggleSource(key)}>
          {s.off ? "Resume" : "Pause"}
        </button>{" "}
        <button className="btn small" onClick={() => removeSource(key)}>
          Remove
        </button>
      </td>
    </tr>
  );
}
