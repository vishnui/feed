import type { NextRequest } from "next/server";

/**
 * Forwards read-only YouTube Data API v3 requests and adds the API key from
 * the YOUTUBE_API_KEY environment variable, so the key never reaches the
 * browser. Only the resources the feed uses are allowed.
 */
const UPSTREAM = "https://www.googleapis.com/youtube/v3/";
const ALLOWED = new Set(["channels", "playlistItems", "videos", "commentThreads", "search"]);

/** An error in the same shape YouTube uses, so the client handles both alike. */
function apiError(status: number, reason: string, message: string) {
  return Response.json(
    { error: { code: status, message, errors: [{ reason }] } },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export async function GET(request: NextRequest, ctx: RouteContext<"/api/youtube/[resource]">) {
  const { resource } = await ctx.params;
  if (!ALLOWED.has(resource)) return apiError(404, "notFound", "Unknown resource.");

  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return apiError(503, "keyMissing", "The YOUTUBE_API_KEY environment variable is not set.");

  const url = new URL(UPSTREAM + resource);
  request.nextUrl.searchParams.forEach((value, name) => {
    if (name !== "key") url.searchParams.set(name, value);
  });
  url.searchParams.set("key", key);

  let upstream: Response;
  try {
    upstream = await fetch(url, { cache: "no-store" });
  } catch {
    return apiError(502, "upstream", "Could not reach the YouTube API.");
  }
  // Pass YouTube's status and body through, including its error details.
  return new Response(upstream.body, {
    status: upstream.status,
    headers: {
      "Content-Type": upstream.headers.get("Content-Type") ?? "application/json",
      "Cache-Control": "no-store",
    },
  });
}
