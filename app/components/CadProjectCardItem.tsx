"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "motion/react";
import { getTechLogo } from "../data/techLogos";

export interface ProjectSlide {
  badge: string;
  title: string;
  urlLabel: string;
  image: string;
}

export interface ProjectCardMeta {
  brandColor: string;
  bgGradient: string;
  stars: string;
}

// ── REAL WEBSITE SCREENSHOTS FOR EACH PROJECT ──

function getProjectSlides(projectName: string): ProjectSlide[] {
  switch (projectName) {
    case "Kosh":
      return [
        {
          badge: "HERO",
          title: "Custom Domain Email Platform",
          urlLabel: "kosh.uno",
          image: "/projects/kosh/01-hero-v2.webp",
        },
        {
          badge: "CHAT_WEBMAIL",
          title: "Conversational Thread Experience",
          urlLabel: "kosh.uno · Chat View",
          image: "/projects/kosh/02-chat-webmail-v2.webp",
        },
        {
          badge: "INFRASTRUCTURE",
          title: "Automated DNS & Security Setup",
          urlLabel: "kosh.uno/how-it-works",
          image: "/projects/kosh/03-how-it-works-v2.webp",
        },
        {
          badge: "PRICING",
          title: "Flat Zero Per-Seat Pricing",
          urlLabel: "kosh.uno/pricing",
          image: "/projects/kosh/04-pricing-v2.webp",
        },
      ];

    case "Swasthya":
      return [
        {
          badge: "HERO",
          title: "Smart Health & Medication Tracking",
          urlLabel: "swasthya.pro",
          image: "/projects/swasthya/01-hero.webp",
        },
        {
          badge: "APP_SHOWCASE",
          title: "Daily Action & Medication Screens",
          urlLabel: "swasthya.pro/showcase",
          image: "/projects/swasthya/02-showcase.webp",
        },
        {
          badge: "CARE_CIRCLE",
          title: "Family Medication Oversight",
          urlLabel: "swasthya.pro/showcase",
          image: "/projects/swasthya/03-care-circle.webp",
        },
        {
          badge: "CAPABILITIES",
          title: "Activity, Diet & Wellness Suite",
          urlLabel: "swasthya.pro/features",
          image: "/projects/swasthya/04-features.webp",
        },
      ];

    case "Rajdoot":
      return [
        {
          badge: "HERO",
          title: "Messaging APIs for Developers",
          urlLabel: "rajdoot.parminder.pro",
          image: "/projects/rajdoot/01-hero-v2.webp",
        },
        {
          badge: "DASHBOARD",
          title: "Traffic & Delivery Analytics",
          urlLabel: "rajdoot.parminder.pro",
          image: "/projects/rajdoot/02-dashboard-v2.webp",
        },
        {
          badge: "DOCS",
          title: "Developer Guides & SDK Reference",
          urlLabel: "rajdoot.parminder.pro/docs",
          image: "/projects/rajdoot/03-docs-v2.webp",
        },
        {
          badge: "API_REFERENCE",
          title: "REST Messaging Endpoints",
          urlLabel: "rajdoot.parminder.pro/api-reference",
          image: "/projects/rajdoot/04-api-v2.webp",
        },
      ];

    case "ZURL":
    default:
      return [
        {
          badge: "HERO",
          title: "Shorten Your Reach",
          urlLabel: "zurl.parminder.pro",
          image: "/projects/zurl/01-hero.webp",
        },
        {
          badge: "FEATURES",
          title: "Real-Time Analytics & Security",
          urlLabel: "zurl.parminder.pro/#features",
          image: "/projects/zurl/02-features.webp",
        },
        {
          badge: "WORKFLOW",
          title: "Capture, Transform & Monitor",
          urlLabel: "zurl.parminder.pro",
          image: "/projects/zurl/03-workflow.webp",
        },
        {
          badge: "AUTH_PORTAL",
          title: "Dashboard Authentication Portal",
          urlLabel: "zurl.parminder.pro",
          image: "/projects/zurl/04-portal.webp",
        },
      ];
  }
}

// ── CAD PROJECT CARD WITH VERTICAL BOTTOM-TO-TOP SCREENSHOT CAROUSEL ──

export function CadProjectCardItem({
  prj,
  meta,
  index = 0,
}: {
  prj: {
    id: string;
    name: string;
    description: string | string[];
    link: string;
    status: string;
    tech: string[];
  };
  meta: ProjectCardMeta;
  index?: number;
}) {
  const [hovered, setHovered] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [direction, setDirection] = useState(1);

  const slides = getProjectSlides(prj.name);
  const currentSlide = slides[activeSlide] ?? slides[0];
  const displayDesc = Array.isArray(prj.description) ? prj.description[0] : prj.description;

  // Auto-play vertical carousel from bottom to top on hover
  useEffect(() => {
    if (!hovered || slides.length <= 1) return;

    const timer = setInterval(() => {
      setDirection(1);
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 2600);

    return () => clearInterval(timer);
  }, [hovered, slides.length]);

  const handleCycleNext = () => {
    if (slides.length <= 1) return;
    setDirection(1);
    setActiveSlide((prev) => (prev + 1) % slides.length);
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97, y: 44 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.55, delay: index * 0.11, ease: [0.16, 1, 0.3, 1] }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      whileHover={{ y: -2 }}
      style={{
        backgroundColor: "var(--line-fill)",
        border: hovered ? `1px solid ${meta.brandColor}` : "1px solid var(--line-stroke)",
        borderRadius: "12px",
        boxShadow: hovered ? "0 12px 28px -12px rgba(0, 0, 0, 0.35)" : "none",
        display: "flex",
        flexDirection: "column",
        height: "100%",
        padding: "12px",
        transition: "border-color 0.2s ease, box-shadow 0.25s ease",
        userSelect: "none",
      }}
    >
      {/* Top Rounded Preview Container */}
      <div
        onClick={handleCycleNext}
        title={`${currentSlide.title} — click to preview next screen`}
        style={{
          aspectRatio: "16 / 10",
          backgroundColor: "var(--background)",
          border: "1px solid var(--line-stroke)",
          borderRadius: "8px",
          cursor: "pointer",
          overflow: "hidden",
          position: "relative",
          width: "100%",
        }}
      >
        {/* Preload other slide images once hovered */}
        {hovered &&
          slides.map((s, idx) =>
            idx === activeSlide ? null : (
              <div
                key={`preload-${s.image}`}
                aria-hidden="true"
                style={{
                  inset: 0,
                  opacity: 0,
                  pointerEvents: "none",
                  position: "absolute",
                  zIndex: 0,
                }}
              >
                <Image
                  src={s.image}
                  alt=""
                  fill
                  sizes="(max-width: 768px) 100vw, 420px"
                  loading="eager"
                  draggable={false}
                  style={{
                    objectFit: "cover",
                    objectPosition: "top center",
                  }}
                />
              </div>
            )
          )}

        {/* Animated Vertical Carousel Slides */}
        <AnimatePresence initial={false} custom={direction}>
          <motion.div
            key={activeSlide}
            custom={direction}
            variants={{
              enter: (dir: number) => ({
                y: dir > 0 ? "100%" : "-100%",
                opacity: 0,
              }),
              center: {
                y: 0,
                opacity: 1,
              },
              exit: (dir: number) => ({
                y: dir > 0 ? "-100%" : "100%",
                opacity: 0,
              }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{
              y: { duration: 0.45, ease: [0.16, 1, 0.3, 1] },
              opacity: { duration: 0.25 },
            }}
            style={{
              inset: 0,
              position: "absolute",
              zIndex: 10,
            }}
          >
            <Image
              src={currentSlide.image}
              alt={`${prj.name} screenshot — ${currentSlide.title}`}
              fill
              sizes="(max-width: 768px) 100vw, 420px"
              loading={index === 0 && activeSlide === 0 ? "eager" : "lazy"}
              draggable={false}
              style={{
                objectFit: "cover",
                objectPosition: "top center",
              }}
            />
          </motion.div>
        </AnimatePresence>

        {/* Top-Right External Link Button (appears on hover) */}
        {prj.link && prj.link !== "#" && (
          <motion.a
            href={prj.link}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            initial={false}
            animate={{ opacity: hovered ? 1 : 0, scale: hovered ? 1 : 0.9 }}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.92 }}
            title={`Visit ${prj.name}`}
            aria-label={`Visit ${prj.name}`}
            style={{
              alignItems: "center",
              backdropFilter: "blur(8px)",
              backgroundColor: "rgba(0, 0, 0, 0.68)",
              border: "1px solid rgba(255, 255, 255, 0.22)",
              borderRadius: "50%",
              color: "#ffffff",
              cursor: "pointer",
              display: "flex",
              height: "24px",
              justifyContent: "center",
              position: "absolute",
              right: "8px",
              textDecoration: "none",
              top: "8px",
              width: "24px",
              zIndex: 25,
            }}
          >
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="7" y1="17" x2="17" y2="7" />
              <polyline points="7 7 17 7 17 17" />
            </svg>
          </motion.a>
        )}

        {/* Bottom-Right Subtle Slide Dots */}
        {slides.length > 1 && (
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              alignItems: "center",
              backdropFilter: "blur(6px)",
              backgroundColor: "rgba(15, 23, 42, 0.65)",
              border: "1px solid rgba(255, 255, 255, 0.16)",
              borderRadius: "10px",
              bottom: "8px",
              display: "flex",
              gap: "4px",
              opacity: hovered ? 1 : 0.45,
              padding: "4px 6px",
              position: "absolute",
              right: "8px",
              transition: "opacity 0.2s ease",
              zIndex: 25,
            }}
          >
            {slides.map((slide, dotIdx) => {
              const isActive = activeSlide === dotIdx;
              return (
                <button
                  key={dotIdx}
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setDirection(dotIdx >= activeSlide ? 1 : -1);
                    setActiveSlide(dotIdx);
                  }}
                  title={slide.title}
                  aria-label={`View ${prj.name} screenshot ${dotIdx + 1}: ${slide.title}`}
                  style={{
                    backgroundColor: isActive ? "#ffffff" : "rgba(255, 255, 255, 0.42)",
                    border: "none",
                    borderRadius: "999px",
                    cursor: "pointer",
                    height: "4px",
                    padding: 0,
                    transition: "all 0.25s ease",
                    width: isActive ? "12px" : "4px",
                  }}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Title & Year/Status Row */}
      <div
        style={{
          alignItems: "baseline",
          display: "flex",
          gap: "8px",
          justifyContent: "space-between",
          marginTop: "12px",
        }}
      >
        <a
          href={prj.link}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            color: "var(--foreground)",
            fontFamily: "var(--font-geist-sans), sans-serif",
            fontSize: "15px",
            fontWeight: 600,
            letterSpacing: "-0.01em",
            textDecoration: "none",
          }}
        >
          {prj.name}
        </a>

        <span
          style={{
            color: "var(--nav-link)",
            fontFamily: "var(--font-geist-mono), monospace",
            fontSize: "11px",
            flexShrink: 0,
          }}
        >
          {prj.status === "IN_DEVELOPMENT" ? "2026" : "2025"}
        </span>
      </div>

      {/* Clean 2-Line Description */}
      <p
        style={{
          WebkitBoxOrient: "vertical",
          WebkitLineClamp: 2,
          color: "var(--nav-link)",
          display: "-webkit-box",
          fontFamily: "var(--font-geist-sans), sans-serif",
          fontSize: "12.5px",
          lineHeight: "1.5",
          margin: "6px 0 0 0",
          overflow: "hidden",
        }}
      >
        {displayDesc}
      </p>

      {/* Bottom Tech Stack Icons Row */}
      <div
        style={{
          alignItems: "center",
          display: "flex",
          flexWrap: "wrap",
          gap: "8px",
          marginTop: "auto",
          paddingTop: "12px",
        }}
      >
        {prj.tech.slice(0, 7).map((t: string) => {
          const icon = getTechLogo(t);
          if (!icon) {
            return (
              <span
                key={t}
                title={t}
                style={{
                  backgroundColor: "var(--background)",
                  border: "1px solid var(--line-stroke)",
                  borderRadius: "4px",
                  color: "var(--nav-link)",
                  fontFamily: "var(--font-geist-mono), monospace",
                  fontSize: "9px",
                  padding: "2px 5px",
                }}
              >
                {t}
              </span>
            );
          }

          return (
            <span
              key={t}
              title={t}
              style={{
                alignItems: "center",
                backgroundColor: "var(--background)",
                border: "1px solid var(--line-stroke)",
                borderRadius: "5px",
                color: "var(--nav-link-hover)",
                display: "inline-flex",
                height: "24px",
                justifyContent: "center",
                overflow: "hidden",
                width: "24px",
              }}
            >
              {icon}
            </span>
          );
        })}
      </div>
    </motion.div>
  );
}
