import { NextRequest, NextResponse } from "next/server";

export interface SocialPreviewData {
  ok: boolean;
  platform: "github" | "x" | "linkedin" | "unknown";
  url: string;
  name: string | null;
  handle: string | null;
  bio: string | null;
  avatar: string | null;
  stats: string | null;
}

function extractMeta(html: string, keys: string[]): string | null {
  for (const key of keys) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const patterns = [
      new RegExp(`<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["']`, "i"),
      new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["']`, "i"),
    ];
    for (const re of patterns) {
      const match = html.match(re);
      if (match?.[1]) {
        return match[1]
          .replace(/&amp;/g, "&")
          .replace(/&quot;/g, '"')
          .replace(/&#39;/g, "'")
          .replace(/&lt;/g, "<")
          .replace(/&gt;/g, ">")
          .trim();
      }
    }
  }
  return null;
}

async function fetchGitHubProfile(username: string, url: string): Promise<SocialPreviewData> {
  try {
    const res = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "portfolio-social-preview",
      },
      next: { revalidate: 3600 },
    });
    if (!res.ok) {
      return {
        ok: false,
        platform: "github",
        url,
        name: null,
        handle: `@${username}`,
        bio: null,
        avatar: null,
        stats: null,
      };
    }
    const data = (await res.json()) as {
      name?: string | null;
      login?: string;
      bio?: string | null;
      avatar_url?: string | null;
      public_repos?: number;
      followers?: number;
    };

    const statsParts: string[] = [];
    if (typeof data.public_repos === "number") statsParts.push(`${data.public_repos} REPOS`);
    if (typeof data.followers === "number") statsParts.push(`${data.followers} FOLLOWERS`);

    return {
      ok: true,
      platform: "github",
      url,
      name: data.name || data.login || username,
      handle: data.login ? `@${data.login}` : `@${username}`,
      bio: data.bio || null,
      avatar: data.avatar_url || null,
      stats: statsParts.length > 0 ? statsParts.join(" · ") : null,
    };
  } catch {
    return {
      ok: false,
      platform: "github",
      url,
      name: null,
      handle: `@${username}`,
      bio: null,
      avatar: null,
      stats: null,
    };
  }
}

async function fetchOpenGraphProfile(
  url: string,
  platform: "x" | "linkedin" | "unknown",
  fallbackHandle: string | null
): Promise<SocialPreviewData> {
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; PortfolioBot/1.0)",
        Accept: "text/html,application/xhtml+xml",
      },
      next: { revalidate: 3600 },
    });

    if (!res.ok) {
      return {
        ok: false,
        platform,
        url,
        name: null,
        handle: fallbackHandle,
        bio: null,
        avatar: null,
        stats: null,
      };
    }

    const html = await res.text();
    const ogTitle = extractMeta(html, ["og:title", "twitter:title"]);
    const ogDesc = extractMeta(html, ["og:description", "twitter:description", "description"]);
    const ogImage = extractMeta(html, ["og:image", "twitter:image"]);

    // Reject generic login/auth walls
    const lowerTitle = (ogTitle ?? "").toLowerCase();
    const isAuthWall =
      !ogTitle ||
      lowerTitle.includes("log in") ||
      lowerTitle.includes("sign in") ||
      lowerTitle === "x" ||
      lowerTitle === "linkedin";

    if (isAuthWall) {
      return {
        ok: false,
        platform,
        url,
        name: null,
        handle: fallbackHandle,
        bio: null,
        avatar: null,
        stats: null,
      };
    }

    return {
      ok: true,
      platform,
      url,
      name: ogTitle,
      handle: fallbackHandle,
      bio: ogDesc,
      avatar: ogImage,
      stats: null,
    };
  } catch {
    return {
      ok: false,
      platform,
      url,
      name: null,
      handle: fallbackHandle,
      bio: null,
      avatar: null,
      stats: null,
    };
  }
}

export async function GET(req: NextRequest) {
  const rawUrl = req.nextUrl.searchParams.get("url") ?? "";
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return NextResponse.json({ error: "Invalid url" }, { status: 400 });
  }

  const host = parsed.hostname.toLowerCase();
  const pathParts = parsed.pathname.split("/").filter(Boolean);

  if (host.includes("github.com") && pathParts[0]) {
    const data = await fetchGitHubProfile(pathParts[0], parsed.toString());
    return NextResponse.json(data, {
      headers: { "Cache-Control": "s-maxage=3600, stale-while-revalidate=7200" },
    });
  }

  if (host.includes("x.com") || host.includes("twitter.com")) {
    const handle = pathParts[0] ? `@${pathParts[0]}` : null;
    const data = await fetchOpenGraphProfile(parsed.toString(), "x", handle);
    return NextResponse.json(data, {
      headers: { "Cache-Control": "s-maxage=3600, stale-while-revalidate=7200" },
    });
  }

  if (host.includes("linkedin.com")) {
    const handle = pathParts[1] ? `in/${pathParts[1]}` : null;
    const data = await fetchOpenGraphProfile(parsed.toString(), "linkedin", handle);
    return NextResponse.json(data, {
      headers: { "Cache-Control": "s-maxage=3600, stale-while-revalidate=7200" },
    });
  }

  const data = await fetchOpenGraphProfile(parsed.toString(), "unknown", null);
  return NextResponse.json(data);
}
