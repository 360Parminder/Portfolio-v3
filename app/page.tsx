"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import clsx from "clsx";
import { TitleBlock } from "./components/TitleBlock";
import { ProjectLogo } from "./components/ProjectLogo";
import { CadProjectCardItem } from "./components/CadProjectCardItem";
import { CadProductFlows } from "./components/CadProductFlows";
import {
  CAD_EASE,
  CadDimensionLabelAnimated,
  CadDraftBox,
  CadDraftHeightScale,
  CadDraftRule,
  CadDraftStatusControl,
  CadDraftWidthScale,
  DraftingScaleRuler,
  DraftPencilNib,
  useCadDraft,
  useCadWriteSlot,
} from "./components/CadDraft";
import { Caveat } from "next/font/google";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { playPenClickSound, playProfileSwitchSound } from "./components/PenClickSound";

const caveat = Caveat({
  display: "swap",
  subsets: ["latin"],
  weight: "400",
});

/* ── CAD SPEC ICONS ── */
function BriefcaseIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
    </svg>
  );
}

function MapPinIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

function ClockIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
      <polyline points="22,6 12,13 2,6" />
    </svg>
  );
}

/* ── LIVE CAD TIME & TIMEZONE COMPARISON ── */
function CadTimeTracker() {
  const [indiaTime, setIndiaTime] = useState<string>("");
  const [timeDiffText, setTimeDiffText] = useState<string>("");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const options: Intl.DateTimeFormatOptions = {
        hour: "2-digit",
        hour12: true,
        minute: "2-digit",
        second: "2-digit",
        timeZone: "Asia/Kolkata",
      };
      const timeStr = new Intl.DateTimeFormat("en-US", options).format(now);
      setIndiaTime(timeStr + " IST");

      const userOffsetMinutes = -now.getTimezoneOffset();
      const indiaOffsetMinutes = 330; // IST is UTC+5:30
      const diffMinutes = indiaOffsetMinutes - userOffsetMinutes;

      if (diffMinutes === 0) {
        setTimeDiffText("Same as your local time");
      } else {
        const isAhead = diffMinutes > 0;
        const absDiff = Math.abs(diffMinutes);
        const hours = Math.floor(absDiff / 60);
        const mins = absDiff % 60;

        let diffStr = "";
        if (hours > 0 && mins > 0) {
          diffStr = `${hours}h ${mins}m`;
        } else if (hours > 0) {
          diffStr = `${hours}h`;
        } else {
          diffStr = `${mins}m`;
        }

        setTimeDiffText(`${diffStr} ${isAhead ? "ahead of" : "behind"} your local time`);
      }
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
      <span style={{ fontSize: "12px", fontWeight: 600, letterSpacing: "0.02em" }}>
        {indiaTime || "--:--:-- IST"}
      </span>
      <span style={{ color: "var(--nav-link)", fontFamily: "var(--font-geist-mono)", fontSize: "9px" }}>
        {timeDiffText ? `[ ${timeDiffText} ]` : "[ Calculating offset... ]"}
      </span>
    </div>
  );
}

function CadDimensionLabel({
  trigger = "view",
  minDelayMs = 0,
}: {
  trigger?: "mount" | "view";
  minDelayMs?: number;
}) {
  return (
    <CadDimensionLabelAnimated
      caveatClassName={caveat.className}
      trigger={trigger}
      minDelayMs={minDelayMs}
    />
  );
}

/* ── SOCIAL MEDIA SVG ICONS ── */
function XIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function GithubSocialIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
    </svg>
  );
}

function LinkedinIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 10.9v8.37H9.25V10.9H6.46M7.86 6.74a1.62 1.62 0 1 0 0 3.24 1.62 1.62 0 0 0 0-3.24z" />
    </svg>
  );
}

const BORDER_BEAM_SEGMENTS = [
  { length: 0.34, offset: 0, opacity: 0.04, width: 1.0, glow: false },
  { length: 0.295, offset: 0.03, opacity: 0.05, width: 1.05, glow: false },
  { length: 0.25, offset: 0.06, opacity: 0.06, width: 1.05, glow: false },
  { length: 0.205, offset: 0.09, opacity: 0.08, width: 1.1, glow: false },
  { length: 0.16, offset: 0.12, opacity: 0.1, width: 1.1, glow: false },
  { length: 0.123, offset: 0.145, opacity: 0.12, width: 1.15, glow: false },
  { length: 0.091, offset: 0.165, opacity: 0.15, width: 1.15, glow: false },
  { length: 0.064, offset: 0.182, opacity: 0.2, width: 1.2, glow: false },
  { length: 0.041, offset: 0.196, opacity: 0.28, width: 1.2, glow: false },
  { length: 0.023, offset: 0.207, opacity: 0.4, width: 1.25, glow: false },
  { length: 0.011, offset: 0.214, opacity: 0.72, width: 1.3, glow: true },
] as const;

function HoverBorderBeam({
  active,
  rx = 3.5,
  duration = 4.2,
}: {
  active: boolean;
  rx?: number;
  duration?: number;
}) {
  return (
    <AnimatePresence>
      {active && (
        <motion.svg
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          style={{
            height: "calc(100% + 1px)",
            inset: "-0.5px",
            overflow: "visible",
            pointerEvents: "none",
            position: "absolute",
            width: "calc(100% + 1px)",
          }}
        >
          {BORDER_BEAM_SEGMENTS.map((seg, idx) => {
            const spacing = Number((1 - seg.length).toFixed(4));
            return (
              <motion.rect
                key={idx}
                x={0}
                y={0}
                width="100%"
                height="100%"
                rx={rx}
                ry={rx}
                fill="none"
                stroke="var(--foreground)"
                strokeOpacity={seg.opacity}
                strokeWidth={seg.width}
                strokeLinecap="round"
                style={
                  seg.glow
                    ? { filter: "drop-shadow(0 0 2px var(--foreground))" }
                    : undefined
                }
                initial={{
                  pathLength: seg.length,
                  pathSpacing: spacing,
                  pathOffset: seg.offset,
                }}
                animate={{
                  pathLength: seg.length,
                  pathSpacing: spacing,
                  pathOffset: [seg.offset, seg.offset + 1],
                }}
                transition={{
                  pathOffset: {
                    duration,
                    ease: "linear",
                    repeat: Infinity,
                  },
                }}
              />
            );
          })}
        </motion.svg>
      )}
    </AnimatePresence>
  );
}

interface LiveSocialPreview {
  ok: boolean;
  name: string | null;
  handle: string | null;
  bio: string | null;
  avatar: string | null;
  stats: string | null;
}

const socialPreviewCache = new Map<string, LiveSocialPreview>();

function SocialCard({
  href,
  label,
  icon,
}: {
  href: string;
  label: string;
  icon: React.ReactNode;
}) {
  const [isHovered, setIsHovered] = useState(false);
  const [preview, setPreview] = useState<LiveSocialPreview | null>(() => socialPreviewCache.get(href) ?? null);
  const [fetchFailed, setFetchFailed] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (!isHovered || preview || fetchFailed) return;
    let cancelled = false;
    fetch(`/api/social-preview?url=${encodeURIComponent(href)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: LiveSocialPreview | null) => {
        if (cancelled) return;
        if (data) {
          socialPreviewCache.set(href, data);
          setPreview(data);
        } else {
          setFetchFailed(true);
        }
      })
      .catch(() => {
        if (!cancelled) setFetchFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchFailed, href, isHovered, preview]);

  const loading = isHovered && !preview && !fetchFailed;

  const cleanUrl = href.replace(/^https?:\/\//, "");

  return (
    <div
      style={{ position: "relative", zIndex: isHovered ? 40 : 1 }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Pointed-Corner CAD Rectangle Preview Popover with Extended Drafting Lines */}
      <AnimatePresence>
        {isHovered && (
          <motion.div
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.97 }}
            transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
            style={{
              backgroundColor: "var(--background)",
              borderRadius: "0px",
              bottom: "calc(100% + 14px)",
              boxShadow: "0 14px 32px -8px rgba(0, 0, 0, 0.45)",
              display: "flex",
              flexDirection: "column",
              gap: "8px",
              left: "50%",
              marginLeft: "-120px",
              padding: "11px 13px",
              pointerEvents: "none",
              position: "absolute",
              width: "240px",
              zIndex: 50,
            }}
          >
            {/* 4 CAD Drafting Lines Extending 8px Past Each Pointed Corner */}
            <span
              aria-hidden="true"
              style={{
                backgroundColor: "var(--line-stroke-accent)",
                height: "1px",
                left: "-8px",
                position: "absolute",
                right: "-8px",
                top: 0,
              }}
            />
            <span
              aria-hidden="true"
              style={{
                backgroundColor: "var(--line-stroke-accent)",
                bottom: 0,
                height: "1px",
                left: "-8px",
                position: "absolute",
                right: "-8px",
              }}
            />
            <span
              aria-hidden="true"
              style={{
                backgroundColor: "var(--line-stroke-accent)",
                bottom: "-8px",
                left: 0,
                position: "absolute",
                top: "-8px",
                width: "1px",
              }}
            />
            <span
              aria-hidden="true"
              style={{
                backgroundColor: "var(--line-stroke-accent)",
                bottom: "-8px",
                position: "absolute",
                right: 0,
                top: "-8px",
                width: "1px",
              }}
            />

            {/* Top Platform Row */}
            <div
              style={{
                alignItems: "center",
                borderBottom: "1px dashed var(--line-stroke)",
                display: "flex",
                justifyContent: "space-between",
                paddingBottom: "6px",
              }}
            >
              <div style={{ alignItems: "center", color: "var(--foreground)", display: "flex", gap: "6px", fontSize: "10px", fontWeight: 700 }}>
                {icon}
                <span>{label}</span>
              </div>
              <span style={{ color: preview?.ok ? "#22c55e" : "var(--nav-link)", fontSize: "8px", letterSpacing: "0.08em" }}>
                {loading ? "SYNCING..." : preview?.ok ? "LIVE" : "LINK"}
              </span>
            </div>

            {/* Live Account Data */}
            {loading && !preview ? (
              <div style={{ color: "var(--nav-link)", fontSize: "9.5px", letterSpacing: "0.06em", padding: "8px 0" }}>
                FETCHING LIVE PROFILE...
              </div>
            ) : preview?.ok ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
                <div style={{ alignItems: "center", display: "flex", gap: "8px" }}>
                  {preview.avatar && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={preview.avatar}
                      alt={preview.name ?? label}
                      width={30}
                      height={30}
                      style={{
                        border: "1px solid var(--line-stroke-accent)",
                        borderRadius: "0px",
                        flexShrink: 0,
                        objectFit: "cover",
                      }}
                    />
                  )}
                  <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
                    <span style={{ color: "var(--foreground)", fontSize: "11px", fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {preview.name}
                    </span>
                    {preview.handle && (
                      <span style={{ color: "var(--nav-link)", fontSize: "9.5px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {preview.handle}
                      </span>
                    )}
                  </div>
                </div>
                {preview.bio && (
                  <p
                    style={{
                      color: "var(--nav-link-hover)",
                      display: "-webkit-box",
                      fontFamily: "var(--font-geist-sans)",
                      fontSize: "10.5px",
                      lineHeight: 1.35,
                      margin: 0,
                      overflow: "hidden",
                      WebkitBoxOrient: "vertical",
                      WebkitLineClamp: 3,
                    }}
                  >
                    {preview.bio}
                  </p>
                )}
                {preview.stats && (
                  <div style={{ color: "var(--nav-link)", fontSize: "8.5px", letterSpacing: "0.06em" }}>
                    {preview.stats}
                  </div>
                )}
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                <span style={{ color: "var(--foreground)", fontSize: "10.5px", fontWeight: 700, wordBreak: "break-all" }}>
                  {preview?.handle ?? cleanUrl}
                </span>
                <span style={{ color: "var(--nav-link)", fontFamily: "var(--font-geist-sans)", fontSize: "10px", lineHeight: 1.35 }}>
                  {cleanUrl} — live preview restricted by platform.
                </span>
              </div>
            )}

            {/* Bottom Action Indicator */}
            <div
              style={{
                alignItems: "center",
                borderTop: "1px solid var(--line-stroke)",
                color: "var(--nav-link)",
                display: "flex",
                fontSize: "8.5px",
                justifyContent: "space-between",
                letterSpacing: "0.08em",
                paddingTop: "6px",
              }}
            >
              <span>{cleanUrl}</span>
              <span>↗</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        animate={{
          y: isHovered && !shouldReduceMotion ? -2 : 0,
          scale: isHovered && !shouldReduceMotion ? 1.015 : 1,
        }}
        whileTap={{ scale: 0.98, y: 0 }}
        transition={{
          type: "spring",
          stiffness: 320,
          damping: 26,
          mass: 0.7,
        }}
        style={{
          alignItems: "center",
          backgroundColor: isHovered ? "var(--line-fill-accent)" : "var(--background)",
          border: `1px solid ${isHovered && shouldReduceMotion ? "var(--line-stroke-accent)" : "var(--line-stroke)"}`,
          borderRadius: "4px",
          boxShadow: isHovered
            ? "0 8px 20px -6px rgba(0, 0, 0, 0.24), 0 2px 6px -2px rgba(0, 0, 0, 0.12)"
            : "0 0 0 0 rgba(0, 0, 0, 0)",
          color: "var(--foreground)",
          display: "flex",
          fontSize: "11px",
          gap: "6px",
          padding: "5px 10px",
          position: "relative",
          textDecoration: "none",
          transition:
            "background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s cubic-bezier(0.16, 1, 0.3, 1)",
        }}
      >
        <HoverBorderBeam active={isHovered && !shouldReduceMotion} rx={3.5} />

        {icon}
        <span>{label}</span>
      </motion.a>
    </div>
  );
}

/* ── CAD TECH STACK SPECIFICATION MATRIX ── */
function CadTechStack() {
  const stackCategories = [
    {
      id: "01",
      name: "Language",
      skills: [
        { name: "TypeScript", icon: "TS", logo: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><title>TypeScript</title><path d="M1.125 0C.502 0 0 .502 0 1.125v21.75C0 23.498.502 24 1.125 24h21.75c.623 0 1.125-.502 1.125-1.125V1.125C24 .502 23.498 0 22.875 0zm17.363 9.75c.612 0 1.154.037 1.627.111a6.38 6.38 0 0 1 1.306.34v2.458a3.95 3.95 0 0 0-.643-.361 5.093 5.093 0 0 0-.717-.26 5.453 5.453 0 0 0-1.426-.2c-.3 0-.573.028-.819.086a2.1 2.1 0 0 0-.623.242c-.17.104-.3.229-.393.374a.888.888 0 0 0-.14.49c0 .196.053.373.156.529.104.156.252.304.443.444s.423.276.696.41c.273.135.582.274.926.416.47.197.892.407 1.266.628.374.222.695.473.963.753.268.279.472.598.614.957.142.359.214.776.214 1.253 0 .657-.125 1.21-.373 1.656a3.033 3.033 0 0 1-1.012 1.085 4.38 4.38 0 0 1-1.487.596c-.566.12-1.163.18-1.79.18a9.916 9.916 0 0 1-1.84-.164 5.544 5.544 0 0 1-1.512-.493v-2.63a5.033 5.033 0 0 0 3.237 1.2c.333 0 .624-.03.872-.09.249-.06.456-.144.623-.25.166-.108.29-.234.373-.38a1.023 1.023 0 0 0-.074-1.089 2.12 2.12 0 0 0-.537-.5 5.597 5.597 0 0 0-.807-.444 27.72 27.72 0 0 0-1.007-.436c-.918-.383-1.602-.852-2.053-1.405-.45-.553-.676-1.222-.676-2.005 0-.614.123-1.141.369-1.582.246-.441.58-.804 1.004-1.089a4.494 4.494 0 0 1 1.47-.629 7.536 7.536 0 0 1 1.77-.201zm-15.113.188h9.563v2.166H9.506v9.646H6.789v-9.646H3.375z" /></svg>, url: "https://www.typescriptlang.org/" },
        { name: "JavaScript", icon: "JS", logo: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><title>JavaScript</title><path d="M0 0h24v24H0V0zm22.034 18.276c-.175-1.095-.888-2.015-3.003-2.873-.736-.345-1.554-.585-1.797-1.14-.091-.33-.105-.51-.046-.705.15-.646.915-.84 1.515-.66.39.12.75.42.976.9 1.034-.676 1.034-.676 1.755-1.125-.27-.42-.404-.601-.586-.78-.63-.705-1.469-1.065-2.834-1.034l-.705.089c-.676.165-1.32.525-1.71 1.005-1.14 1.291-.811 3.541.569 4.471 1.365 1.02 3.361 1.244 3.616 2.205.24 1.17-.87 1.545-1.966 1.41-.811-.18-1.26-.586-1.755-1.336l-1.83 1.051c.21.48.45.689.81 1.109 1.74 1.756 6.09 1.666 6.871-1.004.029-.09.24-.705.074-1.65l.046.067zm-8.983-7.245h-2.248c0 1.938-.009 3.864-.009 5.805 0 1.232.063 2.363-.138 2.711-.33.689-1.18.601-1.566.48-.396-.196-.597-.466-.83-.855-.063-.105-.11-.196-.127-.196l-1.825 1.125c.305.63.75 1.172 1.324 1.517.855.51 2.004.675 3.207.405.783-.226 1.458-.691 1.811-1.411.51-.93.402-2.07.397-3.346.012-2.054 0-4.109 0-6.179l.004-.056z" /></svg>, url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript" },
        { name: "Python", icon: "PY", logo: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><title>Python</title><path d="M14.25.18l.9.2.73.26.59.3.45.32.34.34.25.34.16.33.1.3.04.26.02.2-.01.13V8.5l-.05.63-.13.55-.21.46-.26.38-.3.31-.33.25-.35.19-.35.14-.33.1-.3.07-.26.04-.21.02H8.77l-.69.05-.59.14-.5.22-.41.27-.33.32-.27.35-.2.36-.15.37-.1.35-.07.32-.04.27-.02.21v3.06H3.17l-.21-.03-.28-.07-.32-.12-.35-.18-.36-.26-.36-.36-.35-.46-.32-.59-.28-.73-.21-.88-.14-1.05-.05-1.23.06-1.22.16-1.04.24-.87.32-.71.36-.57.4-.44.42-.33.42-.24.4-.16.36-.1.32-.05.24-.01h.16l.06.01h8.16v-.83H6.18l-.01-2.75-.02-.37.05-.34.11-.31.17-.28.25-.26.31-.23.38-.2.44-.18.51-.15.58-.12.64-.1.71-.06.77-.04.84-.02 1.27.05zm-6.3 1.98l-.23.33-.08.41.08.41.23.34.33.22.41.09.41-.09.33-.22.23-.34.08-.41-.08-.41-.23-.33-.33-.22-.41-.09-.41.09zm13.09 3.95l.28.06.32.12.35.18.36.27.36.35.35.47.32.59.28.73.21.88.14 1.04.05 1.23-.06 1.23-.16 1.04-.24.86-.32.71-.36.57-.4.45-.42.33-.42.24-.4.16-.36.09-.32.05-.24.02-.16-.01h-8.22v.82h5.84l.01 2.76.02.36-.05.34-.11.31-.17.29-.25.25-.31.24-.38.2-.44.17-.51.15-.58.13-.64.09-.71.07-.77.04-.84.01-1.27-.04-1.07-.14-.9-.2-.73-.25-.59-.3-.45-.33-.34-.34-.25-.34-.16-.33-.1-.3-.04-.25-.02-.2.01-.13v-5.34l.05-.64.13-.54.21-.46.26-.38.3-.32.33-.24.35-.2.35-.14.33-.1.3-.06.26-.04.21-.02.13-.01h5.84l.69-.05.59-.14.5-.21.41-.28.33-.32.27-.35.2-.36.15-.36.1-.35.07-.32.04-.28.02-.21V6.07h2.09l.14.01zm-6.47 14.25l-.23.33-.08.41.08.41.23.33.33.23.41.08.41-.08.33-.23.23-.33.08-.41-.08-.41-.23-.33-.33-.23-.41-.08-.41.08z" /></svg>, url: "https://www.python.org/" },
        { name: "Java", icon: "JV", logo: <svg width="16" height="16" preserveAspectRatio="xMidYMid" viewBox="0 0 256 346" fill="currentColor"><path d="M83 267s-14 8 9 11c27 3 41 2 71-3 0 0 8 5 19 9-67 29-153-2-99-17M74 230s-15 11 8 13c29 3 52 3 92-4 0 0 6 5 15 8-82 24-173 2-115-17" /><path d="M144 166c17 19-4 36-4 36s42-22 22-49c-18-26-32-38 44-82 0 0-119 29-62 95" /><path d="M233 295s10 8-10 15c-39 12-163 15-197 0-12-5 11-13 18-14l12-2c-14-9-89 19-38 28 138 22 251-10 215-27M89 190s-63 15-22 21c17 2 51 2 83-1 26-2 52-7 52-7l-16 9c-64 16-187 8-151-9 30-14 54-13 54-13M202 253c64-33 34-66 13-61l-7 2s2-3 6-5c41-14 73 43-14 66l2-2" /><path d="M162 0s36 36-34 91c-56 45-12 70 0 99-32-30-56-56-40-80 23-35 89-53 74-110" /><path d="M95 345c62 4 158-3 160-32 0 0-4 11-51 20-53 10-119 9-158 2 0 0 8 7 49 10" /></svg>, url: "https://www.java.com/" },
        { name: "C++", icon: "C++", logo: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><title>C++</title><path d="M22.394 6c-.167-.29-.398-.543-.652-.69L12.926.22c-.509-.294-1.34-.294-1.848 0L2.26 5.31c-.508.293-.923 1.013-.923 1.6v10.18c0 .294.104.62.271.91.167.29.398.543.652.69l8.816 5.09c.508.293 1.34.293 1.848 0l8.816-5.09c.254-.147.485-.4.652-.69.167-.29.27-.616.27-.91V6.91c.003-.294-.1-.62-.268-.91zM12 19.11c-3.92 0-7.109-3.19-7.109-7.11 0-3.92 3.19-7.11 7.11-7.11a7.133 7.133 0 016.156 3.553l-3.076 1.78a3.567 3.567 0 00-3.08-1.78A3.56 3.56 0 008.444 12 3.56 3.56 0 0012 15.555a3.57 3.57 0 003.08-1.778l3.078 1.78A7.135 7.135 0 0112 19.11zm7.11-6.715h-.79v.79h-.79v-.79h-.79v-.79h.79v-.79h.79v.79h.79zm2.962 0h-.79v.79h-.79v-.79h-.79v-.79h.79v-.79h.79v.79h.79z" /></svg>, url: "https://isocpp.org/" },
        { name: "C", icon: "C", logo: <svg width="16" height="16" viewBox="0 0 306 345" fill="currentColor"><g clipPath="url(#c__a)"><path d="M302.107 258.262c2.401-4.159 3.893-8.845 3.893-13.053V99.139c0-4.207-1.49-8.892-3.892-13.051L153 172.175l149.107 86.087Z" /><path d="m166.25 341.193 126.5-73.034c3.644-2.104 6.956-5.737 9.357-9.897L153 172.175 3.893 258.263c2.4 4.159 5.714 7.793 9.357 9.896l126.5 73.034c7.287 4.208 19.213 4.208 26.5 0Z" /><path d="M302.108 86.087c-2.402-4.16-5.715-7.793-9.358-9.897L166.25 3.156c-7.287-4.208-19.213-4.208-26.5 0L13.25 76.19C5.962 80.397 0 90.725 0 99.14v146.069c0 4.208 1.491 8.894 3.893 13.053L153 172.175l149.108-86.088Z" /><path d="M153 274.175c-56.243 0-102-45.757-102-102s45.757-102 102-102c36.292 0 70.139 19.53 88.331 50.968l-44.143 25.544c-9.105-15.736-26.038-25.512-44.188-25.512-28.122 0-51 22.878-51 51 0 28.121 22.878 51 51 51 18.152 0 35.085-9.776 44.191-25.515l44.143 25.543c-18.192 31.441-52.04 50.972-88.334 50.972Z" /></g><defs><clipPath id="c__a"><path d="M0 0h306v344.35H0z" /></clipPath></defs></svg>, url: "https://en.cppreference.com/w/c" },
        { name: "Rust", icon: "R", logo: <svg width="16" height="16" viewBox="0 0 224 224" fill="currentColor"><path d="M218.46 109.358l-9.062-5.614c-.076-.882-.162-1.762-.258-2.642l7.803-7.265a3.107 3.107 0 00.933-2.89 3.093 3.093 0 00-1.967-2.312l-9.97-3.715c-.25-.863-.512-1.72-.781-2.58l6.214-8.628a3.114 3.114 0 00-.592-4.263 3.134 3.134 0 00-1.431-.637l-10.507-1.709a80.869 80.869 0 00-1.263-2.353l4.417-9.7a3.12 3.12 0 00-.243-3.035 3.106 3.106 0 00-2.705-1.385l-10.671.372a85.152 85.152 0 00-1.685-2.044l2.456-10.381a3.125 3.125 0 00-3.762-3.763l-10.384 2.456a88.996 88.996 0 00-2.047-1.684l.373-10.671a3.11 3.11 0 00-1.385-2.704 3.127 3.127 0 00-3.034-.246l-9.681 4.417c-.782-.429-1.567-.854-2.353-1.265l-1.713-10.506a3.098 3.098 0 00-1.887-2.373 3.108 3.108 0 00-3.014.35l-8.628 6.213c-.85-.27-1.703-.53-2.56-.778l-3.716-9.97a3.111 3.111 0 00-2.311-1.97 3.134 3.134 0 00-2.89.933l-7.266 7.802a93.746 93.746 0 00-2.643-.258l-5.614-9.082A3.125 3.125 0 00111.97 4c-1.09 0-2.085.56-2.642 1.478l-5.615 9.081a93.32 93.32 0 00-2.642.259l-7.266-7.802a3.13 3.13 0 00-2.89-.933 3.106 3.106 0 00-2.312 1.97l-3.715 9.97c-.857.247-1.71.506-2.56.778L73.7 12.588a3.101 3.101 0 00-3.014-.35A3.127 3.127 0 0068.8 14.61l-1.713 10.506c-.79.41-1.575.832-2.353 1.265l-9.681-4.417a3.125 3.125 0 00-4.42 2.95l.372 10.67c-.69.553-1.373 1.115-2.048 1.685l-10.383-2.456a3.143 3.143 0 00-2.93.832 3.124 3.124 0 00-.833 2.93l2.436 10.383a93.897 93.897 0 00-1.68 2.043l-10.672-.372a3.138 3.138 0 00-2.704 1.385 3.126 3.126 0 00-.246 3.035l4.418 9.7c-.43.779-.855 1.563-1.266 2.353l-10.507 1.71a3.097 3.097 0 00-2.373 1.886 3.117 3.117 0 00.35 3.013l6.214 8.628a89.12 89.12 0 00-.78 2.58l-9.97 3.715a3.117 3.117 0 00-1.035 5.202l7.803 7.265c-.098.879-.184 1.76-.258 2.642l-9.062 5.614A3.122 3.122 0 004 112.021c0 1.092.56 2.084 1.478 2.642l9.062 5.614c.074.882.16 1.762.258 2.642l-7.803 7.265a3.117 3.117 0 001.034 5.201l9.97 3.716a110 110 0 00.78 2.58l-6.212 8.627a3.112 3.112 0 00.6 4.27c.419.33.916.547 1.443.63l10.507 1.709c.407.792.83 1.576 1.265 2.353l-4.417 9.68a3.126 3.126 0 002.95 4.42l10.65-.374c.553.69 1.115 1.372 1.685 2.047l-2.435 10.383a3.09 3.09 0 00.831 2.91 3.117 3.117 0 002.931.83l10.384-2.436a82.268 82.268 0 002.047 1.68l-.371 10.671a3.11 3.11 0 001.385 2.704 3.125 3.125 0 003.034.241l9.681-4.416c.779.432 1.563.854 2.353 1.265l1.713 10.505a3.147 3.147 0 001.887 2.395 3.111 3.111 0 003.014-.349l8.628-6.213c.853.271 1.71.535 2.58.783l3.716 9.969a3.112 3.112 0 002.312 1.967 3.112 3.112 0 002.89-.933l7.266-7.802c.877.101 1.761.186 2.642.264l5.615 9.061a3.12 3.12 0 002.642 1.478 3.165 3.165 0 002.663-1.478l5.614-9.061c.884-.078 1.765-.163 2.643-.264l7.265 7.802a3.106 3.106 0 002.89.933 3.105 3.105 0 002.312-1.967l3.716-9.969c.863-.248 1.719-.512 2.58-.783l8.629 6.213a3.12 3.12 0 004.9-2.045l1.713-10.506c.793-.411 1.577-.838 2.353-1.265l9.681 4.416a3.13 3.13 0 003.035-.241 3.126 3.126 0 001.385-2.704l-.372-10.671a81.794 81.794 0 002.046-1.68l10.383 2.436a3.123 3.123 0 003.763-3.74l-2.436-10.382a84.588 84.588 0 001.68-2.048l10.672.374a3.104 3.104 0 002.704-1.385 3.118 3.118 0 00.244-3.035l-4.417-9.68c.43-.779.852-1.563 1.263-2.353l10.507-1.709a3.08 3.08 0 002.373-1.886 3.11 3.11 0 00-.35-3.014l-6.214-8.627c.272-.857.532-1.717.781-2.58l9.97-3.716a3.109 3.109 0 001.967-2.311 3.107 3.107 0 00-.933-2.89l-7.803-7.265c.096-.88.182-1.761.258-2.642l9.062-5.614a3.11 3.11 0 001.478-2.642 3.157 3.157 0 00-1.476-2.663h-.064zm-60.687 75.337c-3.468-.747-5.656-4.169-4.913-7.637a6.412 6.412 0 017.617-4.933c3.468.741 5.676 4.169 4.933 7.637a6.414 6.414 0 01-7.617 4.933h-.02zm-3.076-20.847c-3.158-.677-6.275 1.334-6.936 4.5l-3.22 15.026c-9.929 4.5-21.055 7.018-32.614 7.018-11.89 0-23.12-2.622-33.234-7.328l-3.22-15.026c-.677-3.158-3.778-5.18-6.936-4.499l-13.273 2.848a80.222 80.222 0 01-6.853-8.091h64.61c.731 0 1.218-.132 1.218-.797v-22.91c0-.665-.487-.797-1.218-.797H94.133v-14.469h20.415c1.864 0 9.97.533 12.551 10.898.811 3.179 2.601 13.54 3.818 16.863 1.214 3.715 6.152 11.146 11.415 11.146h32.202c.365 0 .755-.041 1.166-.116a80.56 80.56 0 01-7.307 8.587l-13.583-2.911-.113.058zm-89.38 20.537a6.407 6.407 0 01-7.617-4.933c-.74-3.467 1.462-6.894 4.934-7.637a6.417 6.417 0 017.617 4.933c.74 3.468-1.464 6.894-4.934 7.637zm-24.564-99.28a6.438 6.438 0 01-3.261 8.484c-3.241 1.438-7.019-.025-8.464-3.261-1.445-3.237.025-7.039 3.262-8.483a6.416 6.416 0 018.463 3.26zM33.22 102.94l13.83-6.15c2.952-1.311 4.294-4.769 2.972-7.72l-2.848-6.44H58.36v50.362h-22.5a79.158 79.158 0 01-3.014-21.672c0-2.869.155-5.697.452-8.483l-.08.103zm60.687-4.892v-14.86h26.629c1.376 0 9.722 1.59 9.722 7.822 0 5.18-6.399 7.038-11.663 7.038h-24.77.082zm96.811 13.375c0 1.973-.072 3.922-.216 5.862h-8.113c-.811 0-1.137.532-1.137 1.327v3.715c0 8.752-4.934 10.671-9.268 11.146-4.129.464-8.691-1.726-9.248-4.252-2.436-13.684-6.482-16.595-12.881-21.672 7.948-5.036 16.204-12.487 16.204-22.498 0-10.753-7.369-17.523-12.385-20.847-7.059-4.644-14.862-5.572-16.968-5.572H52.899c11.374-12.673 26.835-21.673 44.174-24.975l9.887 10.361a5.849 5.849 0 008.278.19l11.064-10.568c23.119 4.314 42.729 18.721 54.082 38.598l-7.576 17.09c-1.306 2.951.027 6.419 2.973 7.72l14.573 6.48c.255 2.607.383 5.224.384 7.843l-.021.052zM106.912 24.94a6.398 6.398 0 019.062.209 6.437 6.437 0 01-.213 9.082 6.396 6.396 0 01-9.062-.21 6.436 6.436 0 01.213-9.083v.002zm75.137 60.476a6.402 6.402 0 018.463-3.26 6.425 6.425 0 013.261 8.482 6.402 6.402 0 01-8.463 3.261 6.425 6.425 0 01-3.261-8.483z" /></svg>, url: "https://www.rust-lang.org/" },

      ],
    },
    {
      id: "02",
      name: "Frontend & Mobile",
      skills: [
        { name: "React", icon: "⚛", logo: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><title>React</title><path d="M14.23 12.004a2.236 2.236 0 0 1-2.235 2.236 2.236 2.236 0 0 1-2.236-2.236 2.236 2.236 0 0 1 2.235-2.236 2.236 2.236 0 0 1 2.236 2.236zm2.648-10.69c-1.346 0-3.107.96-4.888 2.622-1.78-1.653-3.542-2.602-4.887-2.602-.41 0-.783.093-1.106.278-1.375.793-1.683 3.264-.973 6.365C1.98 8.917 0 10.42 0 12.004c0 1.59 1.99 3.097 5.043 4.03-.704 3.113-.39 5.588.988 6.38.32.187.69.275 1.102.275 1.345 0 3.107-.96 4.888-2.624 1.78 1.654 3.542 2.603 4.887 2.603.41 0 .783-.09 1.106-.275 1.374-.792 1.683-3.263.973-6.365C22.02 15.096 24 13.59 24 12.004c0-1.59-1.99-3.097-5.043-4.032.704-3.11.39-5.587-.988-6.38-.318-.184-.688-.277-1.092-.278zm-.005 1.09v.006c.225 0 .406.044.558.127.666.382.955 1.835.73 3.704-.054.46-.142.945-.25 1.44-.96-.236-2.006-.417-3.107-.534-.66-.905-1.345-1.727-2.035-2.447 1.592-1.48 3.087-2.292 4.105-2.295zm-9.77.02c1.012 0 2.514.808 4.11 2.28-.686.72-1.37 1.537-2.02 2.442-1.107.117-2.154.298-3.113.538-.112-.49-.195-.964-.254-1.42-.23-1.868.054-3.32.714-3.707.19-.09.4-.127.563-.132zm4.882 3.05c.455.468.91.992 1.36 1.564-.44-.02-.89-.034-1.345-.034-.46 0-.915.01-1.36.034.44-.572.895-1.096 1.345-1.565zM12 8.1c.74 0 1.477.034 2.202.093.406.582.802 1.203 1.183 1.86.372.64.71 1.29 1.018 1.946-.308.655-.646 1.31-1.013 1.95-.38.66-.773 1.288-1.18 1.87-.728.063-1.466.098-2.21.098-.74 0-1.477-.035-2.202-.093-.406-.582-.802-1.204-1.183-1.86-.372-.64-.71-1.29-1.018-1.946.303-.657.646-1.313 1.013-1.954.38-.66.773-1.286 1.18-1.868.728-.064 1.466-.098 2.21-.098zm-3.635.254c-.24.377-.48.763-.704 1.16-.225.39-.435.782-.635 1.174-.265-.656-.49-1.31-.676-1.947.64-.15 1.315-.283 2.015-.386zm7.26 0c.695.103 1.365.23 2.006.387-.18.632-.405 1.282-.66 1.933-.2-.39-.41-.783-.64-1.174-.225-.392-.465-.774-.705-1.146zm3.063.675c.484.15.944.317 1.375.498 1.732.74 2.852 1.708 2.852 2.476-.005.768-1.125 1.74-2.857 2.475-.42.18-.88.342-1.355.493-.28-.958-.646-1.956-1.1-2.98.45-1.017.81-2.01 1.085-2.964zm-13.395.004c.278.96.645 1.957 1.1 2.98-.45 1.017-.812 2.01-1.086 2.964-.484-.15-.944-.318-1.37-.5-1.732-.737-2.852-1.706-2.852-2.474 0-.768 1.12-1.742 2.852-2.476.42-.18.88-.342 1.356-.494zm11.678 4.28c.265.657.49 1.312.676 1.948-.64.157-1.316.29-2.016.39.24-.375.48-.762.705-1.158.225-.39.435-.788.636-1.18zm-9.945.02c.2.392.41.783.64 1.175.23.39.465.772.705 1.143-.695-.102-1.365-.23-2.006-.386.18-.63.406-1.282.66-1.933zM17.92 16.32c.112.493.2.968.254 1.423.23 1.868-.054 3.32-.714 3.708-.147.09-.338.128-.563.128-1.012 0-2.514-.807-4.11-2.28.686-.72 1.37-1.536 2.02-2.44 1.107-.118 2.154-.3 3.113-.54zm-11.83.01c.96.234 2.006.415 3.107.532.66.905 1.345 1.727 2.035 2.446-1.595 1.483-3.092 2.295-4.11 2.295-.22-.005-.406-.05-.553-.132-.666-.38-.955-1.834-.73-3.703.054-.46.142-.944.25-1.438zm4.56.64c.44.02.89.034 1.345.034.46 0 .915-.01 1.36-.034-.44.572-.895 1.095-1.345 1.565-.455-.47-.91-.993-1.36-1.565z" /></svg>, url: "https://react.dev/" },
        { name: "React Native", icon: "📱", logo: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><title>React</title><path d="M14.23 12.004a2.236 2.236 0 0 1-2.235 2.236 2.236 2.236 0 0 1-2.236-2.236 2.236 2.236 0 0 1 2.235-2.236 2.236 2.236 0 0 1 2.236 2.236zm2.648-10.69c-1.346 0-3.107.96-4.888 2.622-1.78-1.653-3.542-2.602-4.887-2.602-.41 0-.783.093-1.106.278-1.375.793-1.683 3.264-.973 6.365C1.98 8.917 0 10.42 0 12.004c0 1.59 1.99 3.097 5.043 4.03-.704 3.113-.39 5.588.988 6.38.32.187.69.275 1.102.275 1.345 0 3.107-.96 4.888-2.624 1.78 1.654 3.542 2.603 4.887 2.603.41 0 .783-.09 1.106-.275 1.374-.792 1.683-3.263.973-6.365C22.02 15.096 24 13.59 24 12.004c0-1.59-1.99-3.097-5.043-4.032.704-3.11.39-5.587-.988-6.38-.318-.184-.688-.277-1.092-.278zm-.005 1.09v.006c.225 0 .406.044.558.127.666.382.955 1.835.73 3.704-.054.46-.142.945-.25 1.44-.96-.236-2.006-.417-3.107-.534-.66-.905-1.345-1.727-2.035-2.447 1.592-1.48 3.087-2.292 4.105-2.295zm-9.77.02c1.012 0 2.514.808 4.11 2.28-.686.72-1.37 1.537-2.02 2.442-1.107.117-2.154.298-3.113.538-.112-.49-.195-.964-.254-1.42-.23-1.868.054-3.32.714-3.707.19-.09.4-.127.563-.132zm4.882 3.05c.455.468.91.992 1.36 1.564-.44-.02-.89-.034-1.345-.034-.46 0-.915.01-1.36.034.44-.572.895-1.096 1.345-1.565zM12 8.1c.74 0 1.477.034 2.202.093.406.582.802 1.203 1.183 1.86.372.64.71 1.29 1.018 1.946-.308.655-.646 1.31-1.013 1.95-.38.66-.773 1.288-1.18 1.87-.728.063-1.466.098-2.21.098-.74 0-1.477-.035-2.202-.093-.406-.582-.802-1.204-1.183-1.86-.372-.64-.71-1.29-1.018-1.946.303-.657.646-1.313 1.013-1.954.38-.66.773-1.286 1.18-1.868.728-.064 1.466-.098 2.21-.098zm-3.635.254c-.24.377-.48.763-.704 1.16-.225.39-.435.782-.635 1.174-.265-.656-.49-1.31-.676-1.947.64-.15 1.315-.283 2.015-.386zm7.26 0c.695.103 1.365.23 2.006.387-.18.632-.405 1.282-.66 1.933-.2-.39-.41-.783-.64-1.174-.225-.392-.465-.774-.705-1.146zm3.063.675c.484.15.944.317 1.375.498 1.732.74 2.852 1.708 2.852 2.476-.005.768-1.125 1.74-2.857 2.475-.42.18-.88.342-1.355.493-.28-.958-.646-1.956-1.1-2.98.45-1.017.81-2.01 1.085-2.964zm-13.395.004c.278.96.645 1.957 1.1 2.98-.45 1.017-.812 2.01-1.086 2.964-.484-.15-.944-.318-1.37-.5-1.732-.737-2.852-1.706-2.852-2.474 0-.768 1.12-1.742 2.852-2.476.42-.18.88-.342 1.356-.494zm11.678 4.28c.265.657.49 1.312.676 1.948-.64.157-1.316.29-2.016.39.24-.375.48-.762.705-1.158.225-.39.435-.788.636-1.18zm-9.945.02c.2.392.41.783.64 1.175.23.39.465.772.705 1.143-.695-.102-1.365-.23-2.006-.386.18-.63.406-1.282.66-1.933zM17.92 16.32c.112.493.2.968.254 1.423.23 1.868-.054 3.32-.714 3.708-.147.09-.338.128-.563.128-1.012 0-2.514-.807-4.11-2.28.686-.72 1.37-1.536 2.02-2.44 1.107-.118 2.154-.3 3.113-.54zm-11.83.01c.96.234 2.006.415 3.107.532.66.905 1.345 1.727 2.035 2.446-1.595 1.483-3.092 2.295-4.11 2.295-.22-.005-.406-.05-.553-.132-.666-.38-.955-1.834-.73-3.703.054-.46.142-.944.25-1.438zm4.56.64c.44.02.89.034 1.345.034.46 0 .915-.01 1.36-.034-.44.572-.895 1.095-1.345 1.565-.455-.47-.91-.993-1.36-1.565z" /></svg>, url: "https://reactnative.dev/" },
        { name: "Next.js", icon: "N", logo: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><title>Next.js</title><path d="M18.665 21.978C16.758 23.255 14.465 24 12 24 5.377 24 0 18.623 0 12S5.377 0 12 0s12 5.377 12 12c0 3.583-1.574 6.801-4.067 9.001L9.219 7.2H7.2v9.596h1.615V9.251l9.85 12.727Zm-3.332-8.533 1.6 2.061V7.2h-1.6v6.245Z" /></svg>, url: "https://nextjs.org/" },
        { name: "Tailwind CSS", icon: "≈", logo: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><title>Tailwind CSS</title><path d="M12.001,4.8c-3.2,0-5.2,1.6-6,4.8c1.2-1.6,2.6-2.2,4.2-1.8c0.913,0.228,1.565,0.89,2.288,1.624 C13.666,10.618,15.027,12,18.001,12c3.2,0,5.2-1.6,6-4.8c-1.2,1.6-2.6,2.2-4.2,1.8c-0.913-0.228-1.565-0.89-2.288-1.624 C16.337,6.182,14.976,4.8,12.001,4.8z M6.001,12c-3.2,0-5.2,1.6-6,4.8c1.2-1.6,2.6-2.2,4.2-1.8c0.913,0.228,1.565,0.89,2.288,1.624 c1.177,1.194,2.538,2.576,5.512,2.576c3.2,0,5.2-1.6,6-4.8c-1.2,1.6-2.6,2.2-4.2,1.8c-0.913-0.228-1.565-0.89-2.288-1.624 C10.337,13.382,8.976,12,6.001,12z" /></svg>, url: "https://tailwindcss.com/" },
        { name: "shadcn/ui", icon: "//", logo: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><title>shadcn/ui</title><path d="M22.219 11.784 11.784 22.219c-.407.407-.407 1.068 0 1.476.407.407 1.068.407 1.476 0L23.695 13.26c.407-.408.407-1.069 0-1.476-.408-.407-1.069-.407-1.476 0ZM20.132.305.305 20.132c-.407.407-.407 1.068 0 1.476.408.407 1.069.407 1.476 0L21.608 1.781c.407-.407.407-1.068 0-1.476-.408-.407-1.069-.407-1.476 0Z" /></svg>, url: "https://ui.shadcn.com/" },
        { name: "Radix UI", icon: "⁘", logo: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><title>Radix UI</title><path d="M11.52 24a7.68 7.68 0 0 1-7.68-7.68 7.68 7.68 0 0 1 7.68-7.68V24Zm0-24v7.68H3.84V0h7.68Zm4.8 7.68a3.84 3.84 0 1 1 0-7.68 3.84 3.84 0 0 1 0 7.68Z" /></svg>, url: "https://www.radix-ui.com/" },
        { name: "Base UI", icon: "b", logo: <svg width="16" height="16" viewBox="0 0 17 24" fill="currentColor" aria-label="Base UI"><path d="M9.5 7.015A.477.477 0 0 0 9 7.5V23a8 8 0 0 0 .5-15.985ZM8 9.8V23c-4.418 0-8-3.94-8-8.8V1c4.418 0 8 3.94 8 8.8Z" /></svg>, url: "https://mui.com/base-ui/" },
        { name: "Motion", icon: "///", logo: <svg width="16" height="16" viewBox="0 0 1103 386" fill="currentColor"><path d="M416.473 0 198.54 385.66H0L170.17 84.522C196.549 37.842 262.377 0 317.203 0Zm486.875 96.415c0-53.249 44.444-96.415 99.27-96.415 54.826 0 99.27 43.166 99.27 96.415 0 53.248-44.444 96.415-99.27 96.415-54.826 0-99.27-43.167-99.27-96.415ZM453.699 0h198.54L434.306 385.66h-198.54Zm234.492 0h198.542L716.56 301.138c-26.378 46.68-92.207 84.522-147.032 84.522h-99.27Z" /></svg>, url: "https://framer.com/motion/" },
        { name: "Expo", icon: "▲", logo: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><title>Expo</title><path d="M0 20.084c.043.53.23 1.063.718 1.778.58.849 1.576 1.315 2.303.567.49-.505 5.794-9.776 8.35-13.29a.761.761 0 011.248 0c2.556 3.514 7.86 12.785 8.35 13.29.727.748 1.723.282 2.303-.567.57-.835.728-1.42.728-2.046 0-.426-8.26-15.798-9.092-17.078-.8-1.23-1.044-1.498-2.397-1.542h-1.032c-1.353.044-1.597.311-2.398 1.542C8.267 3.991.33 18.758 0 19.77Z" /></svg>, url: "https://expo.dev/" },
      ],
    },
    {
      id: "03",
      name: "Backend & Database",
      skills: [
        { name: "Node.js", icon: "⬢", logo: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><title>Node.js</title><path d="M11.998,24c-0.321,0-0.641-0.084-0.922-0.247l-2.936-1.737c-0.438-0.245-0.224-0.332-0.08-0.383 c0.585-0.203,0.703-0.25,1.328-0.604c0.065-0.037,0.151-0.023,0.218,0.017l2.256,1.339c0.082,0.045,0.197,0.045,0.272,0l8.795-5.076 c0.082-0.047,0.134-0.141,0.134-0.238V6.921c0-0.099-0.053-0.192-0.137-0.242l-8.791-5.072c-0.081-0.047-0.189-0.047-0.271,0 L3.075,6.68C2.99,6.729,2.936,6.825,2.936,6.921v10.15c0,0.097,0.054,0.189,0.139,0.235l2.409,1.392 c1.307,0.654,2.108-0.116,2.108-0.89V7.787c0-0.142,0.114-0.253,0.256-0.253h1.115c0.139,0,0.255,0.112,0.255,0.253v10.021 c0,1.745-0.95,2.745-2.604,2.745c-0.508,0-0.909,0-2.026-0.551L2.28,18.675c-0.57-0.329-0.922-0.945-0.922-1.604V6.921 c0-0.659,0.353-1.275,0.922-1.603l8.795-5.082c0.557-0.315,1.296-0.315,1.848,0l8.794,5.082c0.57,0.329,0.924,0.944,0.924,1.603 v10.15c0,0.659-0.354,1.273-0.924,1.604l-8.794,5.078C12.643,23.916,12.324,24,11.998,24z M19.099,13.993 c0-1.9-1.284-2.406-3.987-2.763c-2.731-0.361-3.009-0.548-3.009-1.187c0-0.528,0.235-1.233,2.258-1.233 c1.807,0,2.473,0.389,2.747,1.607c0.024,0.115,0.129,0.199,0.247,0.199h1.141c0.071,0,0.138-0.031,0.186-0.081 c0.048-0.054,0.074-0.123,0.067-0.196c-0.177-2.098-1.571-3.076-4.388-3.076c-2.508,0-4.004,1.058-4.004,2.833 c0,1.925,1.488,2.457,3.895,2.695c2.88,0.282,3.103,0.703,3.103,1.269c0,0.983-0.789,1.402-2.642,1.402 c-2.327,0-2.839-0.584-3.011-1.742c-0.02-0.124-0.126-0.215-0.253-0.215h-1.137c-0.141,0-0.254,0.112-0.254,0.253 c0,1.482,0.806,3.248,4.655,3.248C17.501,17.007,19.099,15.91,19.099,13.993z" /></svg>, url: "https://nodejs.org/" },
        { name: "Bun", icon: "🧅", logo: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><title>Bun</title><path d="M12 22.596c6.628 0 12-4.338 12-9.688 0-3.318-2.057-6.248-5.219-7.986-1.286-.715-2.297-1.357-3.139-1.89C14.058 2.025 13.08 1.404 12 1.404c-1.097 0-2.334.785-3.966 1.821a49.92 49.92 0 0 1-2.816 1.697C2.057 6.66 0 9.59 0 12.908c0 5.35 5.372 9.687 12 9.687v.001ZM10.599 4.715c.334-.759.503-1.58.498-2.409 0-.145.202-.187.23-.029.658 2.783-.902 4.162-2.057 4.624-.124.048-.199-.121-.103-.209a5.763 5.763 0 0 0 1.432-1.977Zm2.058-.102a5.82 5.82 0 0 0-.782-2.306v-.016c-.069-.123.086-.263.185-.172 1.962 2.111 1.307 4.067.556 5.051-.082.103-.23-.003-.189-.126a5.85 5.85 0 0 0 .23-2.431Zm1.776-.561a5.727 5.727 0 0 0-1.612-1.806v-.014c-.112-.085-.024-.274.114-.218 2.595 1.087 2.774 3.18 2.459 4.407a.116.116 0 0 1-.049.071.11.11 0 0 1-.153-.026.122.122 0 0 1-.022-.083 5.891 5.891 0 0 0-.737-2.331Zm-5.087.561c-.617.546-1.282.76-2.063 1-.117 0-.195-.078-.156-.181 1.752-.909 2.376-1.649 2.999-2.778 0 0 .155-.118.188.085 0 .304-.349 1.329-.968 1.874Zm4.945 11.237a2.957 2.957 0 0 1-.937 1.553c-.346.346-.8.565-1.286.62a2.178 2.178 0 0 1-1.327-.62 2.955 2.955 0 0 1-.925-1.553.244.244 0 0 1 .064-.198.234.234 0 0 1 .193-.069h3.965a.226.226 0 0 1 .19.07c.05.053.073.125.063.197Zm-5.458-2.176a1.862 1.862 0 0 1-2.384-.245 1.98 1.98 0 0 1-.233-2.447c.207-.319.503-.566.848-.713a1.84 1.84 0 0 1 1.092-.11c.366.075.703.261.967.531a1.98 1.98 0 0 1 .408 2.114 1.931 1.931 0 0 1-.698.869v.001Zm8.495.005a1.86 1.86 0 0 1-2.381-.253 1.964 1.964 0 0 1-.547-1.366c0-.384.11-.76.32-1.079.207-.319.503-.567.849-.713a1.844 1.844 0 0 1 1.093-.108c.367.076.704.262.968.534a1.98 1.98 0 0 1 .4 2.117 1.932 1.932 0 0 1-.702.868Z" /></svg>, url: "https://bun.sh/" },
        { name: "PostgreSQL", icon: "🐘", logo: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><title>PostgreSQL</title><path d="M23.5594 14.7228a.5269.5269 0 0 0-.0563-.1191c-.139-.2632-.4768-.3418-1.0074-.2321-1.6533.3411-2.2935.1312-2.5256-.0191 1.342-2.0482 2.445-4.522 3.0411-6.8297.2714-1.0507.7982-3.5237.1222-4.7316a1.5641 1.5641 0 0 0-.1509-.235C21.6931.9086 19.8007.0248 17.5099.0005c-1.4947-.0158-2.7705.3461-3.1161.4794a9.449 9.449 0 0 0-.5159-.0816 8.044 8.044 0 0 0-1.3114-.1278c-1.1822-.0184-2.2038.2642-3.0498.8406-.8573-.3211-4.7888-1.645-7.2219.0788C.9359 2.1526.3086 3.8733.4302 6.3043c.0409.818.5069 3.334 1.2423 5.7436.4598 1.5065.9387 2.7019 1.4334 3.582.553.9942 1.1259 1.5933 1.7143 1.7895.4474.1491 1.1327.1441 1.8581-.7279.8012-.9635 1.5903-1.8258 1.9446-2.2069.4351.2355.9064.3625 1.39.3772a.0569.0569 0 0 0 .0004.0041 11.0312 11.0312 0 0 0-.2472.3054c-.3389.4302-.4094.5197-1.5002.7443-.3102.064-1.1344.2339-1.1464.8115-.0025.1224.0329.2309.0919.3268.2269.4231.9216.6097 1.015.6331 1.3345.3335 2.5044.092 3.3714-.6787-.017 2.231.0775 4.4174.3454 5.0874.2212.5529.7618 1.9045 2.4692 1.9043.2505 0 .5263-.0291.8296-.0941 1.7819-.3821 2.5557-1.1696 2.855-2.9059.1503-.8707.4016-2.8753.5388-4.1012.0169-.0703.0357-.1207.057-.1362.0007-.0005.0697-.0471.4272.0307a.3673.3673 0 0 0 .0443.0068l.2539.0223.0149.001c.8468.0384 1.9114-.1426 2.5312-.4308.6438-.2988 1.8057-1.0323 1.5951-1.6698zM2.371 11.8765c-.7435-2.4358-1.1779-4.8851-1.2123-5.5719-.1086-2.1714.4171-3.6829 1.5623-4.4927 1.8367-1.2986 4.8398-.5408 6.108-.13-.0032.0032-.0066.0061-.0098.0094-2.0238 2.044-1.9758 5.536-1.9708 5.7495-.0002.0823.0066.1989.0162.3593.0348.5873.0996 1.6804-.0735 2.9184-.1609 1.1504.1937 2.2764.9728 3.0892.0806.0841.1648.1631.2518.2374-.3468.3714-1.1004 1.1926-1.9025 2.1576-.5677.6825-.9597.5517-1.0886.5087-.3919-.1307-.813-.5871-1.2381-1.3223-.4796-.839-.9635-2.0317-1.4155-3.5126zm6.0072 5.0871c-.1711-.0428-.3271-.1132-.4322-.1772.0889-.0394.2374-.0902.4833-.1409 1.2833-.2641 1.4815-.4506 1.9143-1.0002.0992-.126.2116-.2687.3673-.4426a.3549.3549 0 0 0 .0737-.1298c.1708-.1513.2724-.1099.4369-.0417.156.0646.3078.26.3695.4752.0291.1016.0619.2945-.0452.4444-.9043 1.2658-2.2216 1.2494-3.1676 1.0128zm2.094-3.988-.0525.141c-.133.3566-.2567.6881-.3334 1.003-.6674-.0021-1.3168-.2872-1.8105-.8024-.6279-.6551-.9131-1.5664-.7825-2.5004.1828-1.3079.1153-2.4468.079-3.0586-.005-.0857-.0095-.1607-.0122-.2199.2957-.2621 1.6659-.9962 2.6429-.7724.4459.1022.7176.4057.8305.928.5846 2.7038.0774 3.8307-.3302 4.7363-.084.1866-.1633.3629-.2311.5454zm7.3637 4.5725c-.0169.1768-.0358.376-.0618.5959l-.146.4383a.3547.3547 0 0 0-.0182.1077c-.0059.4747-.054.6489-.115.8693-.0634.2292-.1353.4891-.1794 1.0575-.11 1.4143-.8782 2.2267-2.4172 2.5565-1.5155.3251-1.7843-.4968-2.0212-1.2217a6.5824 6.5824 0 0 0-.0769-.2266c-.2154-.5858-.1911-1.4119-.1574-2.5551.0165-.5612-.0249-1.9013-.3302-2.6462.0044-.2932.0106-.5909.019-.8918a.3529.3529 0 0 0-.0153-.1126 1.4927 1.4927 0 0 0-.0439-.208c-.1226-.4283-.4213-.7866-.7797-.9351-.1424-.059-.4038-.1672-.7178-.0869.067-.276.1831-.5875.309-.9249l.0529-.142c.0595-.16.134-.3257.213-.5012.4265-.9476 1.0106-2.2453.3766-5.1772-.2374-1.0981-1.0304-1.6343-2.2324-1.5098-.7207.0746-1.3799.3654-1.7088.5321a5.6716 5.6716 0 0 0-.1958.1041c.0918-1.1064.4386-3.1741 1.7357-4.4823a4.0306 4.0306 0 0 1 .3033-.276.3532.3532 0 0 0 .1447-.0644c.7524-.5706 1.6945-.8506 2.802-.8325.4091.0067.8017.0339 1.1742.081 1.939.3544 3.2439 1.4468 4.0359 2.3827.8143.9623 1.2552 1.9315 1.4312 2.4543-1.3232-.1346-2.2234.1268-2.6797.779-.9926 1.4189.543 4.1729 1.2811 5.4964.1353.2426.2522.4522.2889.5413.2403.5825.5515.9713.7787 1.2552.0696.087.1372.1714.1885.245-.4008.1155-1.1208.3825-1.0552 1.717-.0123.1563-.0423.4469-.0834.8148-.0461.2077-.0702.4603-.0994.7662zm.8905-1.6211c-.0405-.8316.2691-.9185.5967-1.0105a2.8566 2.8566 0 0 0 .135-.0406 1.202 1.202 0 0 0 .1342.103c.5703.3765 1.5823.4213 3.0068.1344-.2016.1769-.5189.3994-.9533.6011-.4098.1903-1.0957.333-1.7473.3636-.7197.0336-1.0859-.0807-1.1721-.151zm.5695-9.2712c-.0059.3508-.0542.6692-.1054 1.0017-.055.3576-.112.7274-.1264 1.1762-.0142.4368.0404.8909.0932 1.3301.1066.887.216 1.8003-.2075 2.7014a3.5272 3.5272 0 0 1-.1876-.3856c-.0527-.1276-.1669-.3326-.3251-.6162-.6156-1.1041-2.0574-3.6896-1.3193-4.7446.3795-.5427 1.3408-.5661 2.1781-.463zm.2284 7.0137a12.3762 12.3762 0 0 0-.0853-.1074l-.0355-.0444c.7262-1.1995.5842-2.3862.4578-3.4385-.0519-.4318-.1009-.8396-.0885-1.2226.0129-.4061.0666-.7543.1185-1.0911.0639-.415.1288-.8443.1109-1.3505.0134-.0531.0188-.1158.0118-.1902-.0457-.4855-.5999-1.938-1.7294-3.253-.6076-.7073-1.4896-1.4972-2.6889-2.0395.5251-.1066 1.2328-.2035 2.0244-.1859 2.0515.0456 3.6746.8135 4.8242 2.2824a.908.908 0 0 1 .0667.1002c.7231 1.3556-.2762 6.2751-2.9867 10.5405zm-8.8166-6.1162c-.025.1794-.3089.4225-.6211.4225a.5821.5821 0 0 1-.0809-.0056c-.1873-.026-.3765-.144-.5059-.3156-.0458-.0605-.1203-.178-.1055-.2844.0055-.0401.0261-.0985.0925-.1488.1182-.0894.3518-.1226.6096-.0867.3163.0441.6426.1938.6113.4186zm7.9305-.4114c.0111.0792-.049.201-.1531.3102-.0683.0717-.212.1961-.4079.2232a.5456.5456 0 0 1-.075.0052c-.2935 0-.5414-.2344-.5607-.3717-.024-.1765.2641-.3106.5611-.352.297-.0414.6111.0088.6356.1851z" /></svg>, url: "https://www.postgresql.org/" },
        { name: "MongoDB", icon: "🍃", logo: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><title>MongoDB</title><path d="M17.193 9.555c-1.264-5.58-4.252-7.414-4.573-8.115-.28-.394-.53-.954-.735-1.44-.036.495-.055.685-.523 1.184-.723.566-4.438 3.682-4.74 10.02-.282 5.912 4.27 9.435 4.888 9.884l.07.05A73.49 73.49 0 0111.91 24h.481c.114-1.032.284-2.056.51-3.07.417-.296.604-.463.85-.693a11.342 11.342 0 003.639-8.464c.01-.814-.103-1.662-.197-2.218zm-5.336 8.195s0-8.291.275-8.29c.213 0 .49 10.695.49 10.695-.381-.045-.765-1.76-.765-2.405z" /></svg>, url: "https://www.mongodb.com/" },
        { name: "My SQL", icon: "SQL", logo: <svg width="16" height="16" viewBox="0 0 256 252" fill="currentColor"><path d="M236 194c-14 0-25 1-34 5-3 1-7 1-7 4l3 6c2 3 5 8 9 11l11 8 21 10 11 9 6 4-3-6-5-5c-5-7-11-13-18-18-6-3-18-9-20-15h-1l12-3 18-3 8-2v-2l-9-10c-8-8-18-15-28-22l-18-8c-2-1-6-2-7-4l-7-13-15-30-8-20c-18-30-38-48-68-65-6-4-14-5-22-7l-13-1-8-6C34 5 8-9 1 9c-5 11 7 22 11 28l9 13 3 9c3 8 5 17 9 24l6 10c2 2 4 3 5 6-3 4-3 9-4 13-7 20-4 44 5 59 2 4 9 14 18 10 8-3 6-13 8-22l1-4 8 14c5 9 14 18 22 24 4 3 8 8 13 10l-4-4-9-10c-8-10-14-21-20-32l-7-17-3-6c-3 4-7 7-9 12-3 7-3 17-4 26h-1c-6-1-8-7-10-12-5-12-6-32-1-46 1-4 6-15 4-19-1-3-4-5-6-7l-7-12-10-30-9-13c-3-5-7-8-10-14-1-2-2-5 0-7l2-2c2-2 9 0 11 1 6 3 12 5 17 9l8 6h4c6 1 12 0 17 2 9 3 18 7 25 12 23 14 42 35 54 59 3 4 3 8 5 12l12 26c4 8 7 16 12 23 3 4 14 6 18 8l12 4 18 12c2 2 11 7 12 10Z" /><path d="m58 43-7 1 6 7 4 9v-1c3-1 4-4 4-8l-2-4-5-4Z" /></svg>, url: "https://en.wikipedia.org/wiki/SQL" },
        { name: "Redis", icon: "⚡", logo: <svg width="16" height="16" preserveAspectRatio="xMidYMid" viewBox="0 0 256 220" fill="currentColor"><path d="M246 169c-13.7 7-84.5 36.2-99.5 44-15.1 7.9-23.5 7.8-35.4 2.1C99.2 209.4 24 179 10.3 172.5 3.6 169.3 0 166.5 0 164v-26s98-21.3 113.9-27c15.8-5.6 21.3-5.8 34.8-.9 13.4 5 94 19.5 107.3 24.3V160c0 2.5-3 5.3-10 9" /><path d="M246 143.2c-13.7 7.1-84.5 36.2-99.5 44-15.1 8-23.5 7.9-35.4 2.2-11.9-5.7-87.2-36.1-100.8-42.6-13.5-6.5-13.8-11-.5-16.2 13.4-5.2 88.2-34.6 104-40.3 16-5.6 21.4-5.8 34.9-1 13.4 5 83.8 33 97.1 37.9 13.3 4.9 13.8 8.9.2 16" /><path d="M246 127c-13.7 7.2-84.5 36.3-99.5 44.2-15.1 7.8-23.5 7.7-35.4 2-11.9-5.6-87.2-36-100.8-42.6-6.7-3.2-10.3-6-10.3-8.5V96.2s98-21.3 113.9-27c15.8-5.7 21.3-5.9 34.8-1 13.4 5 94 19.5 107.3 24.4V118c0 2.5-3 5.4-10 9" /><path d="M246 101.4c-13.7 7-84.5 36.2-99.5 44-15.1 7.9-23.5 7.8-35.4 2.1C99.2 141.8 24 111.4 10.3 105c-13.5-6.5-13.8-11-.5-16.1C23.2 83.5 98 54 113.8 48.5c16-5.7 21.4-6 34.9-1 13.4 5 83.8 33 97.1 37.8 13.3 5 13.8 9 .2 16" /><path d="M246 83.7c-13.7 7-84.5 36.2-99.5 44-15.1 7.9-23.5 7.8-35.4 2.1C99.2 124.1 24 93.7 10.3 87.2 3.6 84 0 81.2 0 78.7v-26s98-21.3 113.9-27c15.8-5.6 21.3-5.8 34.8-.9 13.4 5 94 19.5 107.3 24.4v25.5c0 2.5-3 5.3-10 9" /><path d="M246 58c-13.7 7-84.5 36.1-99.5 44-15.1 7.9-23.5 7.8-35.4 2C99.2 98.5 24 68 10.3 61.6c-13.5-6.5-13.8-11-.5-16.2C23.2 40.1 98 10.7 113.8 5c16-5.6 21.4-5.8 34.9-.9 13.4 5 83.8 33 97.1 37.8 13.3 4.9 13.8 9 .2 16" /><path d="m159.3 32.8-22 2.2-5 11.9-8-13.2L99 31.4l19-6.9-5.8-10.5 17.8 7 16.7-5.5-4.5 10.9 17 6.4M131 90.3l-41-17 58.8-9.1-17.8 26M74 39.3c17.5 0 31.5 5.5 31.5 12.2 0 6.8-14 12.2-31.4 12.2s-31.5-5.4-31.5-12.2c0-6.7 14.1-12.2 31.5-12.2" /><path d="M185.3 36 220 49.8l-34.8 13.7V36" /><path d="M146.8 51.2 185.3 36v27.5l-3.8 1.5-34.7-13.8" /></svg>, url: "https://redis.io/" },
        { name: "nginx", icon: "N", logo: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><title>NGINX</title><path d="M12 0L1.605 6v12L12 24l10.395-6V6L12 0zm6 16.59c0 .705-.646 1.29-1.529 1.29-.631 0-1.351-.255-1.801-.81l-6-7.141v6.66c0 .721-.57 1.29-1.274 1.29H7.32c-.721 0-1.29-.6-1.29-1.29V7.41c0-.705.63-1.29 1.5-1.29.646 0 1.38.255 1.83.81l5.97 7.141V7.41c0-.721.6-1.29 1.29-1.29h.075c.72 0 1.29.6 1.29 1.29v9.18H18z" /></svg>, url: "https://nginx.org/" },
      ],
    },
    {
      id: "04",
      name: "Workflow & AI",
      skills: [
        { name: "Cursor", icon: "✦", logo: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><title>Cursor</title><path d="M11.503.131 1.891 5.678a.84.84 0 0 0-.42.726v11.188c0 .3.162.575.42.724l9.609 5.55a1 1 0 0 0 .998 0l9.61-5.55a.84.84 0 0 0 .42-.724V6.404a.84.84 0 0 0-.42-.726L12.497.131a1.01 1.01 0 0 0-.996 0M2.657 6.338h18.55c.263 0 .43.287.297.515L12.23 22.918c-.062.107-.229.064-.229-.06V12.335a.59.59 0 0 0-.295-.51l-9.11-5.257c-.109-.063-.064-.23.061-.23" /></svg>, url: "https://cursor.sh/" },
        { name: "Claude", icon: "✳", logo: <svg width="16" height="16" viewBox="0 0 256 257" fill="currentColor"><path d="m50.228 170.321 50.357-28.257.843-2.463-.843-1.361h-2.462l-8.426-.518-28.775-.778-24.952-1.037-24.175-1.296-6.092-1.297L0 125.796l.583-3.759 5.12-3.434 7.324.648 16.202 1.101 24.304 1.685 17.629 1.037 26.118 2.722h4.148l.583-1.685-1.426-1.037-1.101-1.037-25.147-17.045-27.22-18.017-14.258-10.37-7.713-5.25-3.888-4.925-1.685-10.758 7-7.713 9.397.649 2.398.648 9.527 7.323 20.35 15.75L94.817 91.9l3.889 3.24 1.555-1.102.195-.777-1.75-2.917-14.453-26.118-15.425-26.572-6.87-11.018-1.814-6.61c-.648-2.723-1.102-4.991-1.102-7.778l7.972-10.823L71.42 0 82.05 1.426l4.472 3.888 6.61 15.101 10.694 23.786 16.591 32.34 4.861 9.592 2.592 8.879.973 2.722h1.685v-1.556l1.36-18.211 2.528-22.36 2.463-28.776.843-8.1 4.018-9.722 7.971-5.25 6.222 2.981 5.12 7.324-.713 4.73-3.046 19.768-5.962 30.98-3.889 20.739h2.268l2.593-2.593 10.499-13.934 17.628-22.036 7.778-8.749 9.073-9.657 5.833-4.601h11.018l8.1 12.055-3.628 12.443-11.342 14.388-9.398 12.184-13.48 18.147-8.426 14.518.778 1.166 2.01-.194 30.46-6.481 16.462-2.982 19.637-3.37 8.88 4.148.971 4.213-3.5 8.62-20.998 5.184-24.628 4.926-36.682 8.685-.454.324.519.648 16.526 1.555 7.065.389h17.304l32.21 2.398 8.426 5.574 5.055 6.805-.843 5.184-12.962 6.611-17.498-4.148-40.83-9.721-14-3.5h-1.944v1.167l11.666 11.406 21.387 19.314 26.767 24.887 1.36 6.157-3.434 4.86-3.63-.518-23.526-17.693-9.073-7.972-20.545-17.304h-1.36v1.814l4.73 6.935 25.017 37.59 1.296 11.536-1.814 3.76-6.481 2.268-7.13-1.297-14.647-20.544-15.1-23.138-12.185-20.739-1.49.843-7.194 77.448-3.37 3.953-7.778 2.981-6.48-4.925-3.436-7.972 3.435-15.749 4.148-20.544 3.37-16.333 3.046-20.285 1.815-6.74-.13-.454-1.49.194-15.295 20.999-23.267 31.433-18.406 19.702-4.407 1.75-7.648-3.954.713-7.064 4.277-6.286 25.47-32.405 15.36-20.092 9.917-11.6-.065-1.686h-.583L44.07 198.125l-12.055 1.555-5.185-4.86.648-7.972 2.463-2.593 20.35-13.999-.064.065Z" /></svg>, url: "https://claude.ai/" },
        { name: "Gemini", icon: "✦", logo: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><title>Google Gemini</title><path d="M11.04 19.32Q12 21.51 12 24q0-2.49.93-4.68.96-2.19 2.58-3.81t3.81-2.55Q21.51 12 24 12q-2.49 0-4.68-.93a12.3 12.3 0 0 1-3.81-2.58 12.3 12.3 0 0 1-2.58-3.81Q12 2.49 12 0q0 2.49-.96 4.68-.93 2.19-2.55 3.81a12.3 12.3 0 0 1-3.81 2.58Q2.49 12 0 12q2.49 0 4.68.96 2.19.93 3.81 2.55t2.55 3.81" /></svg>, url: "https://gemini.google.com/" },
        { name: "ChatGPT", icon: "❖", logo: <svg width="16" height="16" preserveAspectRatio="xMidYMid" viewBox="0 0 256 260" fill="currentColor"><path d="M239.184 106.203a64.716 64.716 0 0 0-5.576-53.103C219.452 28.459 191 15.784 163.213 21.74A65.586 65.586 0 0 0 52.096 45.22a64.716 64.716 0 0 0-43.23 31.36c-14.31 24.602-11.061 55.634 8.033 76.74a64.665 64.665 0 0 0 5.525 53.102c14.174 24.65 42.644 37.324 70.446 31.36a64.72 64.72 0 0 0 48.754 21.744c28.481.025 53.714-18.361 62.414-45.481a64.767 64.767 0 0 0 43.229-31.36c14.137-24.558 10.875-55.423-8.083-76.483Zm-97.56 136.338a48.397 48.397 0 0 1-31.105-11.255l1.535-.87 51.67-29.825a8.595 8.595 0 0 0 4.247-7.367v-72.85l21.845 12.636c.218.111.37.32.409.563v60.367c-.056 26.818-21.783 48.545-48.601 48.601Zm-104.466-44.61a48.345 48.345 0 0 1-5.781-32.589l1.534.921 51.722 29.826a8.339 8.339 0 0 0 8.441 0l63.181-36.425v25.221a.87.87 0 0 1-.358.665l-52.335 30.184c-23.257 13.398-52.97 5.431-66.404-17.803ZM23.549 85.38a48.499 48.499 0 0 1 25.58-21.333v61.39a8.288 8.288 0 0 0 4.195 7.316l62.874 36.272-21.845 12.636a.819.819 0 0 1-.767 0L41.353 151.53c-23.211-13.454-31.171-43.144-17.804-66.405v.256Zm179.466 41.695-63.08-36.63L161.73 77.86a.819.819 0 0 1 .768 0l52.233 30.184a48.6 48.6 0 0 1-7.316 87.635v-61.391a8.544 8.544 0 0 0-4.4-7.213Zm21.742-32.69-1.535-.922-51.619-30.081a8.39 8.39 0 0 0-8.492 0L99.98 99.808V74.587a.716.716 0 0 1 .307-.665l52.233-30.133a48.652 48.652 0 0 1 72.236 50.391v.205ZM88.061 139.097l-21.845-12.585a.87.87 0 0 1-.41-.614V65.685a48.652 48.652 0 0 1 79.757-37.346l-1.535.87-51.67 29.825a8.595 8.595 0 0 0-4.246 7.367l-.051 72.697Zm11.868-25.58 28.138-16.217 28.188 16.218v32.434l-28.086 16.218-28.188-16.218-.052-32.434Z" /></svg>, url: "https://chat.openai.com/" },
        { name: "Git", icon: "⎇", logo: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><title>Git</title><path d="M13.09 23.549a1.54 1.54 0 0 1-2.18 0L.451 13.089a1.54 1.54 0 0 1 0-2.179l7.191-7.19 2.733 2.733a1.85 1.85 0 0 0 .964 2.326v6.66a1.849 1.849 0 1 0 1.54 0V8.957l2.508 2.508a1.85 1.85 0 1 0 1.09-1.09l-2.634-2.634a1.85 1.85 0 0 0-2.378-2.377L8.73 2.63 10.91.451a1.54 1.54 0 0 1 2.179 0l10.459 10.46a1.54 1.54 0 0 1 0 2.179z" /></svg>, url: "https://git-scm.com/" },
        { name: "GitHub", icon: "🐙", logo: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><title>GitHub</title><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" /></svg>, url: "https://github.com/" },
        { name: "Docker", icon: "🐳", logo: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><title>Docker</title><path d="M13.983 11.078h2.119a.186.186 0 00.186-.185V9.006a.186.186 0 00-.186-.186h-2.119a.185.185 0 00-.185.185v1.888c0 .102.083.185.185.185m-2.954-5.43h2.118a.186.186 0 00.186-.186V3.574a.186.186 0 00-.186-.185h-2.118a.185.185 0 00-.185.185v1.888c0 .102.082.185.185.185m0 2.716h2.118a.187.187 0 00.186-.186V6.29a.186.186 0 00-.186-.185h-2.118a.185.185 0 00-.185.185v1.887c0 .102.082.185.185.186m-2.93 0h2.12a.186.186 0 00.184-.186V6.29a.185.185 0 00-.185-.185H8.1a.185.185 0 00-.185.185v1.887c0 .102.083.185.185.186m-2.964 0h2.119a.186.186 0 00.185-.186V6.29a.185.185 0 00-.185-.185H5.136a.186.186 0 00-.186.185v1.887c0 .102.084.185.186.186m5.893 2.715h2.118a.186.186 0 00.186-.185V9.006a.186.186 0 00-.186-.186h-2.118a.185.185 0 00-.185.185v1.888c0 .102.082.185.185.185m-2.93 0h2.12a.185.185 0 00.184-.185V9.006a.185.185 0 00-.184-.186h-2.12a.185.185 0 00-.184.185v1.888c0 .102.083.185.185.185m-2.964 0h2.119a.185.185 0 00.185-.185V9.006a.185.185 0 00-.184-.186h-2.12a.186.186 0 00-.186.186v1.887c0 .102.084.185.186.185m-2.92 0h2.12a.185.185 0 00.184-.185V9.006a.185.185 0 00-.184-.186h-2.12a.185.185 0 00-.184.185v1.888c0 .102.082.185.185.185M23.763 9.89c-.065-.051-.672-.51-1.954-.51-.338.001-.676.03-1.01.087-.248-1.7-1.653-2.53-1.716-2.566l-.344-.199-.226.327c-.284.438-.49.922-.612 1.43-.23.97-.09 1.882.403 2.661-.595.332-1.55.413-1.744.42H.751a.751.751 0 00-.75.748 11.376 11.376 0 00.692 4.062c.545 1.428 1.355 2.48 2.41 3.124 1.18.723 3.1 1.137 5.275 1.137.983.003 1.963-.086 2.93-.266a12.248 12.248 0 003.823-1.389c.98-.567 1.86-1.288 2.61-2.136 1.252-1.418 1.998-2.997 2.553-4.4h.221c1.372 0 2.215-.549 2.68-1.009.309-.293.55-.65.707-1.046l.098-.288Z" /></svg>, url: "https://www.docker.com/" },
        { name: "Vercel", icon: "▲", logo: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><title>Vercel</title><path d="m12 1.608 12 20.784H0Z" /></svg>, url: "https://vercel.com/" },
      ],
    },
    {
      id: "05",
      name: "IoT & Hardware",
      skills: [
        { name: "Arduino", icon: "♾", logo: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><title>Arduino</title><path d="M18.087 6.146c-.3 0-.607.017-.907.069-2.532.367-4.23 2.239-5.18 3.674-.95-1.435-2.648-3.307-5.18-3.674a6.49 6.49 0 0 0-.907-.069C2.648 6.146 0 8.77 0 12s2.656 5.854 5.913 5.854c.3 0 .607-.017.916-.069 2.531-.376 4.23-2.247 5.18-3.683.949 1.436 2.647 3.307 5.18 3.683.299.043.607.069.915.069C21.344 17.854 24 15.23 24 12s-2.656-5.854-5.913-5.854zM6.53 15.734a3.837 3.837 0 0 1-.625.043c-2.148 0-3.889-1.7-3.889-3.777 0-2.085 1.749-3.777 3.898-3.777.208 0 .416.017.624.043 2.39.35 3.847 2.768 4.347 3.734-.508.974-1.974 3.384-4.355 3.734zm11.558.043c-.208 0-.416-.017-.624-.043-2.39-.35-3.856-2.768-4.347-3.734.491-.966 1.957-3.384 4.347-3.734.208-.026.416-.043.624-.043 2.149 0 3.89 1.7 3.89 3.777 0 2.085-1.75 3.777-3.89 3.777zm1.65-4.404v1.134h-1.205v1.182h-1.156v-1.182H16.17v-1.134h1.206V10.19h1.156v1.183h1.206zM4.246 12.498H7.82v-1.125H4.245v1.125z" /></svg>, url: "https://www.arduino.cc/" },
        { name: "ESP32", icon: "📻", logo: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><title>Espressif</title><path d="M12.926 19.324a7.6 7.6 0 00-2.983-6.754 7.44 7.44 0 00-3.828-1.554.697.697 0 01-.606-.731.674.674 0 01.743-.617 8.97 8.97 0 018 9.805 7.828 7.828 0 01-.298 1.542l1.989.56a11.039 11.039 0 001.714-.651 12.159 12.159 0 00.217-2.343A12.57 12.57 0 007.212 6.171a5.53 5.53 0 00-2 0 4.354 4.354 0 00-2.16 1.337 4.274 4.274 0 001.909 6.856 9.896 9.896 0 001.074.195 4.011 4.011 0 013.337 3.954 3.965 3.965 0 01-.64 2.16l1.371.88a10.182 10.182 0 002.057.342 7.52 7.52 0 00.754-2.628m.16 4.73A13.073 13.073 0 01.001 10.983 12.982 12.982 0 013.83 1.737l.743.697a12.067 12.067 0 000 17.141 12.067 12.067 0 0017.141 0l.697.697a12.97 12.97 0 01-9.336 3.726M24 10.993A10.993 10.993 0 0012.949 0c-.389 0-.766 0-1.143.057l-.252.732a18.912 18.912 0 0111.588 11.576l.731-.263c0-.366.069-.732.069-1.143m-1.269 5.165A17.53 17.53 0 007.818 1.27a11.119 11.119 0 00-2.457 1.77v1.635A13.919 13.919 0 0119.268 18.57h1.634a11.713 11.713 0 001.771-2.446M7.92 17.884a1.691 1.691 0 11-1.69-1.691 1.691 1.691 0 011.69 1.691" /></svg>, url: "https://www.espressif.com/en/products/socs/esp32" },
        { name: "Raspberry Pi", icon: "", logo: <svg viewBox="0 0 274.072 350" ><path d="M74.19.005c-1.77.055-3.676.708-5.838 2.415C63.057.377 57.922-.332 53.33 3.826c-7.091-.919-9.395.978-11.141 3.194-1.557-.032-11.648-1.6-16.275 5.303-11.629-1.376-15.305 6.841-11.141 14.502-2.375 3.677-4.836 7.309.718 14.319-1.965 3.904-.747 8.139 3.882 13.265-1.222 5.488 1.18 9.36 5.486 12.378-.806 7.51 6.887 11.876 9.184 13.433.882 4.376 2.72 8.505 11.507 10.789 1.449 6.521 6.73 7.648 11.844 9.017-16.901 9.824-31.396 22.75-31.297 54.466l-2.476 4.417c-19.379 11.785-36.815 49.664-9.55 80.453 1.781 9.637 4.768 16.56 7.427 24.221 3.978 30.873 29.937 45.328 36.783 47.037C68.315 318.26 79 325.512 93.46 330.591c13.631 14.06 28.399 19.417 43.247 19.408.218 0 .439.003.657 0 14.849.009 29.616-5.349 43.248-19.408 14.459-5.079 25.146-12.331 35.179-19.974 6.847-1.709 32.806-16.164 36.783-47.037 2.659-7.661 5.646-14.584 7.427-24.221 27.265-30.791 9.83-68.672-9.551-80.458l-2.479-4.416c.098-31.713-14.396-44.64-31.297-54.466 5.113-1.369 10.395-2.495 11.843-9.017 8.786-2.284 10.626-6.413 11.507-10.789 2.297-1.556 9.99-5.922 9.185-13.433 4.306-3.018 6.708-6.89 5.485-12.378 4.629-5.125 5.848-9.36 3.883-13.265 5.555-7.006 3.09-10.639.719-14.316 4.161-7.662.488-15.878-11.145-14.502-4.627-6.903-14.715-5.335-16.275-5.303-1.746-2.215-4.049-4.113-11.139-3.194-4.593-4.157-9.727-3.448-15.023-1.406-6.289-4.962-10.45-.984-15.203.52-7.614-2.488-9.355.92-13.096 2.308-8.304-1.754-10.827 2.065-14.808 6.098l-4.63-.092c-12.524 7.381-18.746 22.41-20.952 30.135-2.207-7.727-8.414-22.756-20.936-30.135l-4.63.092c-3.986-4.032-6.509-7.852-14.813-6.098C92.907 3.858 91.17.45 83.552 2.938c-3.12-.987-5.989-3.039-9.368-2.934l.006.001z" /><path fill="currentColor" fillRule="evenodd" d="M177.65 253.658v-.391c-.119-20.27-18.029-36.609-40.01-36.5-21.979.101-39.709 16.621-39.59 36.891v.39c.11 20.271 18.03 36.61 40.01 36.5 21.981-.1 39.701-16.62 39.59-36.89zm-62.83-104.84c-16.489-10.811-40.26-3.83-53.079 15.57-12.83 19.41-9.86 43.9 6.64 54.7 16.49 10.811 40.25 3.84 53.08-15.57 12.82-19.411 9.85-43.9-6.641-54.7zm44.511-1.961c-16.49 10.811-19.47 35.301-6.64 54.702 12.819 19.41 36.59 26.379 53.08 15.58 16.489-10.811 19.459-35.301 6.64-54.702-12.83-19.41-36.591-26.379-53.08-15.58zM32.392 166.478c-29.54 16.87-24.41 54.411-8.471 67.23 14.49 6.431 26.28-72 8.471-67.23zm205.769-.98c-17.81-4.77-6.011 73.67 8.47 67.231 15.939-12.811 21.07-50.361-8.47-67.231zm-60.5-58.4c-11.32 1.9 54.25 59.16 55.26 46.38 1.04-33.32-24.53-51.57-55.26-46.38zm-84.9-.98c-30.729-5.19-56.289 13.069-55.26 46.39 1.01 12.769 66.58-44.49 55.26-46.39zm44.139-7.77c-18.34-.48-35.939 13.61-35.979 21.78-.05 9.931 14.5 20.101 36.11 20.351 22.06.16 36.14-8.131 36.21-18.381.079-11.61-20.07-23.931-36.341-23.75zm1.121 203.6c-15.891-.39-40.261 6.37-39.961 15.03-.25 5.91 19.131 22.959 38.9 22.109 19.09.33 38.811-16.699 38.55-24.23-.039-7.759-21.499-13.599-37.489-12.909zm-59.06-45.969c-13.061-15.16-30.029-24.201-41.02-17.51-7.351 5.59-8.69 24.619 1.77 43.319 15.51 22.29 37.34 24.521 46.33 19.101 9.5-7.101 4.311-31.201-7.08-44.91zm115.84-4.361c-12.32 14.43-19.17 40.75-10.189 49.22 8.59 6.59 31.649 5.67 48.689-17.97 12.37-15.88 8.221-42.39 1.16-49.431-10.5-8.119-25.561 2.271-39.66 18.181z" clipRule="evenodd" /><path fill="currentColor" fillRule="evenodd" d="M49.247 32.48c25.851 8.78 49.17 20.491 68.71 36.6 22.939-10.85 7.12-38.21-4.07-49.07-.57 2.87-1.209 4.68-1.949 5.22-3.641-3.97-6.621-8.03-11.311-11.85-.02 2.24 1.11 4.68-1.68 6.46-2.52-3.44-5.92-6.51-10.44-9.11 2.181 3.81.38 4.96-.79 6.54-3.449-3-6.729-6.04-13.09-8.4 1.74 2.15 4.17 4.25 1.59 6.72-3.55-2.25-7.119-4.5-15.56-6.1 1.899 2.15 5.84 4.3 3.45 6.46-4.461-1.73-9.391-2.99-14.851-3.72 2.61 2.19 4.79 4.32 2.65 6.01-4.771-1.49-11.34-3.49-17.77-1.76l4.07 4.15c.45.56-9.52.43-16.09.53 2.4 3.39 4.84 6.65 6.27 12.47-.65.67-3.91.29-6.98 0 3.15 6.73 8.62 8.43 9.9 11.31-1.93 1.48-4.6 1.1-7.52.09 2.27 4.75 7.03 8 10.79 11.85-.95.681-2.61 1.091-6.54.62 3.47 3.74 7.67 7.17 12.64 10.25-.88 1.04-3.91.99-6.72 1.061 4.51 4.479 10.3 6.799 15.74 9.729-2.71 1.88-4.65 1.44-6.72 1.41 3.839 3.21 10.38 4.88 16.44 6.81-1.149 1.82-2.3 2.32-4.771 2.83 6.42 3.61 15.621 1.96 18.211 3.801-.62 1.81-2.391 2.989-4.51 3.979 10.34.61 38.609-.38 44.029-22.101C101.796 63.46 82.476 49.61 49.247 32.48zm176.309 0c-33.219 17.13-52.539 30.98-63.119 42.79 5.42 21.721 33.689 22.711 44.029 22.101-2.119-.99-3.889-2.17-4.51-3.979 2.59-1.841 11.791-.19 18.211-3.801-2.471-.51-3.621-1.01-4.771-2.83 6.061-1.93 12.602-3.6 16.441-6.81-2.07.03-4.01.47-6.721-1.41 5.439-2.931 11.23-5.25 15.74-9.729-2.811-.07-5.84-.021-6.721-1.061 4.971-3.08 9.17-6.51 12.641-10.25-3.93.471-5.59.061-6.539-.62 3.76-3.851 8.52-7.1 10.789-11.85-2.92 1.01-5.59 1.39-7.52-.09 1.279-2.88 6.75-4.58 9.9-11.31-3.07.29-6.33.67-6.98 0 1.43-5.82 3.879-9.09 6.279-12.47-6.58-.1-16.549.03-16.1-.53l4.07-4.16c-6.42-1.73-13 .28-17.77 1.77-2.141-1.69.039-3.83 2.648-6.01-5.459.73-10.389 1.98-14.85 3.71-2.379-2.15 1.551-4.3 3.451-6.45-8.441 1.6-12.012 3.85-15.561 6.1-2.58-2.47-.15-4.57 1.59-6.72-6.359 2.36-9.641 5.4-13.09 8.4-1.17-1.58-2.971-2.74-.791-6.54-4.52 2.6-7.92 5.67-10.43 9.1-2.799-1.78-1.67-4.21-1.68-6.45-4.699 3.82-7.68 7.88-11.32 11.85-.73-.54-1.379-2.35-1.949-5.22-11.189 10.86-27.01 38.221-4.061 49.07 19.524-16.11 42.844-27.821 68.694-36.601z" clipRule="evenodd" /></svg> }
      ],
    },
    {
      id: "06",
      name: "Analytics",
      skills: [
        { name: "OpenPanel", icon: "OI", logo: <svg width="16" height="16" viewBox="0 0 61 35" fill="currentColor"><rect x="34.0269" y="0.368164" width="10.3474" height="34.2258" rx="5.17372"></rect><rect x="49.9458" y="0.368164" width="10.3474" height="17.5109" rx="5.17372"></rect><path fillRule="evenodd" clipRule="evenodd" d="M14.212 0C6.36293 0 0 6.36293 0 14.212V20.02C0 27.8691 6.36293 34.232 14.212 34.232C22.0611 34.232 28.424 27.8691 28.424 20.02V14.212C28.424 6.36293 22.0611 0 14.212 0ZM14.2379 8.35999C11.3805 8.35999 9.06419 10.6763 9.06419 13.5337V20.6971C9.06419 23.5545 11.3805 25.8708 14.2379 25.8708C17.0953 25.8708 19.4116 23.5545 19.4116 20.6971V13.5337C19.4116 10.6763 17.0953 8.35999 14.2379 8.35999Z"></path></svg>, url: "https://openpanel.dev/" },
        { name: "PostHog", icon: "🦔", logo: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><title>PostHog</title><path d="M9.854 14.5 5 9.647.854 5.5A.5.5 0 0 0 0 5.854V8.44a.5.5 0 0 0 .146.353L5 13.647l.147.146L9.854 18.5l.146.147v-.049c.065.03.134.049.207.049h2.586a.5.5 0 0 0 .353-.854L9.854 14.5zm0-5-4-4a.487.487 0 0 0-.409-.144.515.515 0 0 0-.356.21.493.493 0 0 0-.089.288V8.44a.5.5 0 0 0 .147.353l9 9a.5.5 0 0 0 .853-.354v-2.585a.5.5 0 0 0-.146-.354l-5-5zm1-4a.5.5 0 0 0-.854.354V8.44a.5.5 0 0 0 .147.353l4 4a.5.5 0 0 0 .853-.354V9.854a.5.5 0 0 0-.146-.354l-4-4zm12.647 11.515a3.863 3.863 0 0 1-2.232-1.1l-4.708-4.707a.5.5 0 0 0-.854.354v6.585a.5.5 0 0 0 .5.5H23.5a.5.5 0 0 0 .5-.5v-.6c0-.276-.225-.497-.499-.532zm-5.394.032a.8.8 0 1 1 0-1.6.8.8 0 0 1 0 1.6zM.854 15.5a.5.5 0 0 0-.854.354v2.293a.5.5 0 0 0 .5.5h2.293c.222 0 .39-.135.462-.309a.493.493 0 0 0-.109-.545L.854 15.501zM5 14.647.854 10.5a.5.5 0 0 0-.854.353v2.586a.5.5 0 0 0 .146.353L4.854 18.5l.146.147h2.793a.5.5 0 0 0 .353-.854L5 14.647z" /></svg>, url: "https://posthog.com/" },
      ],
    },
    {
      id: "07",
      name: "Design",
      skills: [
        { name: "Figma", icon: "❖", logo: <svg width="16" height="16" viewBox="0 0 54 80" fill="currentColor"><g clipPath="url(#figma__clip0_912_3)"><path d="M13.3333 80.0002C20.6933 80.0002 26.6667 74.0268 26.6667 66.6668V53.3335H13.3333C5.97333 53.3335 0 59.3068 0 66.6668C0 74.0268 5.97333 80.0002 13.3333 80.0002Z" /><path d="M0 39.9998C0 32.6398 5.97333 26.6665 13.3333 26.6665H26.6667V53.3332H13.3333C5.97333 53.3332 0 47.3598 0 39.9998Z" /><path d="M0 13.3333C0 5.97333 5.97333 0 13.3333 0H26.6667V26.6667H13.3333C5.97333 26.6667 0 20.6933 0 13.3333Z" /><path d="M26.6667 0H40.0001C47.3601 0 53.3334 5.97333 53.3334 13.3333C53.3334 20.6933 47.3601 26.6667 40.0001 26.6667H26.6667V0Z" /><path d="M53.3334 39.9998C53.3334 47.3598 47.3601 53.3332 40.0001 53.3332C32.6401 53.3332 26.6667 47.3598 26.6667 39.9998C26.6667 32.6398 32.6401 26.6665 40.0001 26.6665C47.3601 26.6665 53.3334 32.6398 53.3334 39.9998Z" /></g><defs><clipPath id="figma__clip0_912_3"><rect width="53.3333" height="80" /></clipPath></defs></svg>, url: "https://www.figma.com/" },
        { name: "Paper", icon: "🗏", logo: <svg width="16" height="16" viewBox="0 0 39 39" fill="currentColor"><path d="M39 24H24V6H6V24H24V39H0V6H6V0H39V24Z" /></svg>, url: "https://paper.design/" },
      ],
    },
  ];
  return (
    <CadDraftBox
      id="skills"
      trigger="view"
      strokeDuration={1.45}
      style={{
        fontFamily: "var(--font-geist-mono)",
        fontSize: "12px",
        marginTop: "24px",
      }}
    >
      <CadDimensionLabel />


      {/* Header Bar */}
      <div
        style={{
          alignItems: "center",
          backgroundColor: "var(--line-fill-accent)",
          borderBottom: "1px solid var(--line-stroke-accent)",
          color: "var(--nav-link-hover)",
          display: "flex",
          fontSize: "11px",
          justifyContent: "space-between",
          letterSpacing: "0.1em",
          padding: "10px 14px",
        }}
      >
        <div style={{ alignItems: "center", display: "flex", gap: "8px" }}>
          <span style={{ backgroundColor: "#22c55e", borderRadius: "50%", display: "inline-block", height: "6px", width: "6px" }} />
          <span>SPEC_DATA // TECH_STACK_MATRIX</span>
        </div>
        <span>TOTAL: 36_ENGINEERING_TOOLS</span>
      </div>

      {/* Category Rows */}
      <div style={{ display: "flex", flexDirection: "column" }}>
        {stackCategories.map((cat, index) => (
          <div
            key={cat.id}
            className={clsx('grid', 'grid-cols-1', 'md:grid-cols-[200px_1fr]')}
            style={{
              borderBottom: index === stackCategories.length - 1 ? "none" : "1px solid var(--line-stroke)",
            }}
          >
            {/* Category Header */}
            <div
              style={{
                alignItems: "center",
                backgroundColor: "var(--line-fill)",
                borderRight: "1px dashed var(--line-stroke)",
                display: "flex",
                fontSize: "11px",
                gap: "8px",
                padding: "14px 16px",
              }}
            >
              <span style={{ color: "var(--nav-link)", fontSize: "9px" }}>{cat.id} {"//"}</span>
              <span style={{ color: "var(--foreground)", fontWeight: 600 }}>{cat.name}</span>
            </div>

            {/* Chips Container */}
            <div
              style={{
                alignItems: "center",
                backgroundColor: "var(--background)",
                display: "flex",
                flexWrap: "wrap",
                gap: "8px",
                padding: "12px 16px",
              }}
            >
              {cat.skills.map((skill) => (
                <a
                  href={skill.url || "#"}
                  target={skill.url && skill.url !== "#" ? "_blank" : undefined}
                  rel={skill.url && skill.url !== "#" ? "noopener noreferrer" : undefined}
                  key={skill.name}
                  style={{
                    alignItems: "center",
                    backgroundColor: "var(--line-fill)",
                    border: "1px solid var(--line-stroke-accent)",
                    borderRadius: "4px",
                    color: "var(--foreground)",
                    cursor: skill.url && skill.url !== "#" ? "pointer" : "default",
                    display: "inline-flex",
                    fontSize: "12px",
                    fontWeight: 500,
                    gap: "6px",
                    padding: "5px 11px",
                    textDecoration: "none",
                    transition: "all 0.2s ease",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = "var(--foreground)";
                    e.currentTarget.style.backgroundColor = "var(--line-fill-accent)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = "var(--line-stroke-accent)";
                    e.currentTarget.style.backgroundColor = "var(--line-fill)";
                  }}
                >
                  {skill.logo ? (
                    <div style={{ alignItems: "center", display: "flex", height: "16px", justifyContent: "center", width: "16px" }}>
                      {skill.logo}
                    </div>
                  ) : (
                    <span
                      style={{
                        backgroundColor: "var(--background)",
                        border: "1px solid var(--line-stroke)",
                        borderRadius: "2px",
                        fontSize: "9px",
                        fontWeight: 700,
                        opacity: 0.8,
                        padding: "1px 4px",
                      }}
                    >
                      {skill.icon}
                    </span>
                  )}
                  <span>{skill.name}</span>
                </a>
              ))}
            </div>
          </div>
        ))}
      </div>
    </CadDraftBox>
  );
}

/* ── CAD PROJECTS SCHEMA ── */
/* ── CAD EXPERIENCE TIMELINE ── */
function CadExperience() {
  const [expandedId, setExpandedId] = useState<string>("EXP-01");

  const experiences = [
    {
      id: "EXP-01",
      company: "Freelancing",
      description: "Building a full-fledged web and mobile applications for clients across the globe, utilizing the latest technologies and industry best practices.",
      period: "2025 — PRESENT",
      role: "Freelance Web & App Developer",
      status: "ACTIVE",
      tech: ["Next.js", "React", "TypeScript", "Tailwind", "motion", "nodejs", "express", "mongodb", "Supabase", "Socket.io", "Razorpay"],
    },
    {
      id: "EXP-02",
      company: "Devnovate.co",
      description:
        "Redesigned the existing UI/UX of the company's website & added new features.",
      period: "2025 — 2026",
      role: "Full Stack Developer",
      status: "COMPLETED",
      tech: ["React", "TypeScript", "Tailwind", "motion", "nodejs", "express", "mongodb"],
    },
    {
      id: "EXP-03",
      company: "Microsun global infotech LLP",
      description:
        "Worked on designing the UI of the company's website and clients SME portals using Figma and React.",
      period: "Oct 2025 — Dec 2025",
      role: "Frontend Developer",
      status: "COMPLETED",
      tech: ["Figma", "TypeScript", "React", "Vite", "Tailwind", "Motion", "Chakra UI"],
    },
  ];

  return (
    <CadDraftBox
      id="experience"
      trigger="view"
      strokeDuration={1.45}
      style={{
        fontFamily: "var(--font-geist-mono)",
        fontSize: "12px",
        marginTop: "24px",
      }}
    >
      <CadDimensionLabel />

      {/* CAD Height Dimension Scale (Left Side) */}
      <CadDraftHeightScale />

      {/* Header Bar */}
      <div
        style={{
          alignItems: "center",
          backgroundColor: "var(--line-fill-accent)",
          borderBottom: "1px solid var(--line-stroke-accent)",
          color: "var(--nav-link-hover)",
          display: "flex",
          fontSize: "11px",
          justifyContent: "space-between",
          letterSpacing: "0.1em",
          padding: "10px 14px",
        }}
      >
        <div style={{ alignItems: "center", display: "flex", gap: "8px" }}>
          <span style={{ backgroundColor: "#f59e0b", borderRadius: "50%", display: "inline-block", height: "6px", width: "6px" }} />
          <span>SPEC_DATA // EXPERIENCE_TIMELINE</span>
        </div>
        <span>TOTAL: 0{experiences.length}_NODES</span>
      </div>

      {/* Experience Entries */}
      <div style={{ display: "grid", gap: "0", gridTemplateColumns: "1fr" }}>
        {experiences.slice(0, 2).map((exp, index) => {
          const isExpanded = expandedId === exp.id;
          const statusColor = exp.status === "ACTIVE" ? "#22c55e" : exp.status === "ONGOING" ? "#3b82f6" : "var(--nav-link)";

          return (
            <div
              key={exp.id}
              style={{
                backgroundColor: "var(--background)",
                borderBottom: index === 1 ? "none" : "1px solid var(--line-stroke)",
                transition: "background-color 0.2s ease",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = "var(--line-fill)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = "var(--background)";
              }}
            >
              {/* Compact Header Row — always visible */}
              <div
                style={{
                  alignItems: "center",
                  cursor: "pointer",
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "12px 16px",
                }}
                onClick={() => setExpandedId(isExpanded ? "" : exp.id)}
              >
                <div style={{ alignItems: "center", display: "flex", gap: "12px" }}>
                  {/* Company icon */}
                  <div
                    style={{
                      alignItems: "center",
                      backgroundColor: "var(--line-fill-accent)",
                      border: "1px solid var(--line-stroke-accent)",
                      borderRadius: "50%",
                      color: "var(--foreground)",
                      display: "flex",
                      flexShrink: 0,
                      fontSize: "14px",
                      fontWeight: 700,
                      height: "32px",
                      justifyContent: "center",
                      width: "32px",
                    }}
                  >
                    {exp.company.charAt(0)}
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                    <div style={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: "8px" }}>
                      <span style={{ color: "var(--foreground)", fontSize: "14px", fontWeight: 600 }}>{exp.role}</span>
                      <span
                        style={{
                          border: `1px solid ${statusColor}`,
                          borderRadius: "2px",
                          color: statusColor,
                          fontSize: "8px",
                          letterSpacing: "0.08em",
                          padding: "2px 6px",
                        }}
                      >
                        {exp.status}
                      </span>
                    </div>
                    <span style={{ color: "var(--nav-link-hover)", fontSize: "10px", fontWeight: 500 }}>
                      @ {exp.company} · <span style={{ color: "var(--nav-link)", fontWeight: 400 }}>{exp.period}</span>
                    </span>
                  </div>
                </div>

                {/* Expand/Collapse chevron */}
                <div
                  style={{
                    alignItems: "center",
                    border: "1px solid var(--line-stroke-accent)",
                    borderRadius: "4px",
                    color: "var(--foreground)",
                    display: "flex",
                    flexShrink: 0,
                    height: "28px",
                    justifyContent: "center",
                    transition: "all 0.2s",
                    width: "28px",
                  }}
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{
                      transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)",
                      transition: "transform 0.3s ease",
                    }}
                  >
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </div>
              </div>

              {/* Expandable Details */}
              <div
                style={{
                  maxHeight: isExpanded ? "500px" : "0px",
                  opacity: isExpanded ? 1 : 0,
                  overflow: "hidden",
                  transition: "max-height 0.4s ease, opacity 0.3s ease",
                }}
              >
                <div style={{ display: "flex", flexDirection: "column", gap: "12px", padding: "0 16px 16px" }}>
                  {/* Divider */}
                  <div style={{ borderTop: "1px dashed var(--line-stroke)" }} />

                  {/* Description */}
                  <div style={{ color: "var(--nav-link-hover)", fontSize: "12px", lineHeight: "1.6", maxWidth: "800px" }}>
                    {exp.description}
                  </div>

                  {/* Tech Tags */}
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                    {exp.tech.map((t) => (
                      <span
                        key={t}
                        style={{
                          backgroundColor: "var(--background)",
                          border: "1px solid var(--line-stroke)",
                          color: "var(--foreground)",
                          fontSize: "10px",
                          letterSpacing: "0.05em",
                          padding: "3px 7px",
                        }}
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Show All Work Button */}
      <div style={{ position: "relative" }}>
        <Link href="/work" style={{ textDecoration: "none" }}>
          <div
            style={{
              alignItems: "center",
              backgroundColor: "var(--background)",
              borderTop: "1px solid var(--line-stroke)",
              color: "var(--foreground)",
              cursor: "pointer",
              display: "flex",
              fontSize: "11px",
              fontWeight: 600,
              justifyContent: "center",
              letterSpacing: "0.1em",
              padding: "12px 16px",
              transition: "all 0.2s ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = "var(--line-fill)";
              e.currentTarget.style.color = "var(--nav-link-hover)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = "var(--background)";
              e.currentTarget.style.color = "var(--foreground)";
            }}
          >
            SHOW_ALL_WORK //
          </div>
        </Link>
        {/* CAD-style label for Button */}
        <CadDimensionLabel />
      </div>
    </CadDraftBox>
  );
}

/* ── CAD EDUCATION TIMELINE ── */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function CadEducation() {
  const [expandedId, setExpandedId] = useState<string>("EDU-01");

  const education = [
    {
      id: "EDU-01",
      degree: "Bachelor of Technology",
      field: "Computer Science",
      highlights: [
        "Data Structures & Algorithms",
        "Operating Systems",
        "Database Management",
        "Computer Networks",
      ],
      institution: "Bikaner Technical University, Bikaner",
      period: "2021 — 2025",
      status: "COMPLETED",
    },
    {
      id: "EDU-02",
      degree: "Senior Secondary (XII)",
      field: "Science — PCM",
      highlights: ["Physics", "Chemistry", "Mathematics"],
      institution: "VLM Public School, Alwar",
      period: "2021",
      status: "COMPLETED",
    },
  ];

  return (
    <CadDraftBox
      id="education"
      trigger="view"
      strokeDuration={1.45}
      style={{
        fontFamily: "var(--font-geist-mono)",
        fontSize: "12px",
        marginTop: "24px",
      }}
    >
      <CadDimensionLabel />

      {/* CAD Height Dimension Scale (Left Side) */}
      <CadDraftHeightScale />

      {/* Header Bar */}
      <div
        style={{
          alignItems: "center",
          backgroundColor: "var(--line-fill-accent)",
          borderBottom: "1px solid var(--line-stroke-accent)",
          color: "var(--nav-link-hover)",
          display: "flex",
          fontSize: "11px",
          justifyContent: "space-between",
          letterSpacing: "0.1em",
          padding: "10px 14px",
        }}
      >
        <div style={{ alignItems: "center", display: "flex", gap: "8px" }}>
          <span style={{ backgroundColor: "#8b5cf6", borderRadius: "50%", display: "inline-block", height: "6px", width: "6px" }} />
          <span>SPEC_DATA // EDUCATION_SCHEMA</span>
        </div>
        <span>TOTAL: 0{education.length}_RECORDS</span>
      </div>

      {/* Education Entries */}
      <div style={{ display: "grid", gap: "0", gridTemplateColumns: "1fr" }}>
        {education.map((edu, index) => {
          const isExpanded = expandedId === edu.id;

          return (
            <div
              key={edu.id}
              style={{
                backgroundColor: "var(--background)",
                borderBottom: index === education.length - 1 ? "none" : "1px solid var(--line-stroke)",
                transition: "background-color 0.2s ease",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = "var(--line-fill)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = "var(--background)";
              }}
            >
              {/* Compact Header Row — always visible */}
              <div
                style={{
                  alignItems: "center",
                  cursor: "pointer",
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "12px 16px",
                }}
                onClick={() => setExpandedId(isExpanded ? "" : edu.id)}
              >
                <div style={{ alignItems: "center", display: "flex", gap: "12px" }}>
                  {/* Education icon — diamond shape */}
                  <div
                    style={{
                      alignItems: "center",
                      backgroundColor: "var(--line-fill-accent)",
                      border: "1px solid var(--line-stroke-accent)",
                      borderRadius: "6px",
                      color: "var(--foreground)",
                      display: "flex",
                      flexShrink: 0,
                      fontSize: "16px",
                      height: "32px",
                      justifyContent: "center",
                      width: "32px",
                    }}
                  >
                    🎓
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                    <div style={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: "8px" }}>
                      <span style={{ color: "var(--foreground)", fontSize: "14px", fontWeight: 600 }}>{edu.degree}</span>
                      <span
                        style={{
                          border: "1px solid var(--line-stroke-accent)",
                          borderRadius: "2px",
                          color: "var(--nav-link)",
                          fontSize: "8px",
                          letterSpacing: "0.08em",
                          padding: "2px 6px",
                        }}
                      >
                        {edu.status}
                      </span>
                    </div>
                    <span style={{ color: "var(--nav-link-hover)", fontSize: "10px", fontWeight: 500 }}>
                      {edu.institution} · <span style={{ color: "var(--nav-link)", fontWeight: 400 }}>{edu.period}</span>
                    </span>
                  </div>
                </div>

                {/* Expand/Collapse chevron */}
                <div
                  style={{
                    alignItems: "center",
                    border: "1px solid var(--line-stroke-accent)",
                    borderRadius: "4px",
                    color: "var(--foreground)",
                    display: "flex",
                    flexShrink: 0,
                    height: "28px",
                    justifyContent: "center",
                    transition: "all 0.2s",
                    width: "28px",
                  }}
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{
                      transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)",
                      transition: "transform 0.3s ease",
                    }}
                  >
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </div>
              </div>

              {/* Expandable Details */}
              <div
                style={{
                  maxHeight: isExpanded ? "500px" : "0px",
                  opacity: isExpanded ? 1 : 0,
                  overflow: "hidden",
                  transition: "max-height 0.4s ease, opacity 0.3s ease",
                }}
              >
                <div style={{ display: "flex", flexDirection: "column", gap: "12px", padding: "0 16px 16px" }}>
                  {/* Divider */}
                  <div style={{ borderTop: "1px dashed var(--line-stroke)" }} />

                  {/* Field */}
                  <div style={{ color: "var(--nav-link-hover)", fontSize: "12px", lineHeight: "1.6" }}>
                    Field of Study: <span style={{ color: "var(--foreground)", fontWeight: 500 }}>{edu.field}</span>
                  </div>

                  {/* Highlight Tags */}
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                    {edu.highlights.map((h) => (
                      <span
                        key={h}
                        style={{
                          backgroundColor: "var(--background)",
                          border: "1px solid var(--line-stroke)",
                          color: "var(--foreground)",
                          fontSize: "10px",
                          letterSpacing: "0.05em",
                          padding: "3px 7px",
                        }}
                      >
                        {h}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* CAD Footer Bar */}
      <div
        style={{
          alignItems: "center",
          borderTop: "1px solid var(--line-stroke)",
          color: "var(--nav-link)",
          display: "flex",
          fontSize: "9px",
          justifyContent: "space-between",
          letterSpacing: "0.05em",
          padding: "8px 14px",
        }}
      >
        <span>CREDENTIAL_VERIFICATION // VALID</span>
        <span>LAST_UPDATED: 2026-07</span>
      </div>
    </CadDraftBox>
  );
}

const projectCardMeta: Record<string, { brandColor: string; bgGradient: string; stars: string }> = {
  Kosh: {
    brandColor: "#2563eb",
    bgGradient: "linear-gradient(135deg, rgba(37, 99, 235, 0.16) 0%, rgba(30, 58, 138, 0.22) 100%)",
    stars: "1.2k",
  },
  Swasthya: {
    brandColor: "#059669",
    bgGradient: "linear-gradient(135deg, rgba(5, 150, 105, 0.16) 0%, rgba(6, 78, 59, 0.22) 100%)",
    stars: "840",
  },
  Rajdoot: {
    brandColor: "#7c3aed",
    bgGradient: "linear-gradient(135deg, rgba(124, 58, 237, 0.16) 0%, rgba(76, 29, 149, 0.22) 100%)",
    stars: "660",
  },
  ZURL: {
    brandColor: "#0284c7",
    bgGradient: "linear-gradient(135deg, rgba(2, 132, 199, 0.16) 0%, rgba(12, 74, 110, 0.22) 100%)",
    stars: "490",
  },
};

/* ── Interactive View Toggle Buttons with Motion ── */
function ListToggleButton({
  isActive,
  onClick,
  title = "List view",
  ariaLabel = "List view",
}: {
  isActive: boolean;
  onClick: () => void;
  title?: string;
  ariaLabel?: string;
}) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <motion.button
      type="button"
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      whileTap={{ scale: 0.88 }}
      whileHover={{ scale: 1.08 }}
      title={title}
      aria-label={ariaLabel}
      style={{
        background: "transparent",
        border: "none",
        cursor: "pointer",
        padding: "3px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: isActive ? "var(--foreground)" : "var(--nav-link)",
        opacity: isActive ? 1 : 0.45,
        transition: "color 0.2s ease, opacity 0.2s ease",
      }}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        style={{ overflow: "visible" }}
      >
        {/* Top line: slides/contracts in and out */}
        <motion.line
          x1={3}
          y1={6}
          x2={21}
          y2={6}
          animate={
            isHovered
              ? { x1: [3, 8, 3], x2: [21, 14, 21] }
              : { x1: 3, x2: 21 }
          }
          transition={{
            duration: 0.6,
            ease: "easeInOut",
            repeat: isHovered ? Infinity : 0,
            repeatDelay: 0.1,
          }}
        />
        {/* Middle line: slides in and out with stagger */}
        <motion.line
          x1={3}
          y1={12}
          x2={21}
          y2={12}
          animate={
            isHovered
              ? { x1: [3, 1, 3], x2: [21, 17, 21] }
              : { x1: 3, x2: 21 }
          }
          transition={{
            duration: 0.6,
            delay: 0.1,
            ease: "easeInOut",
            repeat: isHovered ? Infinity : 0,
            repeatDelay: 0.1,
          }}
        />
        {/* Bottom line: slides in and out with stagger */}
        <motion.line
          x1={3}
          y1={18}
          x2={21}
          y2={18}
          animate={
            isHovered
              ? { x1: [3, 7, 3], x2: [21, 13, 21] }
              : { x1: 3, x2: 21 }
          }
          transition={{
            duration: 0.6,
            delay: 0.2,
            ease: "easeInOut",
            repeat: isHovered ? Infinity : 0,
            repeatDelay: 0.1,
          }}
        />
      </svg>
    </motion.button>
  );
}

function CardToggleButton({
  isActive,
  onClick,
  title = "Card view",
  ariaLabel = "Card view",
}: {
  isActive: boolean;
  onClick: () => void;
  title?: string;
  ariaLabel?: string;
}) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <motion.button
      type="button"
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      whileTap={{ scale: 0.88 }}
      whileHover={{ scale: 1.08 }}
      title={title}
      aria-label={ariaLabel}
      style={{
        background: "transparent",
        border: "none",
        cursor: "pointer",
        padding: "3px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: isActive ? "var(--foreground)" : "var(--nav-link)",
        opacity: isActive ? 1 : 0.45,
        transition: "color 0.2s ease, opacity 0.2s ease",
      }}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="currentColor"
        style={{ overflow: "visible" }}
      >
        {/* Top-left square */}
        <motion.rect
          x={3}
          y={3}
          width={7.5}
          height={7.5}
          rx={2.5}
          animate={
            isHovered
              ? { scale: [1, 0.72, 1.08, 1], x: [0, -1.2, 0], y: [0, -1.2, 0] }
              : { scale: 1, x: 0, y: 0 }
          }
          transition={{
            duration: 0.5,
            ease: "easeInOut",
            repeat: isHovered ? Infinity : 0,
            repeatDelay: 0.15,
          }}
        />
        {/* Top-right square */}
        <motion.rect
          x={13.5}
          y={3}
          width={7.5}
          height={7.5}
          rx={2.5}
          animate={
            isHovered
              ? { scale: [1, 0.72, 1.08, 1], x: [0, 1.2, 0], y: [0, -1.2, 0] }
              : { scale: 1, x: 0, y: 0 }
          }
          transition={{
            duration: 0.5,
            delay: 0.08,
            ease: "easeInOut",
            repeat: isHovered ? Infinity : 0,
            repeatDelay: 0.15,
          }}
        />
        {/* Bottom-left square */}
        <motion.rect
          x={3}
          y={13.5}
          width={7.5}
          height={7.5}
          rx={2.5}
          animate={
            isHovered
              ? { scale: [1, 0.72, 1.08, 1], x: [0, -1.2, 0], y: [0, 1.2, 0] }
              : { scale: 1, x: 0, y: 0 }
          }
          transition={{
            duration: 0.5,
            delay: 0.16,
            ease: "easeInOut",
            repeat: isHovered ? Infinity : 0,
            repeatDelay: 0.15,
          }}
        />
        {/* Bottom-right square */}
        <motion.rect
          x={13.5}
          y={13.5}
          width={7.5}
          height={7.5}
          rx={2.5}
          animate={
            isHovered
              ? { scale: [1, 0.72, 1.08, 1], x: [0, 1.2, 0], y: [0, 1.2, 0] }
              : { scale: 1, x: 0, y: 0 }
          }
          transition={{
            duration: 0.5,
            delay: 0.24,
            ease: "easeInOut",
            repeat: isHovered ? Infinity : 0,
            repeatDelay: 0.15,
          }}
        />
      </svg>
    </motion.button>
  );
}



function CadProjects() {
  const [expandedId, setExpandedId] = useState<string>("PRJ-01");
  const [viewMode, setViewMode] = useState<"list" | "card">("list");

  const projects = [
    {
      id: "PRJ-01",
      description: "A full-stack email platform built entirely from scratch with a custom SMTP server and complete mail architecture. Features a chat-like interface for new-gen users alongside a traditional email UI, instant custom domain provisioning, AI-powered smart filtering, and a unified cross-platform experience.",
      link: "https://kosh.uno",
      name: "Kosh",
      status: "IN_DEVELOPMENT",
      tech: ["Next.js", "Node.js", "JavaScript", "Razorpay", "AWS", "SMTP", "Motion", "Socket.io", "PostgreSQL"],
    },
    {
      id: "PRJ-02",
      description: "A platform that allows you to monitor your health and get alerts when your health is not good. It also allows you to track your family and friends medication and health.",
      link: "https://swasthya.pro",
      name: "Swasthya",
      status: "PRODUCTION",
      tech: ["React Native", "Node.js", "Tailwind", "Motion", "MongoDB", "AWS", "Cloudinary", "IOT"],
    },
    {
      id: "PRJ-03",
      description: "Sophisticated Messaging APIs for Developers. Build powerful messaging applications with our elegant, reliable, and affordable API platform.",
      link: "https://rajdoot.parminder.pro/",
      name: "Rajdoot",
      status: "PRODUCTION",
      tech: ["React", "Tailwind", "Node.js", "MongoDB", "Razorpay", "AWS", "Cloudinary", "Arduino", "Motion", "Socket.io"],
    },
    {
      id: "PRJ-04",
      description: "URL Shortener with a twist. Shorten your URLs and share them with the world. ZURL is a URL shortener that allows you to create short links for your long URLs.",
      link: "https://zurl.parminder.pro",
      name: "ZURL",
      status: "PRODUCTION",
      tech: ["React", "Node.js", "Tailwind", "MongoDB", "Motion"],
    },
  ];

  return (
    <CadDraftBox
      id="projects"
      trigger="view"
      strokeDuration={1.45}
      style={{
        fontFamily: "var(--font-geist-mono)",
        fontSize: "12px",
        marginTop: "24px",
      }}
    >
      <CadDimensionLabel />

      {/* CAD Height Dimension Scale (Left Side) */}
      <CadDraftHeightScale />

      {/* CAD Width Dimension Scale (Top Side) */}
      <CadDraftWidthScale />

      {/* Header Bar */}
      <div
        style={{
          alignItems: "center",
          backgroundColor: "var(--line-fill-accent)",
          borderBottom: "1px solid var(--line-stroke-accent)",
          color: "var(--nav-link-hover)",
          display: "flex",
          fontSize: "11px",
          justifyContent: "space-between",
          letterSpacing: "0.1em",
          padding: "10px 14px",
        }}
      >
        <div style={{ alignItems: "center", display: "flex", gap: "8px" }}>
          <span style={{ backgroundColor: "#3b82f6", borderRadius: "50%", display: "inline-block", height: "6px", width: "6px" }} />
          <span>SPEC_DATA // PROJECTS_SCHEMA</span>
        </div>

        <div style={{ alignItems: "center", display: "flex", gap: "14px" }}>
          <span className={clsx('hidden', 'sm:inline')}>
            TOTAL: 0{projects.length}_ACTIVE_NODES
          </span>

          {/* View Mode Toggle (List vs Card) with Motion animations */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <ListToggleButton
              isActive={viewMode === "list"}
              onClick={() => setViewMode("list")}
            />
            <CardToggleButton
              isActive={viewMode === "card"}
              onClick={() => setViewMode("card")}
            />
          </div>
        </div>
      </div>

      {/* Projects Display: Animated Transition Between List and Card */}
      <AnimatePresence mode="wait">
        {viewMode === "list" ? (
          <motion.div
            key="list-mode"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            style={{ display: "grid", gap: "0", gridTemplateColumns: "1fr" }}
          >
            {projects.slice(0, 3).map((prj, index) => {
              const isExpanded = expandedId === prj.id;
              const isLast = index === projects.slice(0, 3).length - 1;

              return (
                <div
                  key={prj.id}
                  style={{
                    backgroundColor: "var(--background)",
                    borderBottom: isLast ? "none" : "1px solid var(--line-stroke)",
                    transition: "background-color 0.2s ease",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = "var(--line-fill)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = "var(--background)";
                  }}
                >
                  {/* Compact Header Row — always visible */}
                  <div
                    style={{
                      alignItems: "center",
                      cursor: "pointer",
                      display: "flex",
                      justifyContent: "space-between",
                      padding: "12px 16px",
                    }}
                    onClick={() => setExpandedId(isExpanded ? "" : prj.id)}
                  >
                    <div style={{ alignItems: "center", display: "flex", gap: "12px" }}>
                      {/* Project icon */}
                      <ProjectLogo url={prj.link} name={prj.name} size={32} shape="rounded" />

                      <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                        <div style={{ alignItems: "center", display: "flex", gap: "8px" }}>
                          <span style={{ color: "var(--foreground)", fontSize: "14px", fontWeight: 600 }}>{prj.name}</span>
                          <span
                            style={{
                              border: "1px solid var(--line-stroke-accent)",
                              borderRadius: "2px",
                              color: "var(--nav-link)",
                              fontSize: "8px",
                              letterSpacing: "0.08em",
                              padding: "2px 6px",
                            }}
                          >
                            {prj.status}
                          </span>
                        </div>
                        <span style={{ color: "var(--nav-link)", fontSize: "9px", letterSpacing: "0.05em" }}>{prj.id}</span>
                      </div>
                    </div>

                    <div style={{ alignItems: "center", display: "flex", gap: "8px" }}>
                      {/* Live link */}
                      {prj.link && prj.link !== "#" && (
                        <motion.a
                          href={prj.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          style={{
                            alignItems: "center",
                            border: "1px dashed var(--line-stroke-accent)",
                            color: "var(--foreground)",
                            display: "flex",
                            fontSize: "10px",
                            gap: "6px",
                            padding: "4px 8px",
                            textDecoration: "none",
                            transition: "all 0.2s",
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.borderColor = "var(--foreground)";
                            e.currentTarget.style.backgroundColor = "var(--line-fill-accent)";
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.borderColor = "var(--line-stroke-accent)";
                            e.currentTarget.style.backgroundColor = "transparent";
                          }}
                        >
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                            <polyline points="15 3 21 3 21 9" />
                            <line x1="10" y1="14" x2="21" y2="3" />
                          </svg>
                          <span>LIVE</span>
                        </motion.a>
                      )}

                      {/* Expand/Collapse chevron with Motion rotation */}
                      <motion.div
                        animate={{ rotate: isExpanded ? 180 : 0 }}
                        transition={{ duration: 0.25, ease: "easeInOut" }}
                        style={{
                          alignItems: "center",
                          border: "1px solid var(--line-stroke-accent)",
                          borderRadius: "4px",
                          color: "var(--foreground)",
                          display: "flex",
                          height: "28px",
                          justifyContent: "center",
                          width: "28px",
                        }}
                      >
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <polyline points="6 9 12 15 18 9" />
                        </svg>
                      </motion.div>
                    </div>
                  </div>

                  {/* Expandable Details with Motion Auto Height */}
                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                        style={{ overflow: "hidden" }}
                      >
                        <div style={{ display: "flex", flexDirection: "column", gap: "12px", padding: "0 16px 16px" }}>
                          {/* Divider */}
                          <div style={{ borderTop: "1px dashed var(--line-stroke)", marginBottom: "0" }} />

                          {/* Description */}
                          <div style={{ color: "var(--nav-link-hover)", fontSize: "12px", lineHeight: "1.6", maxWidth: "800px" }}>
                            {prj.description}
                          </div>

                          {/* Tech Stack Tags with Motion */}
                          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                            {prj.tech.map((t) => (
                              <motion.span
                                key={t}
                                whileHover={{ scale: 1.06, y: -1 }}
                                transition={{ duration: 0.15 }}
                                style={{
                                  backgroundColor: "var(--background)",
                                  border: "1px solid var(--line-stroke)",
                                  color: "var(--foreground)",
                                  fontSize: "10px",
                                  letterSpacing: "0.05em",
                                  padding: "4px 8px",
                                  cursor: "default",
                                }}
                              >
                                {t}
                              </motion.span>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </motion.div>
        ) : (
          <motion.div
            key="card-mode"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            style={{
              backgroundColor: "var(--background)",
              display: "grid",
              gap: "16px",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              padding: "16px",
            }}
          >
            {projects.map((prj, i) => {
              const meta = projectCardMeta[prj.name] || {
                brandColor: "#3b82f6",
                bgGradient: "linear-gradient(135deg, rgba(59, 130, 246, 0.15) 0%, rgba(37, 99, 235, 0.2) 100%)",
                stars: "660",
              };
              return <CadProjectCardItem key={prj.id} prj={prj} meta={meta} index={i} />;
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Show All Projects Button */}
      <div style={{ position: "relative" }}>
        <Link href="/projects" style={{ textDecoration: "none" }}>
          <div
            style={{
              alignItems: "center",
              backgroundColor: "var(--background)",
              borderTop: "1px solid var(--line-stroke)",
              color: "var(--foreground)",
              cursor: "pointer",
              display: "flex",
              fontSize: "11px",
              fontWeight: 600,
              justifyContent: "center",
              letterSpacing: "0.1em",
              padding: "12px 16px",
              transition: "all 0.2s ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = "var(--line-fill)";
              e.currentTarget.style.color = "var(--nav-link-hover)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = "var(--background)";
              e.currentTarget.style.color = "var(--foreground)";
            }}
          >
            SHOW_ALL_PROJECTS //
          </div>
        </Link>
        {/* CAD-style label for Button */}
        <CadDimensionLabel />
      </div>
    </CadDraftBox>
  );
}

const CAD_COMMIT_LEGEND = [
  {
    code: "LVL_0 // INACTIVE",
    commits: "0 Commits",
    fill: "none",
    letterSpacing: "0.05em",
    rectOpacity: 0.4,
  },
  {
    code: "LVL_1 // LIGHT (///)",
    commits: "1 - 2 Commits",
    fill: "url(#cad-hatch-1)",
    letterSpacing: "0.05em",
    rectOpacity: undefined,
  },
  {
    code: "LVL_2 // MEDIUM (///)",
    commits: "3 - 5 Commits",
    fill: "url(#cad-hatch-2)",
    letterSpacing: "0.05em",
    rectOpacity: undefined,
  },
  {
    code: "LVL_3 // CROSS (XXX)",
    commits: "6 - 9 Commits",
    fill: "url(#cad-hatch-3)",
    letterSpacing: "0.05em",
    rectOpacity: undefined,
  },
  {
    code: "LVL_4 // DENSE (≡≡≡)",
    commits: "10+ Commits",
    fill: "url(#cad-hatch-4)",
    letterSpacing: "0.08em",
    rectOpacity: 0.9,
  },
] as const;

function CommitLegendCard({
  code,
  commits,
  fill,
  letterSpacing,
  rectOpacity,
  mode = "hatch",
  level = 0,
}: {
  code: string;
  commits: string;
  fill: string;
  letterSpacing: string;
  rectOpacity?: number;
  mode?: "hatch" | "count";
  level?: number;
}) {
  const [isHovered, setIsHovered] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      animate={{
        y: isHovered && !shouldReduceMotion ? -2 : 0,
        scale: isHovered && !shouldReduceMotion ? 1.015 : 1,
      }}
      transition={{
        type: "spring",
        stiffness: 320,
        damping: 26,
        mass: 0.7,
      }}
      style={{
        alignItems: "center",
        backgroundColor: isHovered ? "var(--line-fill-accent)" : "var(--background)",
        border: `1px solid ${isHovered && shouldReduceMotion ? "var(--line-stroke-accent)" : "var(--line-stroke)"}`,
        borderRadius: "3px",
        boxShadow: isHovered
          ? "0 8px 20px -6px rgba(0, 0, 0, 0.24), 0 2px 6px -2px rgba(0, 0, 0, 0.12)"
          : "0 0 0 0 rgba(0, 0, 0, 0)",
        display: "flex",
        gap: "8px",
        padding: "6px 8px",
        position: "relative",
        transition:
          "background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s cubic-bezier(0.16, 1, 0.3, 1)",
        zIndex: isHovered ? 20 : 1,
      }}
    >
      <HoverBorderBeam active={isHovered && !shouldReduceMotion} rx={2.5} />

      {mode === "hatch" ? (
        <svg width="14" height="14" style={{ flexShrink: 0 }}>
          <rect
            width="14"
            height="14"
            rx="2"
            fill={fill}
            stroke="var(--foreground)"
            strokeWidth="1"
            opacity={rectOpacity}
          />
        </svg>
      ) : (
        <div
          style={{
            alignItems: "center",
            backgroundColor:
              level === 0
                ? "transparent"
                : level === 1
                ? "color-mix(in srgb, var(--foreground) 12%, transparent)"
                : level === 2
                ? "color-mix(in srgb, var(--foreground) 24%, transparent)"
                : level === 3
                ? "color-mix(in srgb, var(--foreground) 42%, transparent)"
                : "color-mix(in srgb, var(--foreground) 80%, transparent)",
            border: "1px solid var(--foreground)",
            borderRadius: "2px",
            color: level === 4 ? "var(--background)" : "var(--foreground)",
            display: "flex",
            flexShrink: 0,
            fontFamily: "var(--font-geist-mono)",
            fontSize: "8px",
            fontWeight: 700,
            height: "14px",
            justifyContent: "center",
            lineHeight: 1,
            width: "14px",
          }}
        >
          {level === 0 ? "0" : level === 1 ? "1" : level === 2 ? "3" : level === 3 ? "6" : "10"}
        </div>
      )}
      <div style={{ display: "flex", flexDirection: "column" }}>
        <span style={{ color: "var(--nav-link)", fontSize: "8px", letterSpacing }}>{code}</span>
        <span style={{ color: "var(--foreground)", fontSize: "10px", fontWeight: 600 }}>{commits}</span>
      </div>
    </motion.div>
  );
}

function getCadHatchStyle(level: number): string {
  switch (level) {
    case 1:
      return "repeating-linear-gradient(-45deg, transparent 0 2.5px, color-mix(in srgb, var(--foreground) 55%, transparent) 2.5px 3.5px)";
    case 2:
      return "repeating-linear-gradient(-45deg, transparent 0 1.4px, color-mix(in srgb, var(--foreground) 78%, transparent) 1.4px 2.4px)";
    case 3:
      return [
        "repeating-linear-gradient(45deg, transparent 0 2px, color-mix(in srgb, var(--foreground) 85%, transparent) 2px 3px)",
        "repeating-linear-gradient(-45deg, transparent 0 2px, color-mix(in srgb, var(--foreground) 85%, transparent) 2px 3px)",
      ].join(", ");
    case 4:
      return [
        "repeating-linear-gradient(45deg, transparent 0 1.4px, var(--foreground) 1.4px 2.5px)",
        "repeating-linear-gradient(-45deg, transparent 0 1.4px, var(--foreground) 1.4px 2.5px)",
        "repeating-linear-gradient(0deg, transparent 0 1.6px, color-mix(in srgb, var(--foreground) 80%, transparent) 1.6px 2.4px)",
      ].join(", ");
    default:
      return "none";
  }
}

function getFallbackContributionData() {
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const gridWeeks: { count: number; date: string; level: number }[][] = [];
  const months: { label: string; weekIndex: number }[] = [];
  let lastMonth = -1;
  let total = 0;

  const today = new Date();
  const startDate = new Date(today);
  startDate.setDate(today.getDate() - (52 * 7 + today.getDay()));

  const currentDate = new Date(startDate);
  for (let wIndex = 0; wIndex < 53; wIndex++) {
    const currentW: { count: number; date: string; level: number }[] = [];
    for (let dayOfWeek = 0; dayOfWeek < 7; dayOfWeek++) {
      if (currentDate > today) {
        currentW.push({ count: 0, date: "", level: 0 });
        continue;
      }
      const y = currentDate.getFullYear();
      const m = String(currentDate.getMonth() + 1).padStart(2, "0");
      const d = String(currentDate.getDate()).padStart(2, "0");
      const dateStr = `${y}-${m}-${d}`;

      const hash = (currentDate.getDate() * 19 + currentDate.getMonth() * 37 + wIndex * 11 + dayOfWeek * 17) % 100;
      let count = 0;
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
      if (isWeekend) {
        if (hash > 68) count = (hash % 4) + 1;
      } else {
        if (hash > 22) {
          if (hash > 88) count = 10 + (hash % 6);
          else if (hash > 68) count = 6 + (hash % 4);
          else if (hash > 42) count = 3 + (hash % 3);
          else count = 1 + (hash % 2);
        }
      }

      let level = 0;
      if (count === 0) level = 0;
      else if (count <= 2) level = 1;
      else if (count <= 5) level = 2;
      else if (count <= 9) level = 3;
      else level = 4;

      total += count;
      currentW.push({ count, date: dateStr, level });

      if (dayOfWeek === 0) {
        const monthIdx = currentDate.getMonth();
        if (monthIdx !== lastMonth) {
          months.push({ label: monthNames[monthIdx], weekIndex: wIndex });
          lastMonth = monthIdx;
        }
      }
      currentDate.setDate(currentDate.getDate() + 1);
    }
    gridWeeks.push(currentW);
  }

  return { total, weeks: gridWeeks, months };
}

interface ApiContributionDay {
  contributionCount: number;
  date: string;
}

interface ApiContributionWeek {
  contributionDays: ApiContributionDay[];
}

/* ── CAD GITHUB CONTRIBUTION MATRIX ── */
function CadGithubChart() {
  const [metricViewMode, setMetricViewMode] = useState<"hatch" | "count">("hatch");
  const [switchWave, setSwitchWave] = useState<{ id: number; direction: "ltr" | "rtl" } | null>(null);
  const [weeks, setWeeks] = useState<{ count: number; date: string; level: number }[][]>([]);
  const [totalContributions, setTotalContributions] = useState<number | null>(null);
  const [monthLabels, setMonthLabels] = useState<{ label: string; weekIndex: number }[]>([]);
  const [hoveredCell, setHoveredCell] = useState<{ w: number; d: number } | null>(null);
  const [tooltip, setTooltip] = useState<{ count: number; date: string; x: number; y: number } | null>(null);
  const chartRef = useRef<HTMLDivElement | null>(null);
  const shouldReduceMotion = useReducedMotion();
  const { instantDone, isResetting } = useCadDraft();

  const handleModeSwitch = (nextMode: "hatch" | "count") => {
    if (nextMode === metricViewMode) return;
    setMetricViewMode(nextMode);
    setSwitchWave({
      id: Date.now(),
      direction: nextMode === "count" ? "ltr" : "rtl",
    });
  };

  useEffect(() => {
    if (!switchWave) return;
    const timer = window.setTimeout(() => {
      setSwitchWave(null);
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [switchWave]);

  useEffect(() => {
    // Fetch live contribution data from our GraphQL API proxy
    fetch("/api/github-contributions")
      .then((res) => res.json())
      .then((payload) => {
        if (payload?.data?.user?.contributionsCollection?.contributionCalendar) {
          const calendar = payload.data.user.contributionsCollection.contributionCalendar;
          setTotalContributions(calendar.totalContributions);

          const gridWeeks: { count: number; date: string; level: number }[][] = [];
          const months: { label: string; weekIndex: number }[] = [];
          const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
          let lastMonth = -1;

          calendar.weeks.forEach((week: ApiContributionWeek, wIndex: number) => {
            // Initialize a 7-day week (Sunday to Saturday) with empty cells
            const currentW: { count: number; date: string; level: number }[] = Array(7).fill({ count: 0, date: "", level: 0 });

            week.contributionDays.forEach((day: ApiContributionDay) => {
              // Parse date as local timezone to avoid off-by-one errors with UTC
              const parts = day.date.split("-");
              const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
              const dayOfWeek = d.getDay();

              // Calculate intensity level based on commit counts (GitHub standard tiers)
              let level = 0;
              if (day.contributionCount === 0) level = 0;
              else if (day.contributionCount <= 2) level = 1;
              else if (day.contributionCount <= 5) level = 2;
              else if (day.contributionCount <= 9) level = 3;
              else level = 4;

              currentW[dayOfWeek] = { count: day.contributionCount, date: day.date, level };

              // Month labels at the first Sunday of a new month
              if (dayOfWeek === 0) {
                const m = d.getMonth();
                if (m !== lastMonth) {
                  months.push({ label: monthNames[m], weekIndex: wIndex });
                  lastMonth = m;
                }
              }
            });

            gridWeeks.push(currentW);
          });

          setWeeks(gridWeeks);
          setMonthLabels(months);
        } else {
          // Fallback to deterministic contribution dataset
          const fallback = getFallbackContributionData();
          setTotalContributions(fallback.total);
          setWeeks(fallback.weeks);
          setMonthLabels(fallback.months);
        }
      })
      .catch((err) => {
        console.error("Failed to fetch GitHub contributions, using fallback:", err);
        const fallback = getFallbackContributionData();
        setTotalContributions(fallback.total);
        setWeeks(fallback.weeks);
        setMonthLabels(fallback.months);
      });
  }, []);

  return (
    <CadDraftBox
      trigger="mount"
      delay={4.75}
      strokeDuration={1.45}
      style={{
        fontFamily: "var(--font-geist-mono)",
        fontSize: "12px",
        marginTop: "16px",
        overflow: "visible",
      }}
    >
      <div ref={chartRef} style={{ position: "relative" }}>
      <CadDimensionLabel trigger="mount" />
      {/* Mode switch wave animation keyframes */}
      <style>{`
        @keyframes cadSwitchWaveA {
          0% {
            transform: translate3d(0, 0, 0) scale(1);
            box-shadow: none;
            z-index: 1;
          }
          35% {
            transform: translate3d(0, -7px, 0) scale(1.48);
            box-shadow: 0 6px 14px -1px rgba(0, 0, 0, 0.55), 0 0 6px rgba(255, 255, 255, 0.2);
            border-color: var(--foreground);
            z-index: 35;
          }
          70% {
            transform: translate3d(0, -2px, 0) scale(1.1);
            box-shadow: 0 2px 6px -1px rgba(0, 0, 0, 0.3);
            z-index: 20;
          }
          100% {
            transform: translate3d(0, 0, 0) scale(1);
            box-shadow: none;
            z-index: 1;
          }
        }
        @keyframes cadSwitchWaveB {
          0% {
            transform: translate3d(0, 0, 0) scale(1);
            box-shadow: none;
            z-index: 1;
          }
          35% {
            transform: translate3d(0, -7px, 0) scale(1.48);
            box-shadow: 0 6px 14px -1px rgba(0, 0, 0, 0.55), 0 0 6px rgba(255, 255, 255, 0.2);
            border-color: var(--foreground);
            z-index: 35;
          }
          70% {
            transform: translate3d(0, -2px, 0) scale(1.1);
            box-shadow: 0 2px 6px -1px rgba(0, 0, 0, 0.3);
            z-index: 20;
          }
          100% {
            transform: translate3d(0, 0, 0) scale(1);
            box-shadow: none;
            z-index: 1;
          }
        }
      `}</style>

      {/* SVG Pencil Hatching Pattern Definitions */}
      <svg style={{ height: 0, position: "absolute", width: 0 }}>
        <defs>
          {/* Level 1: Light Diagonal Lines /// */}
          <pattern id="cad-hatch-1" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="4" stroke="var(--foreground)" strokeWidth="1" opacity="0.6" />
          </pattern>

          {/* Level 2: Dense Diagonal Lines /// */}
          <pattern id="cad-hatch-2" width="2.5" height="2.5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="2.5" stroke="var(--foreground)" strokeWidth="1.1" opacity="0.8" />
          </pattern>

          {/* Level 3: Cross Hatching XXX */}
          <pattern id="cad-hatch-3" width="3.5" height="3.5" patternUnits="userSpaceOnUse">
            <line x1="0" y1="0" x2="3.5" y2="3.5" stroke="var(--foreground)" strokeWidth="1.1" opacity="0.9" />
            <line x1="3.5" y1="0" x2="0" y2="3.5" stroke="var(--foreground)" strokeWidth="1.1" opacity="0.9" />
          </pattern>

          {/* Level 4: Heavy Solid Hatch Fill █ */}
          <pattern id="cad-hatch-4" width="2.5" height="2.5" patternUnits="userSpaceOnUse">
            <line x1="0" y1="0" x2="2.5" y2="2.5" stroke="var(--foreground)" strokeWidth="1.3" opacity="1" />
            <line x1="2.5" y1="0" x2="0" y2="2.5" stroke="var(--foreground)" strokeWidth="1.3" opacity="1" />
            <line x1="0" y1="1.25" x2="2.5" y2="1.25" stroke="var(--foreground)" strokeWidth="1" opacity="1" />
          </pattern>
        </defs>
      </svg>



      {/* Header Bar */}
      <div
        style={{
          alignItems: "center",
          backgroundColor: "var(--line-fill-accent)",
          borderBottom: "1px solid var(--line-stroke-accent)",
          color: "var(--nav-link-hover)",
          display: "flex",
          fontSize: "10px",
          justifyContent: "space-between",
          letterSpacing: "0.1em",
          padding: "6px 14px",
        }}
      >
        <div style={{ alignItems: "center", display: "flex", gap: "8px" }}>
          <span style={{ backgroundColor: "#22c55e", borderRadius: "50%", display: "inline-block", height: "6px", width: "6px" }} />
          <span>
            {metricViewMode === "hatch"
              ? "GITHUB_METRICS // PENCIL_HATCHING_MATRIX"
              : "GITHUB_METRICS // DAILY_CONTRIBUTION_COUNTS"}
          </span>
        </div>

        <div style={{ alignItems: "center", display: "flex", gap: "10px" }}>
          {/* View Mode Toggle: Hatch Pattern vs Daily Contribution Count */}
          <div
            style={{
              alignItems: "center",
              display: "flex",
              gap: "4px",
            }}
          >
            <ListToggleButton
              isActive={metricViewMode === "hatch"}
              onClick={() => handleModeSwitch("hatch")}
              title="Pencil hatching matrix view"
              ariaLabel="Pencil hatching matrix view"
            />
            <CardToggleButton
              isActive={metricViewMode === "count"}
              onClick={() => handleModeSwitch("count")}
              title="Daily contribution count view"
              ariaLabel="Daily contribution count view"
            />
          </div>

          <span
            style={{
              backgroundColor: "var(--line-stroke-accent)",
              height: "14px",
              width: "1px",
            }}
          />

          <motion.a
            href="https://github.com/360Parminder"
            target="_blank"
            rel="noopener noreferrer"
            initial={{ opacity: 0.82 }}
            whileHover={{ y: -1, opacity: 1 }}
            whileTap={{ scale: 0.97 }}
            transition={{ duration: 0.15 }}
            style={{
              alignItems: "center",
              color: "var(--foreground)",
              display: "inline-flex",
              gap: "6px",
              textDecoration: "none",
            }}
          >
            <GithubSocialIcon />
            <span>@360Parminder</span>
          </motion.a>
        </div>
      </div>

      {/* Main Vector / Interactive Wave Grid Container */}
      <div style={{ overflow: "visible", padding: "14px 12px" }}>
        <div style={{ paddingBottom: "6px", paddingTop: "6px", width: "100%" }}>
          {/* Dynamic Month Labels */}
          <div
            style={{
              height: "16px",
              marginBottom: "4px",
              marginLeft: "24px",
              position: "relative",
            }}
          >
            {weeks.length > 0 &&
              monthLabels.map((m, i) => (
                <span
                  key={`${m.label}-${i}`}
                  style={{
                    color: "var(--foreground)",
                    fontFamily: "var(--font-geist-mono)",
                    fontSize: "clamp(7px, 1.3vw, 10px)",
                    left: `${(m.weekIndex / weeks.length) * 100}%`,
                    lineHeight: "1",
                    opacity: 0.8,
                    position: "absolute",
                    top: 0,
                    whiteSpace: "nowrap",
                  }}
                >
                  {m.label}
                </span>
              ))}
          </div>

          {/* Day Labels + 53 Weeks x 7 Days Wave Matrix */}
          <div style={{ alignItems: "stretch", display: "flex", width: "100%" }}>
            {/* Day Labels Column */}
            <div
              style={{
                display: "grid",
                flexShrink: 0,
                gap: "2px",
                gridTemplateRows: "repeat(7, minmax(0, 1fr))",
                width: "24px",
              }}
            >
              {["", "Mon", "", "Wed", "", "Fri", ""].map((label, idx) => (
                <span
                  key={idx}
                  style={{
                    alignItems: "center",
                    color: "var(--foreground)",
                    display: "flex",
                    fontFamily: "var(--font-geist-mono)",
                    fontSize: "clamp(6.5px, 1.2vw, 9px)",
                    lineHeight: "1",
                    opacity: 0.7,
                  }}
                >
                  {label}
                </span>
              ))}
            </div>

            {/* Interactive Contribution Tiles Grid */}
            <motion.div
              initial={instantDone ? { clipPath: "inset(-14px -10px -14px -10px)" } : { clipPath: "inset(-14px 100% -14px -10px)" }}
              animate={
                instantDone
                  ? { clipPath: "inset(-14px -10px -14px -10px)" }
                  : isResetting
                    ? { clipPath: "inset(-14px 100% -14px -10px)" }
                    : { clipPath: "inset(-14px -10px -14px -10px)" }
              }
              transition={instantDone || isResetting ? { duration: 0 } : { delay: 5.45, duration: 1.28, ease: CAD_EASE }}
              onMouseLeave={() => {
                setHoveredCell(null);
                setTooltip(null);
              }}
              style={{
                display: "grid",
                flex: 1,
                gap: "2px",
                gridTemplateColumns: `repeat(${Math.max(weeks.length, 53)}, minmax(0, 1fr))`,
                minWidth: 0,
              }}
            >
              {weeks.map((week, wIndex) => (
                <div
                  key={wIndex}
                  style={{
                    display: "grid",
                    gap: "2px",
                    gridTemplateRows: "repeat(7, minmax(0, 1fr))",
                    minWidth: 0,
                  }}
                >
                  {week.map((day, dIndex) => {
                    const colDist =
                      switchWave?.direction === "rtl"
                        ? Math.max(weeks.length - 1, 52) - wIndex
                        : wIndex;
                    const switchDelayMs = colDist * 14 + dIndex * 6;
                    const switchAnimName =
                      switchWave && !shouldReduceMotion
                        ? switchWave.id % 2 === 0
                          ? "cadSwitchWaveA"
                          : "cadSwitchWaveB"
                        : undefined;

                    const WAVE_RADIUS = 3.6;
                    let dist = Infinity;
                    let wave = 0;
                    if (hoveredCell && !shouldReduceMotion) {
                      dist = Math.hypot(wIndex - hoveredCell.w, dIndex - hoveredCell.d);
                      if (dist < WAVE_RADIUS) {
                        const t = 1 - dist / WAVE_RADIUS;
                        wave = 0.5 * (1 - Math.cos(Math.PI * t));
                      }
                    }

                    const isCenter =
                      hoveredCell !== null &&
                      hoveredCell.w === wIndex &&
                      hoveredCell.d === dIndex;
                    const scale = 1 + wave * 0.52;
                    const liftY = -(wave * 5);
                    const zIndex = wave > 0 ? Math.round(10 + wave * 30) : isCenter ? 20 : 1;
                    const delayMs = hoveredCell && wave > 0 ? Math.round(dist * 16) : 0;

                    const countBg =
                      day.level === 0
                        ? "transparent"
                        : day.level === 1
                        ? "color-mix(in srgb, var(--foreground) 10%, transparent)"
                        : day.level === 2
                        ? "color-mix(in srgb, var(--foreground) 22%, transparent)"
                        : day.level === 3
                        ? "color-mix(in srgb, var(--foreground) 40%, transparent)"
                        : "color-mix(in srgb, var(--foreground) 78%, transparent)";

                    return (
                      <div
                        key={dIndex}
                        onMouseEnter={(e) => {
                          setHoveredCell({ w: wIndex, d: dIndex });
                          if (!day.date || !chartRef.current) {
                            setTooltip(null);
                            return;
                          }
                          const containerRect = chartRef.current.getBoundingClientRect();
                          const cellRect = e.currentTarget.getBoundingClientRect();
                          setTooltip({
                            count: day.count,
                            date: day.date,
                            x: cellRect.left - containerRect.left + cellRect.width / 2,
                            y: cellRect.top - containerRect.top,
                          });
                        }}
                        style={{
                          animation: switchAnimName
                            ? `${switchAnimName} 520ms cubic-bezier(0.22, 1.35, 0.36, 1) ${switchDelayMs}ms backwards`
                            : undefined,
                          alignItems: "center",
                          aspectRatio: "1 / 1",
                          backgroundColor:
                            wave > 0
                              ? "var(--background)"
                              : metricViewMode === "count"
                              ? countBg
                              : "transparent",
                          backgroundImage:
                            metricViewMode === "hatch" ? getCadHatchStyle(day.level) : "none",
                          border: `1px solid ${
                            isCenter
                              ? "var(--foreground)"
                              : wave > 0.35
                                ? "var(--nav-link)"
                                : metricViewMode === "count" && day.count > 0
                                ? "color-mix(in srgb, var(--foreground) 30%, var(--line-stroke-accent))"
                                : "var(--line-stroke-accent)"
                          }`,
                          borderRadius: "1.5px",
                          boxShadow:
                            wave > 0.05
                              ? `0 ${(2 + wave * 8).toFixed(1)}px ${(4 + wave * 12).toFixed(1)}px -2px rgba(0, 0, 0, ${(0.16 + wave * 0.34).toFixed(2)})`
                              : "none",
                          cursor: day.date ? "pointer" : "default",
                          display: "flex",
                          justifyContent: "center",
                          position: "relative",
                          transform:
                            wave > 0
                              ? `translate3d(0, ${liftY.toFixed(2)}px, 0) scale(${scale.toFixed(3)})`
                              : "translate3d(0, 0, 0) scale(1)",
                          transition: `transform 260ms cubic-bezier(0.22, 1.35, 0.36, 1) ${delayMs}ms, box-shadow 260ms ease ${delayMs}ms, border-color 180ms ease, background-color 180ms ease`,
                          willChange: switchWave || wave > 0 ? "transform, box-shadow" : "auto",
                          zIndex,
                        }}
                      >
                        {metricViewMode === "count" && (
                          <span
                            style={{
                              alignItems: "center",
                              color:
                                day.level === 4
                                  ? "var(--background)"
                                  : day.count > 0
                                    ? "var(--foreground)"
                                    : "var(--nav-link)",
                              display: "flex",
                              fontFamily: "var(--font-geist-mono)",
                              fontSize: day.count >= 10 ? "clamp(4.5px, 0.85vw, 6.5px)" : "clamp(5px, 0.95vw, 7.5px)",
                              fontWeight: day.count > 0 ? 700 : 400,
                              height: "100%",
                              justifyContent: "center",
                              letterSpacing: day.count >= 10 ? "-0.04em" : "0",
                              lineHeight: 1,
                              opacity: day.count > 0 ? 1 : 0.3,
                              pointerEvents: "none",
                              userSelect: "none",
                              width: "100%",
                            }}
                          >
                            {day.count > 0 ? day.count : "·"}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </motion.div>
          </div>
        </div>

        {/* CAD Legend & Metadata Bar */}
        <div
          style={{
            alignItems: "center",
            borderTop: "1px dashed var(--line-stroke)",
            color: "var(--nav-link-hover)",
            display: "flex",
            fontSize: "9px",
            justifyContent: "space-between",
            letterSpacing: "0.05em",
            paddingTop: "8px",
          }}
        >
          <div style={{ alignItems: "center", display: "flex", gap: "16px" }}>
            <span>
              {metricViewMode === "hatch"
                ? "CAD HATCHING SPECIFICATION"
                : "CAD NUMERIC SPECIFICATION"}
            </span>
            <span>•</span>
            <span>TOTAL: {totalContributions !== null ? `${totalContributions} COMMITS` : "365 DAYS SYNCED"}</span>
          </div>
          <span>GRID: 52_WEEKS x 7_DAYS</span>
        </div>

        {/* CAD Hatching Symbol Legend & Spec Callouts */}
        <div
          style={{
            borderTop: "1px dashed var(--line-stroke)",
            display: "grid",
            gap: "8px",
            gridTemplateColumns: "repeat(auto-fit, minmax(125px, 1fr))",
            marginTop: "10px",
            paddingTop: "10px",
          }}
        >
          {CAD_COMMIT_LEGEND.map((item, idx) => (
            <CommitLegendCard
              key={item.code}
              code={
                metricViewMode === "hatch"
                  ? item.code
                  : idx === 0
                  ? "CNT_0 // INACTIVE"
                  : idx === 1
                  ? "CNT_1 // LOW (1-2)"
                  : idx === 2
                  ? "CNT_2 // MED (3-5)"
                  : idx === 3
                  ? "CNT_3 // HIGH (6-9)"
                  : "CNT_4 // PEAK (10+)"
              }
              commits={item.commits}
              fill={item.fill}
              letterSpacing={item.letterSpacing}
              rectOpacity={item.rectOpacity}
              mode={metricViewMode}
              level={idx}
            />
          ))}
        </div>
      </div>

      {/* Custom Tooltip — rendered outside scroll container to avoid clipping */}
      <AnimatePresence>
        {tooltip && (
          <div
            style={{
              left: tooltip.x,
              pointerEvents: "none",
              position: "absolute",
              top: tooltip.y - 12,
              transform: "translate(-50%, -100%)",
              zIndex: 50,
            }}
          >
            <motion.div
              initial={{ opacity: 0, y: 4, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 2, scale: 0.96 }}
              transition={{ duration: 0.14, ease: "easeOut" }}
              style={{
                alignItems: "center",
                backgroundColor: "var(--foreground)",
                borderRadius: "4px",
                boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
                color: "var(--background)",
                display: "flex",
                flexDirection: "column",
                fontFamily: "var(--font-geist-mono)",
                fontSize: "11px",
                gap: "2px",
                letterSpacing: "0.03em",
                padding: "6px 10px",
                position: "relative",
                whiteSpace: "nowrap",
              }}
            >
              <span style={{ fontWeight: 700 }}>
                {tooltip.count} {tooltip.count === 1 ? "contribution" : "contributions"}
              </span>
              <span style={{ fontSize: "9px", opacity: 0.7 }}>
                {(() => {
                  const parts = tooltip.date.split("-");
                  const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
                  return d.toLocaleDateString("en-US", { day: "numeric", month: "short", weekday: "short", year: "numeric" });
                })()}
              </span>
              {/* Tooltip Arrow */}
              <div
                style={{
                  backgroundColor: "var(--foreground)",
                  bottom: "-4px",
                  height: "8px",
                  left: "50%",
                  position: "absolute",
                  transform: "translateX(-50%) rotate(45deg)",
                  width: "8px",
                }}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      </div>
    </CadDraftBox>
  );
}

function getCadGreetingText() {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return "Good Morning";
  if (hour >= 12 && hour < 17) return "Good Afternoon";
  return "Good Evening";
}

/* ── CAD ABOUT ME SECTION ── */
type InsightRangeKey = "24h" | "7d" | "30d" | "90d" | "all";

interface InsightSeriesPoint {
  axisLabel: string;
  fullLabel: string;
  views: number;
  visitors: number;
}

interface InsightPayload {
  source?: "vercel" | "fallback";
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
  series: InsightSeriesPoint[];
}

const DEFAULT_INSIGHTS: InsightPayload = {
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
};

function buildSmoothCurvePath(pts: Array<{ x: number; y: number }>): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
  let d = `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

function CadInsights() {
  const [range, setRange] = useState<InsightRangeKey>("7d");
  const [data, setData] = useState<InsightPayload>(DEFAULT_INSIGHTS);
  const [activeIndex, setActiveIndex] = useState<number>(2);
  const hasTrackedRef = useRef(false);

  useEffect(() => {
    if (hasTrackedRef.current) return;
    hasTrackedRef.current = true;
    try {
      const key = "portfolio_insight_vid";
      let vid = window.localStorage.getItem(key);
      let isNew = false;
      if (!vid) {
        vid = `v_${Math.random().toString(36).slice(2)}_${Date.now().toString(36)}`;
        window.localStorage.setItem(key, vid);
        isNew = true;
      }
      void fetch("/api/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visitorId: vid, isNew }),
      });
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/insights?range=${range}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: InsightPayload | null) => {
        if (!cancelled && payload && Array.isArray(payload.series)) {
          setData(payload);
          setActiveIndex(Math.min(2, Math.max(0, payload.series.length - 1)));
        }
      })
      .catch(() => {
        // keep current snapshot
      });
    return () => {
      cancelled = true;
    };
  }, [range]);

  const ranges: Array<{ key: InsightRangeKey; label: string }> = [
    { key: "24h", label: "24H" },
    { key: "7d", label: "7D" },
    { key: "30d", label: "30D" },
    { key: "90d", label: "90D" },
    { key: "all", label: "ALL" },
  ];

  const chartW = 720;
  const chartH = 165;
  const padTop = 14;
  const padBottom = 10;
  const plotH = chartH - padTop - padBottom;
  const maxVal = Math.max(
    1,
    ...data.series.map((p) => Math.max(p.views, p.visitors))
  );

  const viewPts = data.series.map((p, i) => ({
    x: data.series.length > 1 ? (i / (data.series.length - 1)) * chartW : chartW / 2,
    y: padTop + plotH - (p.views / (maxVal * 1.12)) * plotH,
  }));

  const visitorPts = data.series.map((p, i) => ({
    x: data.series.length > 1 ? (i / (data.series.length - 1)) * chartW : chartW / 2,
    y: padTop + plotH - (p.visitors / (maxVal * 1.12)) * plotH,
  }));

  const viewPath = buildSmoothCurvePath(viewPts);
  const visitorPath = buildSmoothCurvePath(visitorPts);
  const areaPath =
    viewPts.length > 0
      ? `${viewPath} L ${viewPts[viewPts.length - 1].x.toFixed(2)} ${chartH} L ${viewPts[0].x.toFixed(2)} ${chartH} Z`
      : "";

  const clampedIdx = Math.min(activeIndex, Math.max(0, data.series.length - 1));
  const activePoint = data.series[clampedIdx];
  const activeViewPt = viewPts[clampedIdx];
  const activeVisitorPt = visitorPts[clampedIdx];

  const totalDevices = Math.max(
    1,
    data.devices.desktop + data.devices.mobile + data.devices.tablet
  );
  const desktopPct = Math.round((data.devices.desktop / totalDevices) * 100);
  const mobilePct = Math.round((data.devices.mobile / totalDevices) * 100);
  const tabletPct = Math.max(0, 100 - desktopPct - mobilePct);

  const renderDelta = (delta: number) => {
    const isUp = delta >= 0;
    return (
      <span
        style={{
          border: "1px solid var(--line-stroke-accent)",
          color: isUp ? "#22c55e" : "var(--nav-link)",
          fontSize: "9px",
          letterSpacing: "0.06em",
          padding: "1px 5px",
        }}
      >
        {isUp ? "+" : "-"}
        {Math.abs(delta).toFixed(1)}%
      </span>
    );
  };

  return (
    <CadDraftBox
      id="insights"
      trigger="view"
      strokeDuration={1.45}
      style={{
        fontFamily: "var(--font-geist-mono)",
        fontSize: "12px",
        marginTop: "24px",
      }}
    >
      <CadDimensionLabel />

      {/* CAD Header Bar */}
      <div
        style={{
          alignItems: "center",
          backgroundColor: "var(--line-fill-accent)",
          borderBottom: "1px solid var(--line-stroke-accent)",
          color: "var(--nav-link-hover)",
          display: "flex",
          flexWrap: "wrap",
          fontSize: "10px",
          gap: "8px",
          justifyContent: "space-between",
          letterSpacing: "0.1em",
          padding: "8px 14px",
        }}
      >
        <div style={{ alignItems: "center", display: "flex", gap: "8px" }}>
          <span
            style={{
              backgroundColor: "#22c55e",
              borderRadius: "50%",
              display: "inline-block",
              height: "6px",
              width: "6px",
            }}
          />
          <span>SPEC_DATA // INSIGHTS_TELEMETRY</span>
        </div>

        {/* Range Switcher */}
        <div style={{ alignItems: "center", display: "flex", gap: "8px" }}>
          <span style={{ color: "var(--nav-link)", fontSize: "9px" }}>{data.rangeLabel}</span>
          <div
            style={{
              border: "1px solid var(--line-stroke-accent)",
              display: "inline-flex",
            }}
          >
            {ranges.map((r, i) => {
              const isSelected = range === r.key;
              return (
                <button
                  key={r.key}
                  type="button"
                  onClick={() => {
                    playPenClickSound();
                    setRange(r.key);
                  }}
                  style={{
                    backgroundColor: isSelected ? "var(--foreground)" : "transparent",
                    border: "none",
                    borderRight:
                      i < ranges.length - 1 ? "1px solid var(--line-stroke-accent)" : "none",
                    color: isSelected ? "var(--background)" : "var(--nav-link)",
                    cursor: "pointer",
                    fontFamily: "var(--font-geist-mono)",
                    fontSize: "9px",
                    fontWeight: isSelected ? 700 : 500,
                    letterSpacing: "0.08em",
                    padding: "3px 7px",
                    transition: "background-color 140ms ease, color 140ms ease",
                  }}
                >
                  {r.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3-Column CAD Spec Metrics */}
      <div
        style={{
          borderBottom: "1px dashed var(--line-stroke)",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
        }}
      >
        {[
          { code: "01", label: "VISITORS", value: data.visitors, delta: data.visitorsDelta },
          { code: "02", label: "PAGE_VIEWS", value: data.views, delta: data.viewsDelta },
          { code: "03", label: "NEW_VISITORS", value: data.newVisitors, delta: data.newVisitorsDelta },
        ].map((kpi, idx) => (
          <div
            key={kpi.label}
            style={{
              borderRight: idx < 2 ? "1px solid var(--line-stroke)" : "none",
              display: "flex",
              flexDirection: "column",
              gap: "6px",
              padding: "12px 14px",
            }}
          >
            <div
              style={{
                alignItems: "center",
                color: "var(--nav-link)",
                display: "flex",
                fontSize: "9px",
                justifyContent: "space-between",
                letterSpacing: "0.1em",
              }}
            >
              <span>
                {kpi.code} {"//"} {kpi.label}
              </span>
              {renderDelta(kpi.delta)}
            </div>
            <span
              style={{
                color: "var(--foreground)",
                fontSize: "22px",
                fontWeight: 700,
                letterSpacing: "-0.02em",
                lineHeight: 1.1,
              }}
            >
              {kpi.value}
            </span>
          </div>
        ))}
      </div>

      {/* CAD Vector Signal Plot */}
      <div
        style={{
          borderBottom: "1px dashed var(--line-stroke)",
          display: "flex",
          flexDirection: "column",
          gap: "10px",
          padding: "14px",
        }}
      >
        <div
          style={{
            alignItems: "center",
            display: "flex",
            flexWrap: "wrap",
            gap: "10px",
            justifyContent: "space-between",
          }}
        >
          <div style={{ alignItems: "center", display: "flex", gap: "14px" }}>
            <div style={{ alignItems: "center", display: "flex", gap: "6px" }}>
              <span
                style={{
                  backgroundColor: "var(--foreground)",
                  display: "inline-block",
                  height: "2px",
                  width: "12px",
                }}
              />
              <span style={{ color: "var(--nav-link)", fontSize: "9px", letterSpacing: "0.08em" }}>
                VIEWS
              </span>
            </div>
            <div style={{ alignItems: "center", display: "flex", gap: "6px" }}>
              <span
                style={{
                  borderTop: "2px dashed #22c55e",
                  display: "inline-block",
                  height: "0px",
                  width: "12px",
                }}
              />
              <span style={{ color: "var(--nav-link)", fontSize: "9px", letterSpacing: "0.08em" }}>
                VISITORS
              </span>
            </div>
          </div>

          {activePoint && (
            <div
              style={{
                backgroundColor: "var(--line-fill-accent)",
                border: "1px solid var(--line-stroke-accent)",
                color: "var(--foreground)",
                fontSize: "9.5px",
                letterSpacing: "0.06em",
                padding: "2px 8px",
              }}
            >
              {activePoint.fullLabel.toUpperCase()} · V:{activePoint.views} · U:{activePoint.visitors}
            </div>
          )}
        </div>

        {/* SVG Blueprint Grid + Curves */}
        <div style={{ position: "relative", width: "100%" }}>
          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            preserveAspectRatio="none"
            style={{ display: "block", height: "140px", overflow: "visible", width: "100%" }}
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              if (rect.width <= 0 || data.series.length <= 1) return;
              const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
              const nearest = Math.round(ratio * (data.series.length - 1));
              if (nearest !== activeIndex) {
                setActiveIndex(nearest);
              }
            }}
          >
            <defs>
              <linearGradient id="cadInsightsViewsArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--foreground)" stopOpacity="0.14" />
                <stop offset="100%" stopColor="var(--foreground)" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Horizontal CAD Grid Lines */}
            {[0.25, 0.5, 0.75, 1].map((t) => (
              <line
                key={t}
                x1={0}
                y1={chartH * t}
                x2={chartW}
                y2={chartH * t}
                stroke="var(--line-stroke)"
                strokeDasharray="3 4"
                strokeWidth="1"
              />
            ))}

            {/* Area Fill */}
            {areaPath && <path d={areaPath} fill="url(#cadInsightsViewsArea)" />}

            {/* Active Vertical Crosshair */}
            {activeViewPt && (
              <line
                x1={activeViewPt.x}
                y1={0}
                x2={activeViewPt.x}
                y2={chartH}
                stroke="var(--line-stroke-accent)"
                strokeDasharray="2 2"
                strokeWidth="1"
              />
            )}

            {/* Views Curve */}
            {viewPath && (
              <path
                d={viewPath}
                fill="none"
                stroke="var(--foreground)"
                strokeLinecap="round"
                strokeWidth="1.8"
              />
            )}

            {/* Visitors Dashed Curve */}
            {visitorPath && (
              <path
                d={visitorPath}
                fill="none"
                stroke="#22c55e"
                strokeDasharray="5 4"
                strokeLinecap="round"
                strokeWidth="1.6"
              />
            )}

            {/* CAD Square Node Markers */}
            {activeViewPt && (
              <rect
                x={activeViewPt.x - 3.5}
                y={activeViewPt.y - 3.5}
                width="7"
                height="7"
                fill="var(--foreground)"
                stroke="var(--background)"
                strokeWidth="1.5"
              />
            )}
            {activeVisitorPt && (
              <rect
                x={activeVisitorPt.x - 3}
                y={activeVisitorPt.y - 3}
                width="6"
                height="6"
                fill="#22c55e"
                stroke="var(--background)"
                strokeWidth="1.5"
              />
            )}
          </svg>
        </div>

        {/* X-Axis Labels */}
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          {data.series.map((pt, i) => (
            <button
              key={`${pt.axisLabel}-${i}`}
              type="button"
              onClick={() => setActiveIndex(i)}
              style={{
                background: "transparent",
                border: "none",
                color: i === clampedIdx ? "var(--foreground)" : "var(--nav-link)",
                cursor: "pointer",
                fontFamily: "var(--font-geist-mono)",
                fontSize: "9px",
                fontWeight: i === clampedIdx ? 700 : 500,
                letterSpacing: "0.08em",
                padding: 0,
              }}
            >
              {pt.axisLabel}
            </button>
          ))}
        </div>
      </div>

      {/* CAD Device Proportion Bar + Footer */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "8px",
          padding: "10px 14px",
        }}
      >
        <div
          style={{
            display: "flex",
            height: "5px",
            overflow: "hidden",
            width: "100%",
          }}
        >
          <div style={{ backgroundColor: "var(--foreground)", width: `${desktopPct}%` }} />
          <div style={{ backgroundColor: "#22c55e", width: `${mobilePct}%` }} />
          <div style={{ backgroundColor: "var(--nav-link)", width: `${tabletPct}%` }} />
        </div>

        <div
          style={{
            alignItems: "center",
            display: "flex",
            flexWrap: "wrap",
            fontSize: "9.5px",
            gap: "12px",
            justifyContent: "space-between",
          }}
        >
          <div style={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: "14px" }}>
            {[
              { label: "DESKTOP", count: data.devices.desktop, pct: desktopPct, dot: "var(--foreground)" },
              { label: "MOBILE", count: data.devices.mobile, pct: mobilePct, dot: "#22c55e" },
              { label: "TABLET", count: data.devices.tablet, pct: tabletPct, dot: "var(--nav-link)" },
            ].map((dev) => (
              <div key={dev.label} style={{ alignItems: "center", display: "flex", gap: "5px" }}>
                <span style={{ backgroundColor: dev.dot, display: "inline-block", height: "6px", width: "6px" }} />
                <span style={{ color: "var(--nav-link)", letterSpacing: "0.06em" }}>{dev.label}</span>
                <span style={{ color: "var(--foreground)", fontWeight: 600 }}>{dev.count}</span>
                <span style={{ color: "var(--nav-link)" }}>({dev.pct}%)</span>
              </div>
            ))}
          </div>

          <span style={{ color: "var(--nav-link)", fontSize: "9px", letterSpacing: "0.08em" }}>
            {data.source === "vercel" ? "SYS.ANALYTICS // VERCEL" : "SYS.ANALYTICS // IN-HOUSE"}
          </span>
        </div>
      </div>
    </CadDraftBox>
  );
}

function CadAboutMe() {
  const [greeting, setGreeting] = useState("Good Evening");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setGreeting(getCadGreetingText());
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <CadDraftBox
      id="about"
      trigger="view"
      strokeDuration={1.45}
      style={{
        fontFamily: "var(--font-geist-mono)",
        fontSize: "12px",
        marginTop: "16px",
      }}
    >
      <CadDimensionLabel />

      {/* Header Bar */}
      <div
        style={{
          alignItems: "center",
          backgroundColor: "var(--line-fill-accent)",
          borderBottom: "1px solid var(--line-stroke-accent)",
          color: "var(--nav-link-hover)",
          display: "flex",
          fontSize: "10px",
          justifyContent: "space-between",
          letterSpacing: "0.1em",
          padding: "5px 14px",
        }}
      >
        <div style={{ alignItems: "center", display: "flex", gap: "8px" }}>
          <span style={{ backgroundColor: "#22c55e", borderRadius: "50%", display: "inline-block", height: "6px", width: "6px" }} />
          <span>SPEC_DATA // ABOUT_SCHEMA</span>
        </div>
        <span>NODE: ABOUT_ME</span>
      </div>

      {/* Compact Greeting & Bio */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "4px",
          padding: "10px 14px",
        }}
      >
        <div
          style={{
            alignItems: "baseline",
            display: "flex",
            flexWrap: "wrap",
            gap: "8px",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              color: "var(--foreground)",
              fontSize: "14px",
              fontWeight: 700,
              letterSpacing: "-0.02em",
              lineHeight: "1.3",
            }}
          >
            {greeting}, I&apos;m Parminder{" "}
            <span style={{ animation: "wave 2.5s infinite", display: "inline-block", fontSize: "14px", transformOrigin: "70% 70%" }}>👋</span>
          </div>
          <span
            style={{
              color: "var(--nav-link)",
              fontSize: "10px",
              letterSpacing: "0.04em",
            }}
          >
            Full-Stack Developer · Founder of Kosh
          </span>
        </div>

        <p
          style={{
            color: "var(--nav-link-hover)",
            fontSize: "11px",
            lineHeight: "1.5",
            margin: 0,
          }}
        >
          Building fast, clean web and mobile products with React, Node.js, and cloud-native architectures.
        </p>
      </div>
    </CadDraftBox>
  );
}

const TESTIMONIAL_TWEET_URLS: string[] = [
  "https://x.com/prnvprshnt/status/2137993872752148825?LW=9QGsdBxOhdWaiczLI-g&s=20",
  "https://x.com/aligunesimv/status/2135343915679068436?2A=1ADFcRGFCiqWhKr7YDg&s=20",
  "https://x.com/ankit_twt/status/2133783700584464690?Ob=O5ZdzSd3-JM9VXeWTeo&s=20",
  "https://x.com/raigenlabs/status/2133655891123810470?2N=IxzuIrxVEStNe16XeRE&s=20",
  "https://x.com/raigenlabs/status/2133625257324101795?9W=F0yhI8NewvTzjKEEZJM&s=20",
  "https://x.com/radiumcoders/status/2124844373666050078?SJ=81pDJq0AlCoftx4dX4A&s=20",
  // Add more X post URLs here anytime — they automatically join the infinite loop.
];

interface LiveTweetTestimonial {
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

function parseFallbackTweet(rawUrl: string, idx: number): LiveTweetTestimonial {
  try {
    const parsed = new URL(rawUrl);
    const match = parsed.pathname.match(/^\/([^/]+)\/status\/(\d+)/);
    if (match) {
      return {
        ok: false,
        id: match[2],
        url: `https://x.com/${match[1]}/status/${match[2]}`,
        authorName: null,
        handle: `@${match[1]}`,
        avatar: null,
        text: null,
        createdAt: null,
        verified: false,
        likes: null,
      };
    }
  } catch {
    // ignore malformed url
  }
  return {
    ok: false,
    id: `post-${idx}`,
    url: rawUrl,
    authorName: null,
    handle: null,
    avatar: null,
    text: null,
    createdAt: null,
    verified: false,
    likes: null,
  };
}

function CadTestimonials() {
  const [tweets, setTweets] = useState<LiveTweetTestimonial[]>(() =>
    TESTIMONIAL_TWEET_URLS.map((url, idx) => parseFallbackTweet(url, idx))
  );
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all(
      TESTIMONIAL_TWEET_URLS.map((url, idx) =>
        fetch(`/api/x-embed?url=${encodeURIComponent(url)}`)
          .then((res) => (res.ok ? res.json() : null))
          .then((data: LiveTweetTestimonial | null) => data ?? parseFallbackTweet(url, idx))
          .catch(() => parseFallbackTweet(url, idx))
      )
    ).then((results) => {
      if (!cancelled) {
        setTweets(results);
        setLoaded(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Ensure each half-track fills wide screens seamlessly even with 1–2 posts
  const repeatCount = Math.max(1, Math.ceil(4 / Math.max(1, tweets.length)));
  const halfTrack: LiveTweetTestimonial[] = [];
  for (let r = 0; r < repeatCount; r++) {
    halfTrack.push(...tweets);
  }
  const loopItems = [...halfTrack, ...halfTrack];

  const formatTweetDate = (raw: string | null) => {
    if (!raw) return null;
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return null;
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  return (
    <CadDraftBox
      id="testimonials"
      trigger="view"
      strokeDuration={1.45}
      style={{
        fontFamily: "var(--font-geist-mono)",
        fontSize: "12px",
        marginTop: "24px",
      }}
    >
      <CadDimensionLabel />

      {/* Header Bar */}
      <div
        style={{
          alignItems: "center",
          backgroundColor: "var(--line-fill-accent)",
          borderBottom: "1px solid var(--line-stroke-accent)",
          color: "var(--nav-link-hover)",
          display: "flex",
          fontSize: "10px",
          justifyContent: "space-between",
          letterSpacing: "0.1em",
          padding: "6px 14px",
        }}
      >
        <div style={{ alignItems: "center", display: "flex", gap: "8px" }}>
          <span
            style={{
              backgroundColor: "#22c55e",
              borderRadius: "50%",
              display: "inline-block",
              height: "6px",
              width: "6px",
            }}
          />
          <span>SPEC_DATA // TESTIMONIALS</span>
        </div>
        <span>
          {String(TESTIMONIAL_TWEET_URLS.length).padStart(2, "0")}_X_POSTS · LOOP
        </span>
      </div>

      {/* Infinite Marquee Loop of Real X Posts (pauses on hover) */}
      <div
        className="cad-testimonial-marquee scrollbar-hide"
        style={{
          overflow: "hidden",
          position: "relative",
          width: "100%",
        }}
      >
        {/* Subtle left/right fade edges */}
        <div
          aria-hidden="true"
          style={{
            background: "linear-gradient(90deg, var(--background) 0%, transparent 100%)",
            bottom: 0,
            left: 0,
            pointerEvents: "none",
            position: "absolute",
            top: 0,
            width: "36px",
            zIndex: 5,
          }}
        />
        <div
          aria-hidden="true"
          style={{
            background: "linear-gradient(270deg, var(--background) 0%, transparent 100%)",
            bottom: 0,
            pointerEvents: "none",
            position: "absolute",
            right: 0,
            top: 0,
            width: "36px",
            zIndex: 5,
          }}
        />

        <div className="cad-testimonial-track">
          {loopItems.map((tweet, idx) => {
            const dateText = formatTweetDate(tweet.createdAt);
            return (
              <a
                key={`${tweet.id}-${idx}`}
                href={tweet.url}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  backgroundColor: "var(--background)",
                  border: "1px solid var(--line-stroke-accent)",
                  display: "flex",
                  flexDirection: "column",
                  flexShrink: 0,
                  gap: "7px",
                  justifyContent: "space-between",
                  padding: "9px 12px",
                  textDecoration: "none",
                  transition: "border-color 160ms ease, background-color 160ms ease",
                  width: "290px",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = "var(--line-fill-accent)";
                  e.currentTarget.style.borderColor = "var(--foreground)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = "var(--background)";
                  e.currentTarget.style.borderColor = "var(--line-stroke-accent)";
                }}
              >
                {/* Top Author Row */}
                <div
                  style={{
                    alignItems: "center",
                    display: "flex",
                    gap: "8px",
                    justifyContent: "space-between",
                  }}
                >
                  <div style={{ alignItems: "center", display: "flex", gap: "8px", minWidth: 0 }}>
                    {tweet.avatar ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={tweet.avatar}
                        alt={tweet.authorName ?? tweet.handle ?? "X user"}
                        width={24}
                        height={24}
                        style={{
                          border: "1px solid var(--line-stroke-accent)",
                          borderRadius: "50%",
                          flexShrink: 0,
                          objectFit: "cover",
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          alignItems: "center",
                          backgroundColor: "var(--line-fill-accent)",
                          border: "1px solid var(--line-stroke-accent)",
                          borderRadius: "50%",
                          color: "var(--foreground)",
                          display: "flex",
                          flexShrink: 0,
                          height: "24px",
                          justifyContent: "center",
                          width: "24px",
                        }}
                      >
                        <XIcon />
                      </div>
                    )}
                    <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
                      <span
                        style={{
                          color: "var(--foreground)",
                          fontFamily: "var(--font-geist-sans)",
                          fontSize: "12px",
                          fontWeight: 700,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {tweet.authorName ?? tweet.handle ?? "X Post"}
                      </span>
                      {tweet.handle && (
                        <span
                          style={{
                            color: "var(--nav-link)",
                            fontSize: "9.5px",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {tweet.handle}
                        </span>
                      )}
                    </div>
                  </div>
                  <span style={{ color: "var(--nav-link)", flexShrink: 0 }}>
                    <XIcon />
                  </span>
                </div>

                {/* Live Tweet Content */}
                {!loaded && !tweet.ok ? (
                  <div
                    style={{
                      color: "var(--nav-link)",
                      fontSize: "10px",
                      letterSpacing: "0.06em",
                      padding: "8px 0",
                    }}
                  >
                    SYNCING X POST...
                  </div>
                ) : tweet.ok && tweet.text ? (
                  <p
                    style={{
                      color: "var(--nav-link-hover)",
                      display: "-webkit-box",
                      fontFamily: "var(--font-geist-sans)",
                      fontSize: "11px",
                      lineHeight: "1.4",
                      margin: 0,
                      overflow: "hidden",
                      WebkitBoxOrient: "vertical",
                      WebkitLineClamp: 3,
                      whiteSpace: "pre-line",
                    }}
                  >
                    {tweet.text}
                  </p>
                ) : (
                  <p
                    style={{
                      color: "var(--nav-link)",
                      fontFamily: "var(--font-geist-sans)",
                      fontSize: "11px",
                      lineHeight: "1.4",
                      margin: 0,
                    }}
                  >
                    Live post preview unavailable — click to view on X.
                  </p>
                )}

                {/* Footer Metadata */}
                <div
                  style={{
                    alignItems: "center",
                    borderTop: "1px dashed var(--line-stroke)",
                    color: "var(--nav-link)",
                    display: "flex",
                    fontSize: "9px",
                    justifyContent: "space-between",
                    letterSpacing: "0.05em",
                    paddingTop: "6px",
                  }}
                >
                  <span>
                    {dateText ?? (tweet.likes !== null ? `${tweet.likes} LIKES` : "X.COM")}
                    {dateText && tweet.likes !== null ? ` · ${tweet.likes} LIKES` : ""}
                  </span>
                  <span style={{ color: "var(--foreground)" }}>VIEW ON X ↗</span>
                </div>
              </a>
            );
          })}
        </div>
      </div>
    </CadDraftBox>
  );
}

function CadHeroCanvas() {
  const { draftEpoch, instantDone, isResetting } = useCadDraft();
  const isDrawing = !instantDone && !isResetting;

  return (
    <div
      style={{
        height: "260px",
        overflow: "hidden",
        position: "relative",
        width: "100%",
      }}
    >
      {/* Hero image — pencil sketch wipe settling into full tonal depth */}
      <motion.div
        initial={
          instantDone
            ? { clipPath: "inset(0 0% 0 0)", filter: "grayscale(0%) contrast(1) brightness(1)" }
            : { clipPath: "inset(0 100% 0 0)", filter: "grayscale(100%) contrast(1.85) brightness(1.06)" }
        }
        animate={
          instantDone
            ? { clipPath: "inset(0 0% 0 0)", filter: "grayscale(0%) contrast(1) brightness(1)" }
            : isResetting
              ? { clipPath: "inset(0 100% 0 0)", filter: "grayscale(100%) contrast(1.85) brightness(1.06)" }
              : { clipPath: "inset(0 0% 0 0)", filter: "grayscale(0%) contrast(1) brightness(1)" }
        }
        transition={
          instantDone || isResetting
            ? { duration: 0 }
            : {
                clipPath: { delay: 1.12, duration: 1.42, ease: CAD_EASE },
                filter: { delay: 2.45, duration: 1.08, ease: "easeOut" },
              }
        }
        style={{ inset: 0, position: "absolute" }}
      >
        <Image
          src="/hero-art.jpg"
          alt="Hero artwork"
          fill
          style={{ objectFit: "cover", objectPosition: "center 30%" }}
          priority
          fetchPriority="high"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        />
      </motion.div>

      {/* Diagonal pencil hatching shading pass during hand-sketch reveal */}
      {isDrawing && (
        <motion.div
          key={`hero-hatch-${draftEpoch}`}
          aria-hidden="true"
          initial={{ clipPath: "inset(0 100% 0 0)", opacity: 0 }}
          animate={{ clipPath: "inset(0 0% 0 0)", opacity: [0, 0.9, 0.9, 0] }}
          transition={{
            clipPath: { delay: 1.12, duration: 1.42, ease: CAD_EASE },
            opacity: { delay: 1.12, duration: 2.05, times: [0, 0.15, 0.68, 1] },
          }}
          style={{
            backgroundImage:
              "repeating-linear-gradient(-45deg, transparent 0 3px, color-mix(in srgb, var(--foreground) 22%, transparent) 3px 4px)",
            inset: 0,
            pointerEvents: "none",
            position: "absolute",
            zIndex: 5,
          }}
        />
      )}

      {/* Subtle gradient fade at the bottom */}
      <div
        style={{
          background:
            "linear-gradient(to bottom, transparent 60%, var(--background) 100%)",
          inset: 0,
          pointerEvents: "none",
          position: "absolute",
          zIndex: 6,
        }}
      />

      {/* CAD construction frame + diagonal drafting guides */}
      {isDrawing && (
        <motion.svg
          key={`hero-frame-${draftEpoch}`}
          aria-hidden="true"
          initial={{ opacity: 1 }}
          animate={{ opacity: [1, 1, 0] }}
          transition={{
            delay: 0.55,
            duration: 2.68,
            times: [0, 0.72, 1],
            ease: "easeOut",
          }}
          style={{
            height: "calc(100% + 1px)",
            inset: "-0.5px",
            overflow: "visible",
            pointerEvents: "none",
            position: "absolute",
            width: "calc(100% + 1px)",
            zIndex: 12,
          }}
        >
          <motion.rect
            x={0}
            y={0}
            width="100%"
            height="100%"
            fill="none"
            stroke="var(--foreground)"
            strokeWidth={1.1}
            strokeOpacity={0.62}
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ delay: 0.55, duration: 1.15, ease: CAD_EASE }}
          />
          <motion.line
            x1="0"
            y1="0"
            x2="100%"
            y2="100%"
            stroke="var(--foreground)"
            strokeWidth={0.75}
            initial={{ pathLength: 0, strokeOpacity: 0 }}
            animate={{ pathLength: 1, strokeOpacity: [0, 0.22, 0] }}
            transition={{
              pathLength: { delay: 0.66, duration: 0.88, ease: CAD_EASE },
              strokeOpacity: { delay: 0.66, duration: 2.1, times: [0, 0.25, 1] },
            }}
          />
          <motion.line
            x1="100%"
            y1="0"
            x2="0"
            y2="100%"
            stroke="var(--foreground)"
            strokeWidth={0.75}
            initial={{ pathLength: 0, strokeOpacity: 0 }}
            animate={{ pathLength: 1, strokeOpacity: [0, 0.22, 0] }}
            transition={{
              pathLength: { delay: 0.84, duration: 0.88, ease: CAD_EASE },
              strokeOpacity: { delay: 0.84, duration: 1.95, times: [0, 0.25, 1] },
            }}
          />
        </motion.svg>
      )}

      {/* Graduated CAD Drafting Scale + Mechanical pencil nib tracing the top hero ruler */}
      {isDrawing && (
        <>
          <DraftingScaleRuler
            key={`hero-ruler-${draftEpoch}`}
            edge="top"
            insetMode
            delay={0.55}
            duration={0.9}
          />
          <motion.div
            key={`hero-nib-${draftEpoch}`}
            aria-hidden="true"
            initial={{ left: "0%", opacity: 0 }}
            animate={{ left: "100%", opacity: [0, 1, 1, 0] }}
            transition={{
              left: { delay: 0.55, duration: 0.84, ease: "linear" },
              opacity: { delay: 0.55, duration: 0.92, times: [0, 0.1, 0.85, 1] },
            }}
            style={{
              pointerEvents: "none",
              position: "absolute",
              top: "14px",
              zIndex: 28,
            }}
          >
            <DraftPencilNib size={15} />
          </motion.div>
        </>
      )}

      {/* FIG label */}
      <motion.span
        initial={instantDone ? { opacity: 1 } : { opacity: 0 }}
        animate={instantDone ? { opacity: 1 } : isResetting ? { opacity: 0 } : { opacity: 1 }}
        transition={instantDone || isResetting ? { duration: 0 } : { delay: 2.75, duration: 0.55 }}
        style={{
          bottom: "8px",
          color: "var(--line-stroke-accent)",
          fontFamily: "var(--font-geist-mono)",
          fontSize: "9px",
          letterSpacing: "0.1em",
          position: "absolute",
          right: "12px",
          zIndex: 8,
        }}
      >
        FIG_001
      </motion.span>

      {/* Live drafting status / skip / redraw control */}
      <CadDraftStatusControl />
    </div>
  );
}

function playHireSound() {
  playPenClickSound();
}

function HeroNameNote({
  draftEpoch,
  instantDone,
  isResetting,
}: {
  draftEpoch: number;
  instantDone: boolean;
  isResetting: boolean;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const slotState = useCadWriteSlot({
    minDelayMs: 2700,
    priority: 10,
    ref,
    requireBoxReady: false,
    totalDurationMs: 1520,
    trigger: "mount",
  });

  const isRevealed = instantDone || slotState === "active" || slotState === "done";
  const skipAnimation = instantDone || (slotState === "done" && isResetting);

  return (
    <div
      ref={ref}
      className={clsx("hidden", "md:block")}
      style={{
        height: "80px",
        left: "105px",
        pointerEvents: "none",
        position: "absolute",
        top: "0px",
        width: "270px",
        zIndex: 20,
      }}
    >
      <svg width="100%" height="100%" style={{ overflow: "visible" }}>
        {instantDone ? (
          <>
            <path
              d="M 0,60 L 30,30 L 270,30"
              fill="none"
              stroke="var(--line-stroke-accent)"
              strokeWidth="1"
            />
            <circle cx="0" cy="60" r="2" fill="var(--line-stroke-accent)" />
          </>
        ) : (
          <>
            <motion.circle
              key={`name-dot-${draftEpoch}`}
              cx="0"
              cy="60"
              r="2"
              fill="var(--line-stroke-accent)"
              initial={{ scale: 0, opacity: 0 }}
              animate={isRevealed ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
              transition={isResetting || skipAnimation ? { duration: 0 } : { duration: 0.22, ease: "easeOut" }}
              style={{ transformOrigin: "0px 60px" }}
            />
            <motion.path
              key={`name-line-${draftEpoch}`}
              d="M 0,60 L 30,30 L 270,30"
              fill="none"
              stroke="var(--line-stroke-accent)"
              strokeWidth="1"
              initial={{ pathLength: 0 }}
              animate={isRevealed ? { pathLength: 1 } : { pathLength: 0 }}
              transition={isResetting || skipAnimation ? { duration: 0 } : { delay: 0.08, duration: 0.42, ease: CAD_EASE }}
            />
          </>
        )}
      </svg>

      {/* Name: Parminder Singh resting on top of the line */}
      {instantDone ? (
        <span
          className={caveat.className}
          style={{
            bottom: "52px",
            color: "var(--foreground)",
            fontSize: "32px",
            left: "35px",
            lineHeight: "1",
            position: "absolute",
            whiteSpace: "nowrap",
          }}
        >
          Parminder Singh
        </span>
      ) : (
        <span
          className={caveat.className}
          style={{
            bottom: "52px",
            color: "var(--foreground)",
            fontSize: "32px",
            left: "35px",
            lineHeight: "1",
            position: "absolute",
            whiteSpace: "nowrap",
          }}
        >
          <motion.span
            initial={{ clipPath: "inset(-30% 100% -30% -4%)" }}
            animate={
              isRevealed
                ? { clipPath: "inset(-30% -6% -30% -4%)" }
                : { clipPath: "inset(-30% 100% -30% -4%)" }
            }
            transition={
              isResetting || skipAnimation
                ? { duration: 0 }
                : { delay: 0.36, duration: 1.06, ease: [0.32, 0.04, 0.24, 1] }
            }
            style={{ display: "inline-block" }}
          >
            Parminder Singh
          </motion.span>
          {slotState === "active" && (
            <motion.span
              key={`name-nib-${draftEpoch}`}
              aria-hidden="true"
              initial={{ left: "0%", opacity: 0, y: -4 }}
              animate={{
                left: ["0%", "100%"],
                opacity: [0, 1, 1, 1, 0],
                y: [-4, 0, -2.5, 1.5, -2, 1, -6],
              }}
              transition={{
                left: { delay: 0.36, duration: 1.06, ease: [0.32, 0.04, 0.24, 1] },
                opacity: {
                  delay: 0.36,
                  duration: 1.12,
                  times: [0, 0.08, 0.85, 0.94, 1],
                },
                y: { delay: 0.36, duration: 1.06, ease: "easeInOut" },
              }}
              style={{
                bottom: "15%",
                pointerEvents: "none",
                position: "absolute",
                zIndex: 30,
              }}
            >
              <DraftPencilNib size={16} />
            </motion.span>
          )}
        </span>
      )}

      {/* Subtitle below line: Available for freelance */}
      <span
        className={caveat.className}
        style={{
          color: "var(--foreground)",
          fontSize: "21px",
          fontWeight: 500,
          left: "35px",
          lineHeight: "1.1",
          position: "absolute",
          top: "34px",
          whiteSpace: "nowrap",
        }}
      >
        {instantDone ? (
          <motion.a
            href="mailto:hello@parminder.pro?subject=Freelance%20Project%20Inquiry%20%E2%80%94%20Parminder%20Singh&body=Hi%20Parminder%2C%0A%0AI%20have%20a%20project%20and%20would%20love%20to%20work%20with%20you.%0A%0ABest%20regards%2C"
            title="Available for freelance - send email"
            aria-label="Available for freelance - send email to Parminder Singh"
            onClick={playHireSound}
            whileHover={{ y: -1, opacity: 1 }}
            whileTap={{ scale: 0.96 }}
            style={{
              color: "var(--foreground)",
              cursor: "pointer",
              display: "inline-block",
              pointerEvents: "auto",
              textDecoration: "none",
            }}
          >
            Available for freelance
          </motion.a>
        ) : (
          <motion.a
            href="mailto:hello@parminder.pro?subject=Freelance%20Project%20Inquiry%20%E2%80%94%20Parminder%20Singh&body=Hi%20Parminder%2C%0A%0AI%20have%20a%20project%20and%20would%20love%20to%20work%20with%20you.%0A%0ABest%20regards%2C"
            title="Available for freelance - send email"
            aria-label="Available for freelance - send email to Parminder Singh"
            onClick={playHireSound}
            whileHover={{ y: -1, opacity: 1 }}
            whileTap={{ scale: 0.96 }}
            style={{
              color: "var(--foreground)",
              cursor: "pointer",
              display: "inline-block",
              pointerEvents: "auto",
              textDecoration: "none",
            }}
          >
            <motion.span
              initial={{ clipPath: "inset(-30% 100% -30% -4%)" }}
              animate={
                isRevealed
                  ? { clipPath: "inset(-30% -6% -30% -4%)" }
                  : { clipPath: "inset(-30% 100% -30% -4%)" }
              }
              transition={
                isResetting || skipAnimation
                  ? { duration: 0 }
                  : { delay: 0.72, duration: 0.85, ease: [0.32, 0.04, 0.24, 1] }
              }
              style={{ display: "inline-block" }}
            >
              Available for freelance
            </motion.span>
          </motion.a>
        )}
      </span>
    </div>
  );
}

function HeroHireMeNote({
  draftEpoch,
  instantDone,
  isResetting,
}: {
  draftEpoch: number;
  instantDone: boolean;
  isResetting: boolean;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const slotState = useCadWriteSlot({
    minDelayMs: 2700,
    priority: 20,
    ref,
    requireBoxReady: false,
    totalDurationMs: 1100,
    trigger: "mount",
  });

  const isRevealed = instantDone || slotState === "active" || slotState === "done";
  const skipAnimation = instantDone || (slotState === "done" && isResetting);

  return (
    <div
      ref={ref}
      className={clsx("hidden", "md:block")}
      style={{
        height: "80px",
        left: "-120px",
        pointerEvents: "none",
        position: "absolute",
        top: "-45px",
        width: "140px",
        zIndex: 20,
      }}
    >
      <svg width="100%" height="100%" style={{ overflow: "visible" }}>
        {instantDone ? (
          <>
            <circle cx="138" cy="65" r="2" fill="var(--line-stroke-accent)" />
            <path
              d="M 138,65 L 105,32 L 15,32"
              fill="none"
              stroke="var(--line-stroke-accent)"
              strokeWidth="1"
            />
          </>
        ) : (
          <>
            <motion.circle
              key={`hire-dot-${draftEpoch}`}
              cx="138"
              cy="65"
              r="2"
              fill="var(--line-stroke-accent)"
              initial={{ scale: 0, opacity: 0 }}
              animate={isRevealed ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
              transition={isResetting || skipAnimation ? { duration: 0 } : { duration: 0.22, ease: "easeOut" }}
              style={{ transformOrigin: "138px 65px" }}
            />
            <motion.path
              key={`hire-line-${draftEpoch}`}
              d="M 138,65 L 105,32 L 15,32"
              fill="none"
              stroke="var(--line-stroke-accent)"
              strokeWidth="1"
              initial={{ pathLength: 0 }}
              animate={isRevealed ? { pathLength: 1 } : { pathLength: 0 }}
              transition={isResetting || skipAnimation ? { duration: 0 } : { delay: 0.08, duration: 0.4, ease: CAD_EASE }}
            />
          </>
        )}
      </svg>

      {/* Normal handwritten note resting on the line just like Age and Name */}
      {instantDone ? (
        <span
          className={caveat.className}
          style={{
            bottom: "50px",
            color: "var(--foreground)",
            fontSize: "28px",
            lineHeight: "1",
            position: "absolute",
            right: "38px",
            whiteSpace: "nowrap",
          }}
        >
          <a
            href="mailto:hello@parminder.pro?subject=Hiring%20Inquiry%20%E2%80%94%20Parminder%20Singh&body=Hi%20Parminder%2C%0A%0AI%20came%20across%20your%20portfolio%20and%20would%20love%20to%20discuss%20an%20opportunity%20with%20you.%0A%0ABest%20regards%2C"
            title="Send email to Parminder (hello@parminder.pro)"
            aria-label="Hire me - send email to Parminder Singh"
            style={{
              color: "inherit",
              pointerEvents: "auto",
              textDecoration: "none",
            }}
          >
            Hire me
          </a>
        </span>
      ) : (
        <span
          className={caveat.className}
          style={{
            bottom: "50px",
            color: "var(--foreground)",
            fontSize: "28px",
            lineHeight: "1",
            position: "absolute",
            right: "38px",
            whiteSpace: "nowrap",
          }}
        >
          <a
            href="mailto:hello@parminder.pro?subject=Hiring%20Inquiry%20%E2%80%94%20Parminder%20Singh&body=Hi%20Parminder%2C%0A%0AI%20came%20across%20your%20portfolio%20and%20would%20love%20to%20discuss%20an%20opportunity%20with%20you.%0A%0ABest%20regards%2C"
            title="Send email to Parminder (hello@parminder.pro)"
            aria-label="Hire me - send email to Parminder Singh"
            style={{
              color: "inherit",
              pointerEvents: "auto",
              textDecoration: "none",
            }}
          >
            <motion.span
              initial={{ clipPath: "inset(-30% 100% -30% -4%)" }}
              animate={
                isRevealed
                  ? { clipPath: "inset(-30% -6% -30% -4%)" }
                  : { clipPath: "inset(-30% 100% -30% -4%)" }
              }
              transition={
                isResetting || skipAnimation
                  ? { duration: 0 }
                  : { delay: 0.32, duration: 0.75, ease: [0.32, 0.04, 0.24, 1] }
              }
              style={{ display: "inline-block" }}
            >
              Hire me
            </motion.span>
          </a>
          {slotState === "active" && (
            <motion.span
              key={`hire-nib-${draftEpoch}`}
              aria-hidden="true"
              initial={{ left: "0px", opacity: 0, y: -3 }}
              animate={{
                left: ["0px", "65px"],
                opacity: [0, 1, 1, 1, 0],
                y: [-3, 0, -2, 1, -2, -5],
              }}
              transition={{
                left: { delay: 0.32, duration: 0.75, ease: [0.32, 0.04, 0.24, 1] },
                opacity: { delay: 0.32, duration: 0.82, times: [0, 0.1, 0.82, 0.92, 1] },
                y: { delay: 0.32, duration: 0.75, ease: "easeInOut" },
              }}
              style={{
                bottom: "15%",
                pointerEvents: "none",
                position: "absolute",
                zIndex: 30,
              }}
            >
              <DraftPencilNib size={16} />
            </motion.span>
          )}
        </span>
      )}
    </div>
  );
}

function HeroAgeNote({
  draftEpoch,
  instantDone,
  isResetting,
}: {
  draftEpoch: number;
  instantDone: boolean;
  isResetting: boolean;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const slotState = useCadWriteSlot({
    minDelayMs: 2700,
    priority: 30,
    ref,
    requireBoxReady: false,
    totalDurationMs: 1050,
    trigger: "mount",
  });

  const isRevealed = instantDone || slotState === "active" || slotState === "done";
  const skipAnimation = instantDone || (slotState === "done" && isResetting);

  return (
    <div
      ref={ref}
      className={clsx("hidden", "md:block")}
      style={{
        bottom: "-25px",
        height: "70px",
        left: "-140px",
        pointerEvents: "none",
        position: "absolute",
        width: "150px",
        zIndex: 20,
      }}
    >
      <svg width="100%" height="100%" style={{ overflow: "visible" }}>
        {instantDone ? (
          <>
            <path
              d="M 140,15 L 85,55 L 0,55"
              fill="none"
              stroke="var(--line-stroke-accent)"
              strokeWidth="1"
            />
            <circle cx="140" cy="15" r="2" fill="var(--line-stroke-accent)" />
          </>
        ) : (
          <>
            <motion.circle
              key={`age-dot-${draftEpoch}`}
              cx="140"
              cy="15"
              r="2"
              fill="var(--line-stroke-accent)"
              initial={{ scale: 0, opacity: 0 }}
              animate={isRevealed ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
              transition={isResetting || skipAnimation ? { duration: 0 } : { duration: 0.22, ease: "easeOut" }}
              style={{ transformOrigin: "140px 15px" }}
            />
            <motion.path
              key={`age-line-${draftEpoch}`}
              d="M 140,15 L 85,55 L 0,55"
              fill="none"
              stroke="var(--line-stroke-accent)"
              strokeWidth="1"
              initial={{ pathLength: 0 }}
              animate={isRevealed ? { pathLength: 1 } : { pathLength: 0 }}
              transition={isResetting || skipAnimation ? { duration: 0 } : { delay: 0.08, duration: 0.34, ease: CAD_EASE }}
            />
          </>
        )}
      </svg>

      {instantDone ? (
        <span
          className={caveat.className}
          style={{
            bottom: "18px",
            color: "var(--foreground)",
            fontSize: "28px",
            left: "8px",
            lineHeight: "1",
            position: "absolute",
            whiteSpace: "nowrap",
          }}
        >
          23
        </span>
      ) : (
        <span
          className={caveat.className}
          style={{
            bottom: "18px",
            color: "var(--foreground)",
            fontSize: "28px",
            left: "8px",
            lineHeight: "1",
            position: "absolute",
            whiteSpace: "nowrap",
          }}
        >
          <motion.span
            initial={{ clipPath: "inset(-30% 100% -30% -4%)" }}
            animate={
              isRevealed
                ? { clipPath: "inset(-30% -6% -30% -4%)" }
                : { clipPath: "inset(-30% 100% -30% -4%)" }
            }
            transition={
              isResetting || skipAnimation
                ? { duration: 0 }
                : { delay: 0.32, duration: 0.62, ease: [0.32, 0.04, 0.24, 1] }
            }
            style={{ display: "inline-block" }}
          >
            23
          </motion.span>
          {slotState === "active" && (
            <motion.span
              key={`age-nib-${draftEpoch}`}
              aria-hidden="true"
              initial={{ left: "0%", opacity: 0, y: -3 }}
              animate={{
                left: ["0%", "100%"],
                opacity: [0, 1, 1, 1, 0],
                y: [-3, 0, -2, 1.5, -4],
              }}
              transition={{
                left: { delay: 0.32, duration: 0.62, ease: [0.32, 0.04, 0.24, 1] },
                opacity: {
                  delay: 0.32,
                  duration: 0.68,
                  times: [0, 0.1, 0.82, 0.94, 1],
                },
                y: { delay: 0.32, duration: 0.62, ease: "easeInOut" },
              }}
              style={{
                bottom: "15%",
                pointerEvents: "none",
                position: "absolute",
                zIndex: 30,
              }}
            >
              <DraftPencilNib size={14} />
            </motion.span>
          )}
        </span>
      )}
    </div>
  );
}

type SheetPos = { col: 0 | 1 | 2 | 3 | 4 | 5; row: 0 | 1 | 2 };

const SHEET_X_OFFSETS = [-7.8, -115.4, -223.0, -338.8, -450.3, -561.9] as const;
const SHEET_Y_OFFSETS = [-3.9, -115.4, -227.3] as const;

const CLICK_COUNT_REACTIONS: SheetPos[] = [
  { col: 3, row: 0 }, // 1 click: Happy sparkle smile
  { col: 4, row: 0 }, // 2 clicks: Super happy star
  { col: 5, row: 0 }, // 3 clicks: Blushing heart
  { col: 3, row: 1 }, // 4 clicks: Cry / sad tear
  { col: 5, row: 1 }, // 5 clicks: Surprised (!)
  { col: 5, row: 2 }, // 6 clicks: Tears of joy
  { col: 4, row: 2 }, // 7 clicks: Dizzy / confused (?)
  { col: 4, row: 1 }, // 8 clicks: Angry / fired up
  { col: 3, row: 2 }, // 9 clicks: Sleepy (zZZ)
];

function getGazeGridPos(dx: number, dy: number): SheetPos {
  const threshold = 48;
  const col: 0 | 1 | 2 = dx < -threshold ? 0 : dx > threshold ? 2 : 1;
  const row: 0 | 1 | 2 = dy < -threshold ? 0 : dy > threshold ? 2 : 1;
  return { col, row };
}

function CadHeroProfileTarget() {
  const { draftEpoch, instantDone, isResetting } = useCadDraft();
  const isDrawing = !instantDone && !isResetting;
  const [gazePos, setGazePos] = useState<SheetPos>({ col: 1, row: 1 });
  const [reactionPos, setReactionPos] = useState<SheetPos | null>(null);
  const [bounceKey, setBounceKey] = useState(0);
  const profileCircleRef = useRef<HTMLDivElement | null>(null);
  const burstCountRef = useRef(0);
  const burstTimerRef = useRef<number | null>(null);
  const resetReactionTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const el = profileCircleRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const next = getGazeGridPos(e.clientX - cx, e.clientY - cy);
      setGazePos((prev) =>
        prev.col === next.col && prev.row === next.row ? prev : next
      );
    };

    const handlePointerLeave = () => {
      setGazePos({ col: 1, row: 1 });
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.addEventListener("mouseleave", handlePointerLeave);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("mouseleave", handlePointerLeave);
      if (burstTimerRef.current !== null) window.clearTimeout(burstTimerRef.current);
      if (resetReactionTimerRef.current !== null) window.clearTimeout(resetReactionTimerRef.current);
    };
  }, []);

  const handleProfileClick = () => {
    playProfileSwitchSound();

    if (burstTimerRef.current !== null) window.clearTimeout(burstTimerRef.current);
    if (resetReactionTimerRef.current !== null) window.clearTimeout(resetReactionTimerRef.current);

    burstCountRef.current += 1;
    const idx = (burstCountRef.current - 1) % CLICK_COUNT_REACTIONS.length;
    setReactionPos(CLICK_COUNT_REACTIONS[idx]);
    setBounceKey((prev) => prev + 1);

    burstTimerRef.current = window.setTimeout(() => {
      burstCountRef.current = 0;
    }, 550);

    resetReactionTimerRef.current = window.setTimeout(() => {
      setReactionPos(null);
    }, 1000);
  };

  return (
    <div
      style={{
        alignItems: "center",
        borderRadius: "50%",
        bottom: "0",
        display: "flex",
        height: "120px",
        justifyContent: "center",
        left: "10px",
        position: "absolute",
        transform: "translateY(50%)",
        width: "120px",
        zIndex: 10,
      }}
    >
      {/* Circular background pocket cleared on the drawing sheet */}
      <motion.div
        aria-hidden="true"
        initial={instantDone ? { opacity: 1 } : { opacity: 0 }}
        animate={instantDone ? { opacity: 1 } : isResetting ? { opacity: 0 } : { opacity: 1 }}
        transition={instantDone || isResetting ? { duration: 0 } : { delay: 1.55, duration: 0.44 }}
        style={{
          backgroundColor: "var(--background)",
          borderRadius: "50%",
          inset: 0,
          pointerEvents: "none",
          position: "absolute",
        }}
      />

      {/* Settled outer dashed ring */}
      <motion.div
        aria-hidden="true"
        initial={instantDone ? { opacity: 1 } : { opacity: 0 }}
        animate={instantDone ? { opacity: 1 } : isResetting ? { opacity: 0 } : { opacity: 1 }}
        transition={instantDone || isResetting ? { duration: 0 } : { delay: 2.68, duration: 0.5 }}
        style={{
          border: "1px dashed var(--line-stroke-accent)",
          borderRadius: "50%",
          inset: 0,
          pointerEvents: "none",
          position: "absolute",
        }}
      />

      {/* Drafting compass arm + circumference trace */}
      {isDrawing && (
        <motion.svg
          key={`compass-${draftEpoch}`}
          aria-hidden="true"
          width="120"
          height="120"
          viewBox="0 0 120 120"
          initial={{ opacity: 1 }}
          animate={{ opacity: [1, 1, 0] }}
          transition={{
            delay: 1.6,
            duration: 1.6,
            times: [0, 0.78, 1],
          }}
          style={{
            inset: 0,
            overflow: "visible",
            pointerEvents: "none",
            position: "absolute",
            zIndex: 18,
          }}
        >
          {/* Compass pivot crosshair */}
          <g stroke="var(--foreground)" strokeWidth="0.9" opacity="0.55">
            <line x1="55" y1="60" x2="65" y2="60" />
            <line x1="60" y1="55" x2="60" y2="65" />
          </g>

          {/* Circle arc drawn clockwise from 12 o'clock */}
          <motion.circle
            cx="60"
            cy="60"
            r="59.5"
            fill="none"
            stroke="var(--foreground)"
            strokeWidth="1.1"
            strokeOpacity="0.68"
            transform="rotate(-90 60 60)"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ delay: 1.7, duration: 1.12, ease: CAD_EASE }}
          />

          {/* Orbiting compass radius leg & graphite point */}
          <motion.g
            initial={{ rotate: 0, opacity: 0 }}
            animate={{ rotate: 360, opacity: [0, 1, 1, 0] }}
            transition={{
              rotate: { delay: 1.7, duration: 1.12, ease: CAD_EASE },
              opacity: { delay: 1.65, duration: 1.24, times: [0, 0.08, 0.86, 1] },
            }}
            style={{ transformOrigin: "60px 60px" }}
          >
            <line
              x1="60"
              y1="60"
              x2="60"
              y2="1"
              stroke="var(--foreground)"
              strokeWidth="0.85"
              strokeOpacity="0.4"
              strokeDasharray="2 2"
            />
            <circle cx="60" cy="1" r="2.3" fill="var(--foreground)" />
          </motion.g>
        </motion.svg>
      )}

      {/* CAD-style label on LEFT side: leader line going left to 'Hire me' */}
      <HeroHireMeNote
        draftEpoch={draftEpoch}
        instantDone={instantDone}
        isResetting={isResetting}
      />

      {/* CAD Height Dimension */}
      <div
        className={clsx("hidden", "md:block")}
        style={{
          height: "120px",
          left: "-25px",
          pointerEvents: "none",
          position: "absolute",
          top: "0",
          width: "20px",
        }}
      >
        <svg width="100%" height="100%" style={{ overflow: "visible" }}>
          {instantDone ? (
            <>
              <line x1="25" y1="0" x2="5" y2="0" stroke="var(--line-stroke-accent)" strokeWidth="1" />
              <line x1="25" y1="120" x2="5" y2="120" stroke="var(--line-stroke-accent)" strokeWidth="1" />
              <line x1="10" y1="0" x2="10" y2="120" stroke="var(--line-stroke-accent)" strokeWidth="1" />
              <polygon points="10,0 7,5 13,5" fill="var(--line-stroke-accent)" />
              <polygon points="10,120 7,115 13,115" fill="var(--line-stroke-accent)" />
            </>
          ) : (
            <>
              <motion.line
                key={`dimh-t-${draftEpoch}`}
                x1="25"
                y1="0"
                x2="5"
                y2="0"
                stroke="var(--line-stroke-accent)"
                strokeWidth="1"
                initial={{ pathLength: 0 }}
                animate={isResetting ? { pathLength: 0 } : { pathLength: 1 }}
                transition={isResetting ? { duration: 0 } : { delay: 2.3, duration: 0.32, ease: CAD_EASE }}
              />
              <motion.line
                key={`dimh-b-${draftEpoch}`}
                x1="25"
                y1="120"
                x2="5"
                y2="120"
                stroke="var(--line-stroke-accent)"
                strokeWidth="1"
                initial={{ pathLength: 0 }}
                animate={isResetting ? { pathLength: 0 } : { pathLength: 1 }}
                transition={isResetting ? { duration: 0 } : { delay: 2.4, duration: 0.32, ease: CAD_EASE }}
              />
              <motion.line
                key={`dimh-v-${draftEpoch}`}
                x1="10"
                y1="0"
                x2="10"
                y2="120"
                stroke="var(--line-stroke-accent)"
                strokeWidth="1"
                initial={{ pathLength: 0 }}
                animate={isResetting ? { pathLength: 0 } : { pathLength: 1 }}
                transition={isResetting ? { duration: 0 } : { delay: 2.52, duration: 0.5, ease: CAD_EASE }}
              />
              <motion.polygon
                points="10,0 7,5 13,5"
                fill="var(--line-stroke-accent)"
                initial={{ opacity: 0 }}
                animate={isResetting ? { opacity: 0 } : { opacity: 1 }}
                transition={isResetting ? { duration: 0 } : { delay: 2.9, duration: 0.26 }}
              />
              <motion.polygon
                points="10,120 7,115 13,115"
                fill="var(--line-stroke-accent)"
                initial={{ opacity: 0 }}
                animate={isResetting ? { opacity: 0 } : { opacity: 1 }}
                transition={isResetting ? { duration: 0 } : { delay: 2.9, duration: 0.26 }}
              />
            </>
          )}
        </svg>
        <motion.span
          initial={instantDone ? { opacity: 1 } : { opacity: 0 }}
          animate={instantDone ? { opacity: 1 } : isResetting ? { opacity: 0 } : { opacity: 1 }}
          transition={instantDone || isResetting ? { duration: 0 } : { delay: 2.78, duration: 0.38 }}
          style={{
            backgroundColor: "var(--background)",
            color: "var(--line-stroke-accent)",
            fontFamily: "var(--font-geist-mono)",
            fontSize: "10px",
            left: "10px",
            padding: "0 4px",
            position: "absolute",
            top: "50%",
            transform: "translate(-50%, -50%) rotate(-90deg)",
          }}
        >
          120
        </motion.span>
      </div>

      {/* CAD Width Dimension */}
      <div
        className={clsx("hidden", "md:block")}
        style={{
          bottom: "-25px",
          height: "20px",
          left: "0",
          pointerEvents: "none",
          position: "absolute",
          width: "120px",
        }}
      >
        <svg width="100%" height="100%" style={{ overflow: "visible" }}>
          {instantDone ? (
            <>
              <line x1="0" y1="-5" x2="0" y2="15" stroke="var(--line-stroke-accent)" strokeWidth="1" />
              <line x1="120" y1="-5" x2="120" y2="15" stroke="var(--line-stroke-accent)" strokeWidth="1" />
              <line x1="0" y1="10" x2="120" y2="10" stroke="var(--line-stroke-accent)" strokeWidth="1" />
              <polygon points="0,10 5,7 5,13" fill="var(--line-stroke-accent)" />
              <polygon points="120,10 115,7 115,13" fill="var(--line-stroke-accent)" />
            </>
          ) : (
            <>
              <motion.line
                key={`dimw-l-${draftEpoch}`}
                x1="0"
                y1="-5"
                x2="0"
                y2="15"
                stroke="var(--line-stroke-accent)"
                strokeWidth="1"
                initial={{ pathLength: 0 }}
                animate={isResetting ? { pathLength: 0 } : { pathLength: 1 }}
                transition={isResetting ? { duration: 0 } : { delay: 2.42, duration: 0.32, ease: CAD_EASE }}
              />
              <motion.line
                key={`dimw-r-${draftEpoch}`}
                x1="120"
                y1="-5"
                x2="120"
                y2="15"
                stroke="var(--line-stroke-accent)"
                strokeWidth="1"
                initial={{ pathLength: 0 }}
                animate={isResetting ? { pathLength: 0 } : { pathLength: 1 }}
                transition={isResetting ? { duration: 0 } : { delay: 2.52, duration: 0.32, ease: CAD_EASE }}
              />
              <motion.line
                key={`dimw-h-${draftEpoch}`}
                x1="0"
                y1="10"
                x2="120"
                y2="10"
                stroke="var(--line-stroke-accent)"
                strokeWidth="1"
                initial={{ pathLength: 0 }}
                animate={isResetting ? { pathLength: 0 } : { pathLength: 1 }}
                transition={isResetting ? { duration: 0 } : { delay: 2.64, duration: 0.5, ease: CAD_EASE }}
              />
              <motion.polygon
                points="0,10 5,7 5,13"
                fill="var(--line-stroke-accent)"
                initial={{ opacity: 0 }}
                animate={isResetting ? { opacity: 0 } : { opacity: 1 }}
                transition={isResetting ? { duration: 0 } : { delay: 3.02, duration: 0.26 }}
              />
              <motion.polygon
                points="120,10 115,7 115,13"
                fill="var(--line-stroke-accent)"
                initial={{ opacity: 0 }}
                animate={isResetting ? { opacity: 0 } : { opacity: 1 }}
                transition={isResetting ? { duration: 0 } : { delay: 3.02, duration: 0.26 }}
              />
            </>
          )}
        </svg>
        <motion.span
          initial={instantDone ? { opacity: 1 } : { opacity: 0 }}
          animate={instantDone ? { opacity: 1 } : isResetting ? { opacity: 0 } : { opacity: 1 }}
          transition={instantDone || isResetting ? { duration: 0 } : { delay: 2.9, duration: 0.38 }}
          style={{
            backgroundColor: "var(--background)",
            color: "var(--line-stroke-accent)",
            fontFamily: "var(--font-geist-mono)",
            fontSize: "10px",
            left: "50%",
            padding: "0 4px",
            position: "absolute",
            top: "10px",
            transform: "translate(-50%, -50%)",
          }}
        >
          120
        </motion.span>
      </div>

      {/* CAD-style label with handwritten name */}
      <HeroNameNote
        draftEpoch={draftEpoch}
        instantDone={instantDone}
        isResetting={isResetting}
      />

      {/* CAD-style label for Age */}
      <HeroAgeNote
        draftEpoch={draftEpoch}
        instantDone={instantDone}
        isResetting={isResetting}
      />

      {/* Inner solid border + clickable profile photo reveal */}
      <motion.div
        ref={profileCircleRef}
        role="button"
        tabIndex={0}
        data-no-pen-click="true"
        aria-label="React with profile avatar"
        title="Click or multi-click for reactions"
        onClick={handleProfileClick}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleProfileClick();
          }
        }}
        whileTap={{ scale: 0.88 }}
        className={clsx("relative", "overflow-hidden")}
        style={{
          borderRadius: "50%",
          cursor: "pointer",
          height: "104px",
          width: "104px",
        }}
      >
        <motion.div
          initial={
            instantDone
              ? { clipPath: "circle(55% at 50% 50%)", filter: "grayscale(0%) contrast(1) brightness(1)" }
              : { clipPath: "circle(0% at 50% 50%)", filter: "grayscale(100%) contrast(1.85) brightness(1.06)" }
          }
          animate={
            instantDone
              ? { clipPath: "circle(55% at 50% 50%)", filter: "grayscale(0%) contrast(1) brightness(1)" }
              : isResetting
                ? { clipPath: "circle(0% at 50% 50%)", filter: "grayscale(100%) contrast(1.85) brightness(1.06)" }
                : { clipPath: "circle(55% at 50% 50%)", filter: "grayscale(0%) contrast(1) brightness(1)" }
          }
          transition={
            instantDone || isResetting
              ? { duration: 0 }
              : {
                  clipPath: { delay: 2.3, duration: 0.9, ease: CAD_EASE },
                  filter: { delay: 2.92, duration: 0.88, ease: "easeOut" },
                }
          }
          style={{ inset: 0, position: "absolute" }}
        >
          {reactionPos ? (
            <motion.div
              key={`reaction-${bounceKey}`}
              role="img"
              aria-label="Parminder Singh avatar reaction"
              initial={{ scaleX: 1.06, scaleY: 0.9, y: 0 }}
              animate={{
                scaleX: [1.06, 0.96, 1.02, 1],
                scaleY: [0.9, 1.08, 0.97, 1],
                y: [0, -3, 1, 0],
              }}
              transition={{ duration: 0.32, ease: [0.34, 1.56, 0.64, 1] }}
              style={{
                backgroundColor: "var(--background)",
                backgroundImage: 'url("/profile-avatar-sheet.png")',
                backgroundPosition: `${SHEET_X_OFFSETS[reactionPos.col]}px ${SHEET_Y_OFFSETS[reactionPos.row]}px`,
                backgroundRepeat: "no-repeat",
                backgroundSize: "669.8px 334.9px",
                height: "104px",
                imageRendering: "pixelated",
                transformOrigin: "bottom center",
                width: "104px",
              }}
            />
          ) : (
            <div
              role="img"
              aria-label="Parminder Singh cursor-tracking avatar"
              style={{
                backgroundColor: "var(--background)",
                backgroundImage: 'url("/profile-avatar-sheet.png")',
                backgroundPosition: `${SHEET_X_OFFSETS[gazePos.col]}px ${SHEET_Y_OFFSETS[gazePos.row]}px`,
                backgroundRepeat: "no-repeat",
                backgroundSize: "669.8px 334.9px",
                height: "104px",
                imageRendering: "pixelated",
                width: "104px",
              }}
            />
          )}
        </motion.div>

        {/* Inner border circle trace */}
        {isDrawing && (
          <svg
            aria-hidden="true"
            width="104"
            height="104"
            viewBox="0 0 104 104"
            style={{
              inset: 0,
              pointerEvents: "none",
              position: "absolute",
              zIndex: 4,
            }}
          >
            <motion.circle
              key={`inner-ring-${draftEpoch}`}
              cx="52"
              cy="52"
              r="51.5"
              fill="none"
              stroke="var(--foreground)"
              strokeWidth="1"
              strokeOpacity="0.55"
              transform="rotate(-90 52 52)"
              initial={{ pathLength: 0, opacity: 1 }}
              animate={{ pathLength: 1, opacity: [1, 1, 0] }}
              transition={{
                pathLength: { delay: 2.2, duration: 0.84, ease: CAD_EASE },
                opacity: { delay: 2.2, duration: 1.28, times: [0, 0.7, 1] },
              }}
            />
          </svg>
        )}

        {/* Settled inner circle border */}
        <motion.div
          aria-hidden="true"
          initial={instantDone ? { opacity: 1 } : { opacity: 0 }}
          animate={instantDone ? { opacity: 1 } : isResetting ? { opacity: 0 } : { opacity: 1 }}
          transition={instantDone || isResetting ? { duration: 0 } : { delay: 2.82, duration: 0.5 }}
          style={{
            border: "1px solid var(--line-stroke)",
            borderRadius: "50%",
            inset: 0,
            pointerEvents: "none",
            position: "absolute",
            zIndex: 5,
          }}
        />
      </motion.div>
    </div>
  );
}

export default function Page() {
  const { instantDone, isResetting } = useCadDraft();

  return (
    <main style={{ display: "contents" }}>

      {/* ── HERO SECTION ──
          Placed in gridRow: 1 (above the top horizontal band).
          Padding top is 60px to clear the fixed navbar.
      */}
      <section
        className={clsx("relative", "flex", "flex-col")}
        style={{
          gridColumn: "2",
          gridRow: "1",
          minWidth: 0,
          paddingTop: "60px",
        }}
      >
        <CadDraftRule
          axis="x"
          origin="left"
          delay={0.55}
          duration={1.1}
          style={{
            backgroundColor: "var(--line-stroke)",
            bottom: 0,
            height: "1px",
            left: 0,
            position: "absolute",
            right: 0,
            zIndex: 2,
          }}
        />

        {/* Hero artwork canvas */}
        <CadHeroCanvas />

        {/* Profile Target with Compass & Handwritten Leader Notes */}
        <CadHeroProfileTarget />
      </section>

      {/* ── MAIN CONTENT ──
          Placed in gridRow: 5 (below the top horizontal band).
      */}
      <div className={clsx('px-4', 'md:px-5')} style={{ gridColumn: "2", gridRow: "5", minWidth: 0 }}>
        {/* CAD SPECIFICATION TITLE BLOCK (Placed under the profile picture) */}
        <section style={{ paddingBottom: "40px", paddingTop: "75px" }}>
          <CadDraftBox
            trigger="mount"
            delay={2.7}
            strokeDuration={1.45}
            style={{
              fontFamily: "var(--font-geist-mono)",
              fontSize: "12px",
            }}
          >
            <CadDimensionLabel trigger="mount" />


            {/* Header Bar */}
            <div
              style={{
                alignItems: "center",
                backgroundColor: "var(--line-fill-accent)",
                borderBottom: "1px solid var(--line-stroke-accent)",
                color: "var(--nav-link-hover)",
                display: "flex",
                fontSize: "10px",
                justifyContent: "space-between",
                letterSpacing: "0.1em",
                padding: "6px 14px",
              }}
            >
              <div style={{ alignItems: "center", display: "flex", gap: "8px" }}>
                <span style={{ backgroundColor: "#22c55e", borderRadius: "50%", display: "inline-block", height: "6px", width: "6px" }} />
                <span>SPEC_DATA // PERSONAL_METADATA_CARD</span>
              </div>
              <span>REV_01 // SHEET 1 OF 1</span>
            </div>

            {/* Grid Table of Data Fields */}
            <div
              style={{
                display: "grid",
                gap: "0px",
                gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              }}
            >
              {/* Item 1: Role */}
              <div
                style={{
                  borderBottom: "1px solid var(--line-stroke)",
                  borderRight: "1px solid var(--line-stroke)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "2px",
                  padding: "8px 14px",
                }}
              >
                <div style={{ color: "var(--nav-link)", fontSize: "9px", letterSpacing: "0.08em" }}>
                  01 // DESIGNATION
                </div>
                <div style={{ alignItems: "center", color: "var(--foreground)", display: "flex", fontWeight: 500, gap: "8px" }}>
                  <BriefcaseIcon />
                  <span>Building</span>
                  <Link className="text-primary" href="https://swasthya.pro" target="_blank" rel="noopener noreferrer">@Swasthya</Link>
                </div>
              </div>

              {/* Item 2: Location */}
              <div
                style={{
                  borderBottom: "1px solid var(--line-stroke)",
                  borderRight: "1px solid var(--line-stroke)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "2px",
                  padding: "8px 14px",
                }}
              >
                <div style={{ color: "var(--nav-link)", fontSize: "9px", letterSpacing: "0.08em" }}>
                  02 // LOCATION
                </div>
                <div style={{ alignItems: "center", color: "var(--foreground)", display: "flex", fontWeight: 500, gap: "8px" }}>
                  <MapPinIcon />
                  <span>Rajasthan, India </span>
                  <Image
                    src="/india.png"
                    alt="India flag"
                    width={18}
                    height={18}
                  />
                </div>
              </div>

              {/* Item 3: Current Location Time & Comparison */}
              <div
                style={{
                  borderBottom: "1px solid var(--line-stroke)",
                  borderRight: "1px solid var(--line-stroke)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "2px",
                  padding: "8px 14px",
                }}
              >
                <div style={{ color: "var(--nav-link)", fontSize: "9px", letterSpacing: "0.08em" }}>
                  03 // LOCATION TIME (LIVE SYNC)
                </div>
                <div style={{ alignItems: "flex-start", color: "var(--foreground)", display: "flex", gap: "8px" }}>
                  <ClockIcon style={{ marginTop: "2px" }} />
                  <CadTimeTracker />
                </div>
              </div>

              {/* Item 4: Email */}
              <div
                style={{
                  borderBottom: "1px solid var(--line-stroke)",
                  borderRight: "1px solid var(--line-stroke)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "2px",
                  padding: "8px 14px",
                }}
              >
                <div style={{ color: "var(--nav-link)", fontSize: "9px", letterSpacing: "0.08em" }}>
                  04 // EMAIL_COMM
                </div>
                <a
                  href="mailto:hello@parminder.pro"
                  style={{
                    alignItems: "center",
                    color: "var(--foreground)",
                    display: "flex",
                    fontWeight: 500,
                    gap: "8px",
                    textDecoration: "none",
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.color = "var(--nav-link-hover)"}
                  onMouseLeave={(e) => e.currentTarget.style.color = "var(--foreground)"}
                >
                  <MailIcon />
                  <span>hello@parminder.pro</span>
                </a>
              </div>
            </div>
          </CadDraftBox>

          {/* CAD SOCIAL LINKS BAR (Single Horizontal Line) */}
          <CadDraftBox
            trigger="mount"
            delay={3.85}
            strokeDuration={1.26}
            style={{
              fontFamily: "var(--font-geist-mono)",
              fontSize: "11px",
              marginTop: "16px",
            }}
          >
            <div
              style={{
                alignItems: "center",
                display: "flex",
                flexWrap: "wrap",
                gap: "12px",
                justifyContent: "space-between",
                padding: "10px 14px",
              }}
            >
            <CadDimensionLabel trigger="mount" />
            {/* Left Label */}
            <div style={{ alignItems: "center", color: "var(--nav-link)", display: "flex", fontSize: "10px", gap: "8px", letterSpacing: "0.08em" }}>
              <span style={{ color: "var(--line-stroke-accent)" }}>[+]</span>
              <span>SOCIAL_NODES // CONNECT</span>
            </div>

            {/* Single Line Social Buttons */}
            <div
              style={{
                alignItems: "center",
                display: "flex",
                flexWrap: "wrap",
                gap: "8px",
              }}
            >
              {[
                { href: "https://x.com/360parminder", label: "X", icon: <XIcon /> },
                { href: "https://github.com/360Parminder", label: "GitHub", icon: <GithubSocialIcon /> },
                { href: "https://linkedin.com/in/360parminder", label: "LinkedIn", icon: <LinkedinIcon /> },
              ].map((social, idx) => (
                <motion.div
                  key={social.label}
                  initial={instantDone ? { opacity: 1, y: 0 } : { opacity: 0, y: 4 }}
                  animate={
                    instantDone
                      ? { opacity: 1, y: 0 }
                      : isResetting
                        ? { opacity: 0, y: 4 }
                        : { opacity: 1, y: 0 }
                  }
                  transition={
                    instantDone || isResetting
                      ? { duration: 0 }
                      : { delay: 4.48 + idx * 0.09, duration: 0.48, ease: CAD_EASE }
                  }
                >
                  <SocialCard
                    href={social.href}
                    label={social.label}
                    icon={social.icon}
                  />
                </motion.div>
              ))}
            </div>
            </div>
          </CadDraftBox>
          {/* CAD GITHUB CONTRIBUTION CHART */}
          <CadGithubChart />

          {/* CAD ABOUT ME SECTION */}
          <CadAboutMe />

          {/* CAD TESTIMONIALS */}
          <CadTestimonials />

          {/* CAD PROJECTS SCHEMA */}
          <CadProjects />

          {/* CAD PRODUCT & PAYMENT FLOW LAB */}
          <CadProductFlows />

          {/* CAD TECH STACK SPECIFICATION MATRIX */}
          <CadTechStack />

          {/* CAD EXPERIENCE TIMELINE */}
          <CadExperience />

          {/* CAD EDUCATION TIMELINE */}
          {/* <CadEducation /> */}

          {/* CAD INSIGHTS CARD */}
          <CadInsights />

          {/* INSPIRED BY */}
          <CadDraftBox
            trigger="view"
            strokeDuration={1.45}
            style={{
              fontFamily: "var(--font-geist-mono)",
              fontSize: "12px",
              marginTop: "24px",
            }}
          >
            <CadDimensionLabel />


            {/* Header Bar */}
            <div
              style={{
                alignItems: "center",
                backgroundColor: "var(--line-fill-accent)",
                borderBottom: "1px solid var(--line-stroke-accent)",
                color: "var(--nav-link-hover)",
                display: "flex",
                fontSize: "10px",
                justifyContent: "space-between",
                letterSpacing: "0.1em",
                padding: "8px 14px",
              }}
            >
              <div style={{ alignItems: "center", display: "flex", gap: "8px" }}>
                <span style={{ backgroundColor: "#ec4899", borderRadius: "50%", display: "inline-block", height: "6px", width: "6px" }} />
                <span>SPEC_DATA // INSPIRED_BY</span>
              </div>
              <span>CREDITS</span>
            </div>

            {/* Content */}
            <div style={{ display: "flex", flexDirection: "column", gap: "12px", padding: "16px 14px" }}>
              <div
                style={{
                  color: "var(--nav-link-hover)",
                  fontSize: "11px",
                  lineHeight: "1.6",
                }}
              >
                This portfolio&apos;s CAD-inspired design language draws inspiration from the incredible work of these creators and their approach to blending engineering aesthetics with web design.
              </div>

              {/* Inspirations Grid */}
              <div
                style={{
                  display: "grid",
                  gap: "0px",
                  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                }}
              >
                {[
                  { link: "https://leerob.com", name: "Lee Robinson", role: "VP of Product @ Vercel" },
                  { link: "https://shud.in", name: "Shu Ding", role: "Engineer @ Vercel" },
                  { link: "https://ui.aceternity.com", name: "Manu Arora", role: "Founder @ Aceternity" },
                  { link: "https://chanhdai.com/", name: "Chánh Đại", role: "Design Engineer @ shadcncraft" },
                  { link: "https://ramx.in/", name: "Ramkrishna Swarnkar", role: "SDE-L1 @ ASBL" },

                ].map((person) => (
                  <a
                    key={person.name}
                    href={person.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      alignItems: "center",
                      backgroundColor: "var(--background)",
                      borderBottom: "1px solid var(--line-stroke)",
                      borderRight: "1px solid var(--line-stroke)",
                      display: "flex",
                      gap: "10px",
                      padding: "12px 14px",
                      textDecoration: "none",
                      transition: "background-color 0.2s ease",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = "var(--line-fill)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = "var(--background)";
                    }}
                  >
                    {/* Favicon */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`https://www.google.com/s2/favicons?domain=${new URL(person.link).hostname}&sz=64`}
                      alt={person.name}
                      width={28}
                      height={28}
                      style={{
                        backgroundColor: "var(--line-fill-accent)",
                        border: "1px solid var(--line-stroke-accent)",
                        borderRadius: "50%",
                        flexShrink: 0,
                        height: "28px",
                        objectFit: "cover",
                        width: "28px",
                      }}
                    />

                    <div style={{ display: "flex", flexDirection: "column", gap: "1px" }}>
                      <span style={{ color: "var(--foreground)", fontSize: "12px", fontWeight: 600 }}>
                        {person.name}
                      </span>
                      <span style={{ color: "var(--nav-link)", fontSize: "9px", letterSpacing: "0.03em" }}>
                        {person.role}
                      </span>
                    </div>

                    {/* External link icon */}
                    <svg
                      width="10"
                      height="10"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="var(--nav-link)"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={{ flexShrink: 0, marginLeft: "auto" }}
                    >
                      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                      <polyline points="15 3 21 3 21 9" />
                      <line x1="10" y1="14" x2="21" y2="3" />
                    </svg>
                  </a>
                ))}
              </div>
            </div>

            {/* Footer */}
            <div
              style={{
                alignItems: "center",
                borderTop: "1px dashed var(--line-stroke)",
                color: "var(--nav-link)",
                display: "flex",
                fontSize: "9px",
                justifyContent: "space-between",
                letterSpacing: "0.05em",
                padding: "8px 14px",
              }}
            >
              <span>NODE: INSPIRATIONS // TYPE: ACKNOWLEDGEMENT</span>
              <span>DESIGNED WITH ♥</span>
            </div>
          </CadDraftBox>

          {/* CAD Title Block for Mobile (Hidden on Desktop) */}
          <div className={clsx('flex', '2xl:hidden', 'mt-12', 'mb-8', 'justify-center')}>
            <TitleBlock className="relative" trigger="view" />
          </div>
        </section>
      </div>

    </main>
  );
}