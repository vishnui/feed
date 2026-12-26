/** 754 -> "12:34", 3754 -> "1:02:34" */
export function fmtDur(s: number) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const x = Math.floor(s % 60);
  return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(x).padStart(2, "0");
}

/** 1234567 -> "1.2M", 45210 -> "45K" */
export function fmtNum(n: number) {
  if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1e3) return Math.round(n / 1e3) + "K";
  return String(n);
}

/** How long ago a timestamp was, in the coarsest unit that reads naturally. */
export function ago(ms: number) {
  const d = (Date.now() - ms) / 864e5;
  if (d < 1) return "today";
  if (d < 2) return "yesterday";
  if (d < 30) return Math.floor(d) + " days ago";
  if (d < 365) return Math.floor(d / 30.4) + " mo ago";
  const y = d / 365;
  return (y < 10 ? y.toFixed(1).replace(/\.0$/, "") : Math.round(y)) + " yr ago";
}
