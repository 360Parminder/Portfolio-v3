import { NextRequest, NextResponse } from "next/server";

export interface XTweetPreview {
  ok: boolean;
  id: string;
  url: string;
  authorName: string | null;
  handle: string | null;
  avatar: string | null;
  text: string | null;
  createdAt: string | null;
  verified: boolean;
  likes: number | null;
}

function parseTweetUrl(rawUrl: string): { id: string; handle: string; cleanUrl: string } | null {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    if (!host.includes("x.com") && !host.includes("twitter.com")) return null;
    const match = parsed.pathname.match(/^\/([^/]+)\/status\/(\d+)/);
    if (!match) return null;
    const handle = match[1];
    const id = match[2];
    return {
      id,
      handle,
      cleanUrl: `https://x.com/${handle}/status/${id}`,
    };
  } catch {
    return null;
  }
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&mdash;/g, "—")
    .replace(/&ndash;/g, "–")
    .trim();
}

function getSyndicationToken(id: string): string {
  return ((Number(id) / 1e15) * Math.PI).toString(36).replace(/(0+|\.)/g, "");
}

async function fetchViaSyndication(id: string, handle: string, cleanUrl: string): Promise<XTweetPreview | null> {
  try {
    const token = getSyndicationToken(id);
    const endpoint = `https://cdn.syndication.twimg.com/tweet-result?id=${encodeURIComponent(id)}&token=${encodeURIComponent(token)}`;
    const res = await fetch(endpoint, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; PortfolioBot/1.0)",
        Accept: "application/json",
      },
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      text?: string;
      created_at?: string;
      favorite_count?: number;
      user?: {
        name?: string;
        screen_name?: string;
        profile_image_url_https?: string;
        is_blue_verified?: boolean;
        verified?: boolean;
      };
    };
    if (!data?.text) return null;
    return {
      ok: true,
      id,
      url: cleanUrl,
      authorName: data.user?.name ?? handle,
      handle: data.user?.screen_name ? `@${data.user.screen_name}` : `@${handle}`,
      avatar: data.user?.profile_image_url_https?.replace("_normal.", "_bigger.") ?? null,
      text: decodeHtmlEntities(data.text),
      createdAt: data.created_at ?? null,
      verified: Boolean(data.user?.is_blue_verified || data.user?.verified),
      likes: typeof data.favorite_count === "number" ? data.favorite_count : null,
    };
  } catch {
    return null;
  }
}

async function fetchViaOembed(id: string, handle: string, cleanUrl: string): Promise<XTweetPreview | null> {
  try {
    const endpoint = `https://publish.twitter.com/oembed?url=${encodeURIComponent(cleanUrl)}&omit_script=true`;
    const res = await fetch(endpoint, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; PortfolioBot/1.0)",
        Accept: "application/json",
      },
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      author_name?: string;
      html?: string;
    };
    if (!data?.html) return null;
    const pMatch = data.html.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
    const text = pMatch?.[1] ? decodeHtmlEntities(pMatch[1]) : null;
    if (!text) return null;
    return {
      ok: true,
      id,
      url: cleanUrl,
      authorName: data.author_name ?? handle,
      handle: `@${handle}`,
      avatar: null,
      text,
      createdAt: null,
      verified: false,
      likes: null,
    };
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const rawUrl = req.nextUrl.searchParams.get("url") ?? "";
  const parsed = parseTweetUrl(rawUrl);
  if (!parsed) {
    return NextResponse.json({ error: "Invalid X post URL" }, { status: 400 });
  }

  const fromSyndication = await fetchViaSyndication(parsed.id, parsed.handle, parsed.cleanUrl);
  if (fromSyndication) {
    return NextResponse.json(fromSyndication, {
      headers: { "Cache-Control": "s-maxage=3600, stale-while-revalidate=7200" },
    });
  }

  const fromOembed = await fetchViaOembed(parsed.id, parsed.handle, parsed.cleanUrl);
  if (fromOembed) {
    return NextResponse.json(fromOembed, {
      headers: { "Cache-Control": "s-maxage=3600, stale-while-revalidate=7200" },
    });
  }

  return NextResponse.json(
    {
      ok: false,
      id: parsed.id,
      url: parsed.cleanUrl,
      authorName: null,
      handle: `@${parsed.handle}`,
      avatar: null,
      text: null,
      createdAt: null,
      verified: false,
      likes: null,
    } satisfies XTweetPreview,
    {
      headers: { "Cache-Control": "s-maxage=300, stale-while-revalidate=600" },
    }
  );
}
