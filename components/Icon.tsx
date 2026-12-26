import type { ReactNode } from "react";

export type IconName = "feed" | "saved" | "history" | "tune" | "refresh" | "up" | "down" | "check" | "external" | "play";

const PATHS: Record<IconName, ReactNode> = {
  feed: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="M10.2 9.3v5.4l4.6-2.7z" fill="currentColor" stroke="none" />
    </>
  ),
  saved: <path d="M6.5 4h11v16.5l-5.5-4-5.5 4z" />,
  history: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  tune: (
    <>
      <path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
      <circle cx="16" cy="7" r="2.5" />
      <circle cx="8" cy="17" r="2.5" />
    </>
  ),
  refresh: (
    <>
      <path d="M20 12a8 8 0 1 1-2.4-5.7" />
      <path d="M20 4.5V9h-4.5" />
    </>
  ),
  up: (
    <>
      <path d="M7.5 10.5v9.5h-3.5v-9.5z" />
      <path d="M7.5 10.5 11.2 4c1.5 0 2.6 1.1 2.6 2.6V10h4a2 2 0 0 1 2 2.4l-1.2 6a2 2 0 0 1-2 1.6H7.5" />
    </>
  ),
  down: (
    <g transform="rotate(180 12 12)">
      <path d="M7.5 10.5v9.5h-3.5v-9.5z" />
      <path d="M7.5 10.5 11.2 4c1.5 0 2.6 1.1 2.6 2.6V10h4a2 2 0 0 1 2 2.4l-1.2 6a2 2 0 0 1-2 1.6H7.5" />
    </g>
  ),
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  external: (
    <>
      <path d="M14 5h5v5M19 5l-8 8" />
      <path d="M11 7H6.5A1.5 1.5 0 0 0 5 8.5v9A1.5 1.5 0 0 0 6.5 19h9a1.5 1.5 0 0 0 1.5-1.5V13" />
    </>
  ),
  play: <path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none" />,
};

/** A small line icon that takes the colour of the text around it. */
export default function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name]}
    </svg>
  );
}
