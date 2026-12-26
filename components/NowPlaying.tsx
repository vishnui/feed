"use client";

import { useState } from "react";
import { ago, fmtDur, fmtNum } from "@/lib/format";
import { allWeights, scoreVideo } from "@/lib/scoring";
import { CATS } from "@/lib/seeds";
import { S, findVideo, scoreEnv, setFeedback, sourceFor, toggleSaved, toggleWatched, useStore } from "@/lib/store";
import type { PartKey } from "@/lib/types";
import Icon from "./Icon";

const PART_LABELS: Record<PartKey, string> = {
  depth: "Depth",
  substance: "Substance",
  relevance: "On topic",
  views: "Views",
  approval: "Viewer approval",
  standout: "Standout",
  comments: "Comment evidence",
};

/** Details, rating buttons and the score breakdown for the selected video. */
export default function NowPlaying() {
  useStore();
  // The breakdown starts open where there is room beside the player, and closed on a phone.
  const [whyOpen, setWhyOpen] = useState(() => window.matchMedia("(min-width: 981px)").matches);
  const id = S.ui.current;
  const v = id ? findVideo(id) : null;
  if (!id || !v) return null;

  const src = sourceFor(v);
  const sc = scoreVideo(v, src, scoreEnv());
  const fb = S.user.fb[id];
  const weights = allWeights(S.settings.weights);
  const watchUrl = "https://www.youtube.com/watch?v=" + encodeURIComponent(id);

  const note = (k: PartKey): string => {
    if (k === "depth") return fmtDur(v.d);
    if (k === "substance") return (v.chap ? `${v.chap} chapters` : "no chapters") + (v.ref ? `, ${v.ref} refs` : "");
    if (k === "approval") return sc.ratio != null ? (sc.ratio * 100).toFixed(1) + "% liked" : "likes hidden";
    if (k === "comments") return sc.cs != null ? "read" : "not read yet";
    if (k === "views") return fmtNum(v.v);
    return "";
  };

  return (
    <div className="now">
      <h2>{v.t}</h2>
      <div className="meta">
        <span>{src?.n || v.cn}</span>
        <span className="num">{fmtDur(v.d)}</span>
        <span>{ago(v.p)}</span>
        <span className="num">{fmtNum(v.v)} views</span>
        <span>
          <i className={"dot " + sc.cat} /> {CATS[sc.cat].label}
        </span>
      </div>

      {S.ui.playerError && (
        <div className="ask problem" role="alert">
          <span>{S.ui.playerError}</span>
          <a href={watchUrl} target="_blank" rel="noopener noreferrer">
            Open on YouTube
          </a>
        </div>
      )}
      {S.ui.ask && (
        <div className="ask">
          <strong>Did this teach you something?</strong>
          <button className="btn small" onClick={() => setFeedback(id, 1)}>
            Yes, more like this
          </button>
          <button className="btn small" onClick={() => setFeedback(id, -1)}>
            No, less like this
          </button>
        </div>
      )}

      <div className="actions">
        <button className="btn small" data-act="fb-up" aria-pressed={!!fb && fb.s > 0} onClick={() => setFeedback(id, 1)}>
          <Icon name="up" />
          Taught me something
        </button>
        <button className="btn small" data-act="fb-down" aria-pressed={!!fb && fb.s < 0} onClick={() => setFeedback(id, -1)}>
          <Icon name="down" />
          Not useful
        </button>
        <button className="btn small" data-act="save" aria-pressed={!!S.user.saved[id]} onClick={() => toggleSaved(id)}>
          <Icon name="saved" />
          {S.user.saved[id] ? "Saved" : "Save for later"}
        </button>
        <button className="btn small" data-act="watched" aria-pressed={!!S.user.watched[id]} onClick={() => toggleWatched(id)}>
          <Icon name="check" />
          {S.user.watched[id] ? "Watched" : "Mark watched"}
        </button>
        <a className="btn small" href={watchUrl} target="_blank" rel="noopener noreferrer">
          <Icon name="external" />
          Open on YouTube
        </a>
      </div>

      <details className="why-box" open={whyOpen} onToggle={(e) => setWhyOpen(e.currentTarget.open)}>
        <summary className="why-head">
          <strong>Why it ranks here</strong>
          <span className="big-score" title="Learning score out of 100">
            {Math.round(sc.total)}
          </span>
        </summary>
        <div className="why">
          {(Object.keys(weights) as PartKey[])
            .filter((k) => weights[k] > 0)
            .map((k) => (
              <Row key={k} label={PART_LABELS[k]} value={sc.parts[k]} note={note(k)} />
            ))}
          {v.hy > 0 && <Row label="Hype penalty" value={v.hy} note={`-${Math.round(v.hy * 65)}%`} negative />}
          {Math.abs(sc.personal) > 0.05 && (
            <Row
              label="Your ratings"
              value={Math.abs(sc.personal)}
              note={(sc.personal > 0 ? "+" : "") + Math.round(sc.personal * 9)}
              negative={sc.personal < 0}
            />
          )}
        </div>
      </details>
    </div>
  );
}

function Row({ label, value, note, negative }: { label: string; value: number; note: string; negative?: boolean }) {
  return (
    <>
      <span>{label}</span>
      <span className={"bar" + (negative ? " neg" : "")}>
        <i style={{ width: Math.round(value * 100) + "%" }} />
      </span>
      <span className="small num">{note}</span>
    </>
  );
}
