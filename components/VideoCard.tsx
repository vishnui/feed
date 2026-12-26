"use client";

import { ago, fmtDur } from "@/lib/format";
import { play } from "@/lib/player";
import { reasons } from "@/lib/scoring";
import { CATS } from "@/lib/seeds";
import { S } from "@/lib/store";
import type { Candidate } from "@/lib/types";

export default function VideoCard({ c }: { c: Candidate }) {
  const { v, sc } = c;
  const resumeAt = S.user.progress[v.id];
  const score = Math.round(sc.total);
  return (
    <button
      className={"card" + (S.ui.current === v.id ? " current" : "")}
      data-act="play"
      data-id={v.id}
      onClick={() => void play(v.id)}
    >
      <span className="thumb">
        {/* Plain img on purpose: 120 thumbnails a view would burn through Vercel's image optimisation allowance. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img loading="lazy" alt="" src={`https://i.ytimg.com/vi/${encodeURIComponent(v.id)}/mqdefault.jpg`} />
        <span className="dur">{fmtDur(v.d)}</span>
        {resumeAt ? <span className="prog" style={{ width: Math.round((100 * resumeAt) / v.d) + "%" }} /> : null}
      </span>
      <span>
        <span className="title">{v.t}</span>
        <span className="meta">
          <span>{c.src?.n || v.cn}</span>
          <span>{ago(v.p)}</span>
          <span>
            <i className={"dot " + sc.cat} /> {CATS[sc.cat].label}
          </span>
        </span>
        <span className="chips">
          {reasons(c).map(([tone, text]) => (
            <span key={text} className={"chip " + tone}>
              {text}
            </span>
          ))}
        </span>
      </span>
      <span className="score" title="Learning score out of 100">
        <b>{score}</b>
        <span className="bar">
          <i style={{ width: score + "%" }} />
        </span>
      </span>
    </button>
  );
}
