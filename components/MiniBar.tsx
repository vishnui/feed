"use client";

import { S, findVideo, setFeedback, toggleSaved, useStore } from "@/lib/store";
import Icon from "./Icon";

/**
 * A one-line strip under the pinned player on a phone: what is playing and
 * the rating buttons, which would otherwise be scrolled off the top.
 */
export default function MiniBar() {
  useStore();
  const id = S.ui.current;
  const v = id ? findVideo(id) : null;
  if (!id || !v) return null;
  const fb = S.user.fb[id];
  return (
    <div className="mini">
      <span className="mini-title">{v.t}</span>
      <button className="iconbtn" aria-label="Taught me something" aria-pressed={!!fb && fb.s > 0} onClick={() => setFeedback(id, 1)}>
        <Icon name="up" size={20} />
      </button>
      <button className="iconbtn" aria-label="Not useful" aria-pressed={!!fb && fb.s < 0} onClick={() => setFeedback(id, -1)}>
        <Icon name="down" size={20} />
      </button>
      <button className="iconbtn" aria-label={S.user.saved[id] ? "Saved" : "Save for later"} aria-pressed={!!S.user.saved[id]} onClick={() => toggleSaved(id)}>
        <Icon name="saved" size={20} />
      </button>
    </div>
  );
}
