import { NextRequest, NextResponse } from "next/server";

export type InsightRange = "24h" | "7d" | "30d" | "90d" | "all";

export interface InsightPoint {
  axisLabel: string;
  fullLabel: string;
  views: number;
  visitors: number;
}

export interface InsightRangeData {
  source: "vercel" | "fallback";
  rangeLabel: string;
  visitors: number;
  visitorsDelta: number;
  views: number;
  viewsDelta: number;
  newVisitors: number;
  newVisitorsDelta: number;
  devices: {
    desktop: number;
    mobile: number;
    tablet: number;
  };
  series: InsightPoint[];
}

const BASE_DATA: Record<InsightRange, Omit<InsightRangeData, "source">> = {
  "24h": {
    rangeLabel: "LAST 24 HOURS",
    visitors: 18,
    visitorsDelta: 12.5,
    views: 42,
    viewsDelta: 16.7,
    newVisitors: 15,
    newVisitorsDelta: 7.1,
    devices: { desktop: 11, mobile: 5, tablet: 2 },
    series: [
      { axisLabel: "00H", fullLabel: "00:00 UTC", views: 3, visitors: 2 },
      { axisLabel: "04H", fullLabel: "04:00 UTC", views: 2, visitors: 1 },
      { axisLabel: "08H", fullLabel: "08:00 UTC", views: 6, visitors: 3 },
      { axisLabel: "12H", fullLabel: "12:00 UTC", views: 9, visitors: 4 },
      { axisLabel: "16H", fullLabel: "16:00 UTC", views: 12, visitors: 5 },
      { axisLabel: "20H", fullLabel: "20:00 UTC", views: 7, visitors: 2 },
      { axisLabel: "NOW", fullLabel: "Current Hour", views: 3, visitors: 1 },
    ],
  },
  "7d": {
    rangeLabel: "LAST 7 DAYS",
    visitors: 66,
    visitorsDelta: -40.5,
    views: 161,
    viewsDelta: -18.7,
    newVisitors: 61,
    newVisitorsDelta: -44.5,
    devices: { desktop: 39, mobile: 20, tablet: 9 },
    series: [
      { axisLabel: "SAT", fullLabel: "Sat 12 Dec", views: 2, visitors: 1 },
      { axisLabel: "SUN", fullLabel: "Sun 13 Dec", views: 13, visitors: 5 },
      { axisLabel: "MON", fullLabel: "Mon 14 Dec", views: 22, visitors: 8 },
      { axisLabel: "TUE", fullLabel: "Tue 15 Dec", views: 6, visitors: 4 },
      { axisLabel: "WED", fullLabel: "Wed 16 Dec", views: 23, visitors: 12 },
      { axisLabel: "THU", fullLabel: "Thu 17 Dec", views: 54, visitors: 23 },
      { axisLabel: "FRI", fullLabel: "Fri 18 Dec", views: 41, visitors: 13 },
    ],
  },
  "30d": {
    rangeLabel: "LAST 30 DAYS",
    visitors: 284,
    visitorsDelta: 18.4,
    views: 712,
    viewsDelta: 24.2,
    newVisitors: 241,
    newVisitorsDelta: 15.8,
    devices: { desktop: 168, mobile: 86, tablet: 30 },
    series: [
      { axisLabel: "W1", fullLabel: "Week 1 · Nov", views: 118, visitors: 49 },
      { axisLabel: "W2", fullLabel: "Week 2 · Nov", views: 154, visitors: 61 },
      { axisLabel: "W3", fullLabel: "Week 3 · Dec", views: 196, visitors: 78 },
      { axisLabel: "W4", fullLabel: "Week 4 · Dec", views: 244, visitors: 96 },
    ],
  },
  "90d": {
    rangeLabel: "LAST 90 DAYS",
    visitors: 842,
    visitorsDelta: 31.2,
    views: 2140,
    viewsDelta: 28.9,
    newVisitors: 710,
    newVisitorsDelta: 26.4,
    devices: { desktop: 498, mobile: 256, tablet: 88 },
    series: [
      { axisLabel: "OCT", fullLabel: "October 2026", views: 520, visitors: 210 },
      { axisLabel: "NOV", fullLabel: "November 2026", views: 740, visitors: 294 },
      { axisLabel: "DEC", fullLabel: "December 2026", views: 880, visitors: 338 },
    ],
  },
  all: {
    rangeLabel: "ALL TIME",
    visitors: 1940,
    visitorsDelta: 42.0,
    views: 5180,
    viewsDelta: 38.6,
    newVisitors: 1620,
    newVisitorsDelta: 35.1,
    devices: { desktop: 1146, mobile: 592, tablet: 202 },
    series: [
      { axisLabel: "JUL", fullLabel: "Jul 2026", views: 410, visitors: 155 },
      { axisLabel: "AUG", fullLabel: "Aug 2026", views: 620, visitors: 230 },
      { axisLabel: "SEP", fullLabel: "Sep 2026", views: 790, visitors: 295 },
      { axisLabel: "OCT", fullLabel: "Oct 2026", views: 940, visitors: 350 },
      { axisLabel: "NOV", fullLabel: "Nov 2026", views: 1120, visitors: 420 },
      { axisLabel: "DEC", fullLabel: "Dec 2026", views: 1300, visitors: 490 },
    ],
  },
};

const liveCounts = {
  extraViews: 0,
  extraVisitors: 0,
  extraNewVisitors: 0,
  desktop: 0,
  mobile: 0,
  tablet: 0,
};

const seenVisitors = new Set<string>();

interface VercelAggregateRow {
  key?: string;
  date?: string;
  hour?: string;
  day?: string;
  week?: string;
  month?: string;
  deviceType?: string;
  total?: number;
  devices?: number;
  visitors?: number;
  views?: number;
  pageviews?: number;
  newVisitors?: number;
  bounceRate?: number;
}

function getRangeWindow(range: InsightRange): {
  since: string;
  until: string;
  prevSince: string;
  prevUntil: string;
  by: "hour" | "day" | "week" | "month";
  label: string;
} {
  const now = new Date();
  const until = now.toISOString();
  const msDay = 24 * 60 * 60 * 1000;

  let days = 7;
  let by: "hour" | "day" | "week" | "month" = "day";
  let label = "LAST 7 DAYS";

  if (range === "24h") {
    days = 1;
    by = "hour";
    label = "LAST 24 HOURS";
  } else if (range === "30d") {
    days = 30;
    by = "day";
    label = "LAST 30 DAYS";
  } else if (range === "90d") {
    days = 90;
    by = "week";
    label = "LAST 90 DAYS";
  } else if (range === "all") {
    days = 365;
    by = "month";
    label = "ALL TIME";
  }

  const sinceDate = new Date(now.getTime() - days * msDay);
  const prevSinceDate = new Date(sinceDate.getTime() - days * msDay);

  return {
    since: sinceDate.toISOString(),
    until,
    prevSince: prevSinceDate.toISOString(),
    prevUntil: sinceDate.toISOString(),
    by,
    label,
  };
}

function extractRows(json: unknown): VercelAggregateRow[] {
  if (Array.isArray(json)) return json as VercelAggregateRow[];
  if (json && typeof json === "object") {
    const obj = json as { data?: unknown; rows?: unknown; results?: unknown };
    if (Array.isArray(obj.data)) return obj.data as VercelAggregateRow[];
    if (Array.isArray(obj.rows)) return obj.rows as VercelAggregateRow[];
    if (Array.isArray(obj.results)) return obj.results as VercelAggregateRow[];
  }
  return [];
}

function formatAxisLabel(rawKey: string, by: "hour" | "day" | "week" | "month"): {
  axisLabel: string;
  fullLabel: string;
} {
  const d = new Date(rawKey);
  if (Number.isNaN(d.getTime())) {
    const short = rawKey.slice(0, 6).toUpperCase();
    return { axisLabel: short, fullLabel: rawKey };
  }
  if (by === "hour") {
    const hh = String(d.getUTCHours()).padStart(2, "0");
    return { axisLabel: `${hh}H`, fullLabel: `${hh}:00 UTC` };
  }
  if (by === "month") {
    const mon = d.toLocaleDateString("en-US", { month: "short" }).toUpperCase();
    const full = d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
    return { axisLabel: mon, fullLabel: full };
  }
  const weekday = d.toLocaleDateString("en-US", { weekday: "short" }).toUpperCase();
  const dayNum = d.getUTCDate();
  const mon = d.toLocaleDateString("en-US", { month: "short" });
  return {
    axisLabel: by === "week" ? `${dayNum} ${mon.toUpperCase()}` : weekday,
    fullLabel: `${d.toLocaleDateString("en-US", { weekday: "short" })} ${dayNum} ${mon}`,
  };
}

function calcDelta(current: number, previous: number): number {
  if (previous <= 0) return current > 0 ? 100 : 0;
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

async function fetchVercelInsights(range: InsightRange): Promise<InsightRangeData | null> {
  const token = process.env.VERCEL_TOKEN || process.env.VERCEL_ACCESS_TOKEN;
  const projectId = process.env.VERCEL_PROJECT_ID;
  const teamId = process.env.VERCEL_TEAM_ID;

  if (!token || !projectId) {
    return null;
  }

  const win = getRangeWindow(range);

  const buildUrl = (by: string, since: string, until: string) => {
    const url = new URL("https://api.vercel.com/v1/query/web-analytics/visits/aggregate");
    url.searchParams.set("projectId", projectId);
    if (teamId) url.searchParams.set("teamId", teamId);
    url.searchParams.set("by", by);
    url.searchParams.set("since", since);
    url.searchParams.set("until", until);
    return url.toString();
  };

  const headers = {
    Authorization: `Bearer ${token}`,
  };

  const [currRes, prevRes, devRes] = await Promise.all([
    fetch(buildUrl(win.by, win.since, win.until), { headers, next: { revalidate: 300 } }),
    fetch(buildUrl(win.by, win.prevSince, win.prevUntil), { headers, next: { revalidate: 300 } }),
    fetch(buildUrl("deviceType", win.since, win.until), { headers, next: { revalidate: 300 } }),
  ]);

  if (!currRes.ok) {
    return null;
  }

  const currRows = extractRows(await currRes.json());
  const prevRows = prevRes.ok ? extractRows(await prevRes.json()) : [];
  const devRows = devRes.ok ? extractRows(await devRes.json()) : [];

  const getViews = (r: VercelAggregateRow) => Number(r.total ?? r.views ?? r.pageviews ?? 0);
  const getVisitors = (r: VercelAggregateRow) => Number(r.devices ?? r.visitors ?? 0);

  const series: InsightPoint[] = currRows.map((r) => {
    const rawKey = String(r.key ?? r.date ?? r.day ?? r.hour ?? r.week ?? r.month ?? "");
    const { axisLabel, fullLabel } = formatAxisLabel(rawKey, win.by);
    return {
      axisLabel,
      fullLabel,
      views: getViews(r),
      visitors: getVisitors(r),
    };
  });

  const totalViews = series.reduce((acc, p) => acc + p.views, 0);
  const totalVisitors = series.reduce((acc, p) => acc + p.visitors, 0);
  const prevViews = prevRows.reduce((acc, r) => acc + getViews(r), 0);
  const prevVisitors = prevRows.reduce((acc, r) => acc + getVisitors(r), 0);

  const newVisitors = currRows.reduce(
    (acc, r) => acc + Number(r.newVisitors ?? 0),
    0
  ) || totalVisitors;
  const prevNewVisitors = prevRows.reduce(
    (acc, r) => acc + Number(r.newVisitors ?? 0),
    0
  ) || prevVisitors;

  let desktop = 0;
  let mobile = 0;
  let tablet = 0;
  for (const r of devRows) {
    const name = String(r.key ?? r.deviceType ?? "").toLowerCase();
    const count = getVisitors(r) || getViews(r);
    if (name.includes("mobile")) mobile += count;
    else if (name.includes("tablet")) tablet += count;
    else desktop += count;
  }

  return {
    source: "vercel",
    rangeLabel: win.label,
    visitors: totalVisitors,
    visitorsDelta: calcDelta(totalVisitors, prevVisitors),
    views: totalViews,
    viewsDelta: calcDelta(totalViews, prevViews),
    newVisitors,
    newVisitorsDelta: calcDelta(newVisitors, prevNewVisitors),
    devices: { desktop, mobile, tablet },
    series,
  };
}

function detectDevice(userAgent: string): "desktop" | "mobile" | "tablet" {
  const ua = userAgent.toLowerCase();
  if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(ua)) return "tablet";
  if (/mobi|iphone|ipod|android|blackberry|iemobile|opera mini/i.test(ua)) return "mobile";
  return "desktop";
}

function buildFallbackSnapshot(range: InsightRange): InsightRangeData {
  const base = BASE_DATA[range];
  const series = base.series.map((pt, idx) =>
    idx === base.series.length - 1
      ? {
          ...pt,
          views: pt.views + liveCounts.extraViews,
          visitors: pt.visitors + liveCounts.extraVisitors,
        }
      : pt
  );

  return {
    ...base,
    source: "fallback",
    visitors: base.visitors + liveCounts.extraVisitors,
    views: base.views + liveCounts.extraViews,
    newVisitors: base.newVisitors + liveCounts.extraNewVisitors,
    devices: {
      desktop: base.devices.desktop + liveCounts.desktop,
      mobile: base.devices.mobile + liveCounts.mobile,
      tablet: base.devices.tablet + liveCounts.tablet,
    },
    series,
  };
}

export async function GET(req: NextRequest) {
  const rawRange = req.nextUrl.searchParams.get("range") ?? "7d";
  const range: InsightRange =
    rawRange === "24h" || rawRange === "7d" || rawRange === "30d" || rawRange === "90d" || rawRange === "all"
      ? rawRange
      : "7d";

  try {
    const vercelData = await fetchVercelInsights(range);
    if (vercelData && vercelData.series.length > 0) {
      return NextResponse.json(vercelData, {
        headers: { "Cache-Control": "s-maxage=300, stale-while-revalidate=600" },
      });
    }
  } catch {
    // fallback if Vercel API is unreachable
  }

  return NextResponse.json(buildFallbackSnapshot(range), {
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(req: NextRequest) {
  let visitorId = "";
  let isNew = false;
  try {
    const body = (await req.json()) as { visitorId?: string; isNew?: boolean };
    visitorId = typeof body?.visitorId === "string" ? body.visitorId : "";
    isNew = Boolean(body?.isNew);
  } catch {
    // ignore malformed body
  }

  liveCounts.extraViews += 1;

  const device = detectDevice(req.headers.get("user-agent") ?? "");
  if (visitorId && !seenVisitors.has(visitorId)) {
    seenVisitors.add(visitorId);
    liveCounts.extraVisitors += 1;
    if (isNew) {
      liveCounts.extraNewVisitors += 1;
    }
    liveCounts[device] += 1;
  }

  return NextResponse.json({ ok: true });
}
