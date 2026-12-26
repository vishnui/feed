"use client";

import { useEffect, useRef } from "react";
import { attachHost, play } from "@/lib/player";
import { S, useStore } from "@/lib/store";

/**
 * The 16:9 stage. Until the visitor presses play it shows a poster, so the
 * page makes no request to YouTube's player. After that, lib/player.ts owns
 * the contents of the host element and React leaves it alone.
 */
export default function Player() {
  useStore();
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    attachHost(host.current);
    return () => attachHost(null);
  }, []);

  const id = S.ui.current;
  return (
    <div className="player" id="player">
      <div className="player-host" ref={host} />
      {!S.ui.started &&
        (id ? (
          <button
            className="poster"
            data-act="play"
            data-id={id}
            style={{ backgroundImage: `url(https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg)` }}
            aria-label="Play this video"
            onClick={() => void play(id)}
          >
            <span>Play here</span>
          </button>
        ) : (
          <div className="poster empty">Choose a video from the list</div>
        ))}
    </div>
  );
}
