"use client";

import { useEffect, useRef } from "react";

interface Snowflake {
  x: number;
  y: number;
  prevY: number;
  radius: number;
  speedY: number;
  speedX: number;
  opacity: number;
  swayPhase: number;
  swaySpeed: number;
}

interface SurfaceSnow {
  heights: Float32Array;
  width: number;
}

interface DroppedClump {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  opacity: number;
}

const BIN_WIDTH = 4; // px per heightmap sample
const MAX_PILE_HEIGHT = 11; // max snowcap height in px
const MAX_SLOPE_DIFF = 1.1; // smooths steep peaks into soft rounded drifts
const EDGE_SPILL_THRESHOLD = 1.1; // height at box corners before snow spills off the sides

/**
 * Full-viewport ambient snowfall overlay rendered via HTML5 Canvas.
 * Snowflakes gently collect along the top edges of `[data-snow-surface="true"]` cards,
 * forming organic snowdrifts that stay anchored to each card during scroll.
 */
export function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motionQuery.matches) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let isDarkTheme =
      document.documentElement.classList.contains("dark") ||
      document.documentElement.getAttribute("data-theme") === "dark";

    const surfaceMap = new WeakMap<HTMLElement, SurfaceSnow>();
    let trackedSurfaces: HTMLElement[] = [];

    const refreshSurfaces = () => {
      trackedSurfaces = Array.from(
        document.querySelectorAll<HTMLElement>('[data-snow-surface="true"]')
      );
    };

    const getOrCreateSurface = (el: HTMLElement, elWidth: number): SurfaceSnow => {
      const bins = Math.max(4, Math.ceil(elWidth / BIN_WIDTH) + 1);
      const existing = surfaceMap.get(el);
      if (existing && Math.abs(existing.width - elWidth) < BIN_WIDTH * 2) {
        return existing;
      }

      const next: SurfaceSnow = {
        heights: new Float32Array(bins),
        width: elWidth,
      };

      // Preserve existing drift proportions if card resized
      if (existing) {
        const ratio = existing.heights.length / bins;
        for (let i = 0; i < bins; i++) {
          const srcIdx = Math.min(existing.heights.length - 1, Math.floor(i * ratio));
          next.heights[i] = existing.heights[srcIdx];
        }
      }

      surfaceMap.set(el, next);
      return next;
    };

    const updateThemeState = () => {
      const attr = document.documentElement.getAttribute("data-theme");
      if (attr) {
        isDarkTheme = attr === "dark";
      } else {
        isDarkTheme =
          document.documentElement.classList.contains("dark") ||
          window.matchMedia("(prefers-color-scheme: dark)").matches;
      }
    };

    const resizeCanvas = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resizeCanvas();
    updateThemeState();
    refreshSurfaces();

    const flakeCount = Math.min(110, Math.max(48, Math.floor((width * height) / 15000)));
    const flakes: Snowflake[] = Array.from({ length: flakeCount }, () => {
      const y = Math.random() * height;
      return {
        x: Math.random() * width,
        y,
        prevY: y,
        radius: 1 + Math.random() * 2.2,
        speedY: 0.45 + Math.random() * 0.9,
        speedX: (Math.random() - 0.5) * 0.25,
        opacity: 0.3 + Math.random() * 0.5,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.008 + Math.random() * 0.015,
      };
    });

    const droppedClumps: DroppedClump[] = [];

    const spawnSideClump = (x: number, y: number, dir: -1 | 1, sizeBoost = 0) => {
      if (droppedClumps.length > 120) return;
      droppedClumps.push({
        x: x + dir * (1 + Math.random() * 2),
        y,
        vx: dir * (0.38 + Math.random() * 0.65),
        vy: 0.25 + Math.random() * 0.45,
        radius: 1.5 + Math.random() * 1.4 + sizeBoost,
        opacity: 0.78 + Math.random() * 0.2,
      });
    };

    const respawnFlake = (flake: Snowflake) => {
      flake.y = -flake.radius * 2 - Math.random() * 12;
      flake.prevY = flake.y;
      flake.x = Math.random() * width;
    };

    const depositSnow = (
      surface: SurfaceSnow,
      rect: DOMRect,
      localX: number,
      radius: number
    ) => {
      const heights = surface.heights;
      const len = heights.length;
      const centerBin = Math.floor(localX / BIN_WIDTH);
      if (centerBin < 0 || centerBin >= len) return;

      // Deposit snow at impact bin & immediate neighbors for organic mounding
      const amount = 0.65 + radius * 0.42;
      for (let offset = -2; offset <= 2; offset++) {
        const idx = centerBin + offset;
        if (idx < 0 || idx >= len) continue;
        const falloff = offset === 0 ? 1 : Math.abs(offset) === 1 ? 0.68 : 0.28;
        heights[idx] = Math.min(MAX_PILE_HEIGHT, heights[idx] + amount * falloff);
      }

      // Local relaxation pass to keep snowdrifts smooth & push excess toward edges
      const start = Math.max(1, centerBin - 7);
      const end = Math.min(len - 2, centerBin + 7);
      for (let i = start; i <= end; i++) {
        const diffLeft = heights[i] - heights[i - 1];
        if (diffLeft > MAX_SLOPE_DIFF) {
          const transfer = (diffLeft - MAX_SLOPE_DIFF) * 0.4;
          heights[i] -= transfer;
          heights[i - 1] += transfer;
        }
        const diffRight = heights[i] - heights[i + 1];
        if (diffRight > MAX_SLOPE_DIFF) {
          const transfer = (diffRight - MAX_SLOPE_DIFF) * 0.4;
          heights[i] -= transfer;
          heights[i + 1] += transfer;
        }
      }

      // Once snow gets some height (~3.2px), slide excess snow off the nearer side without waiting for full height
      if (heights[centerBin] >= 3.2) {
        const dropLeft = centerBin < len * 0.5;
        const edgeIdx = dropLeft ? 0 : len - 1;
        const innerIdx = dropLeft ? Math.min(len - 1, 1) : Math.max(0, len - 2);
        const slideChance = heights[centerBin] >= 7 ? 0.72 : 0.48;
        if (heights[edgeIdx] > 0.7 || Math.random() < slideChance) {
          heights[centerBin] = Math.max(0, heights[centerBin] - 0.45);
          heights[innerIdx] = Math.min(MAX_PILE_HEIGHT, heights[innerIdx] + 0.25);
          spawnSideClump(
            dropLeft ? rect.left : rect.right,
            rect.top - Math.max(0.8, heights[edgeIdx]) * 0.5,
            dropLeft ? -1 : 1,
            0.25
          );
        }
      }

      // Spill excess snow directly off the left corner
      if (heights[0] > EDGE_SPILL_THRESHOLD) {
        const spill = heights[0] - EDGE_SPILL_THRESHOLD * 0.72;
        heights[0] -= spill;
        if (len > 1) heights[1] = Math.max(0, heights[1] - spill * 0.35);
        spawnSideClump(rect.left, rect.top - 1, -1, Math.min(0.8, spill * 0.25));
      }

      // Spill excess snow directly off the right corner
      if (heights[len - 1] > EDGE_SPILL_THRESHOLD) {
        const spill = heights[len - 1] - EDGE_SPILL_THRESHOLD * 0.72;
        heights[len - 1] -= spill;
        if (len > 1) heights[len - 2] = Math.max(0, heights[len - 2] - spill * 0.35);
        spawnSideClump(rect.right, rect.top - 1, 1, Math.min(0.8, spill * 0.25));
      }
    };

    const drawSurfaceSnow = (
      rect: DOMRect,
      surface: SurfaceSnow
    ) => {
      const heights = surface.heights;
      const len = heights.length;
      if (len < 2) return;

      // Quick check if any snow has accumulated on this card
      let hasSnow = false;
      for (let i = 0; i < len; i++) {
        if (heights[i] > 0.15) {
          hasSnow = true;
          break;
        }
      }
      if (!hasSnow) return;

      const baseY = rect.top + 0.5;
      const leftX = rect.left;

      ctx.beginPath();
      ctx.moveTo(leftX, baseY);

      // Smooth quadratic curve across heightmap bins
      let prevX = leftX;
      let prevY = baseY - heights[0];
      ctx.lineTo(prevX, prevY);

      for (let i = 1; i < len; i++) {
        const currX = Math.min(rect.right, leftX + i * BIN_WIDTH);
        const currY = baseY - heights[i];
        const midX = (prevX + currX) * 0.5;
        const midY = (prevY + currY) * 0.5;
        ctx.quadraticCurveTo(prevX, prevY, midX, midY);
        prevX = currX;
        prevY = currY;
      }

      ctx.lineTo(rect.right, baseY - heights[len - 1]);
      ctx.lineTo(rect.right, baseY);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, baseY - MAX_PILE_HEIGHT, 0, baseY + 1);
      if (isDarkTheme) {
        grad.addColorStop(0, "rgba(255, 255, 255, 0.94)");
        grad.addColorStop(0.65, "rgba(226, 236, 248, 0.82)");
        grad.addColorStop(1, "rgba(203, 213, 225, 0.65)");
      } else {
        grad.addColorStop(0, "rgba(255, 255, 255, 0.98)");
        grad.addColorStop(0.7, "rgba(226, 232, 240, 0.92)");
        grad.addColorStop(1, "rgba(148, 163, 184, 0.55)");
      }

      ctx.fillStyle = grad;
      ctx.fill();

      // Subtle crisp rim so snowcap reads cleanly in light mode too
      ctx.strokeStyle = isDarkTheme
        ? "rgba(255, 255, 255, 0.35)"
        : "rgba(100, 116, 139, 0.25)";
      ctx.lineWidth = 0.75;
      ctx.stroke();
    };

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Gather visible snow surfaces once per frame
      const visibleSurfaces: Array<{ rect: DOMRect; snow: SurfaceSnow }> = [];
      for (const el of trackedSurfaces) {
        if (!el.isConnected) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width < 12 || rect.height < 12) continue;
        if (rect.bottom < -20 || rect.top > height + 20) continue;
        visibleSurfaces.push({
          rect,
          snow: getOrCreateSurface(el, rect.width),
        });
      }

      // Draw accumulated snowdrifts on top of visible cards
      for (const { rect, snow } of visibleSurfaces) {
        drawSurfaceSnow(rect, snow);
      }

      // Soft white in dark mode; cool slate-blue in light mode for visibility on #f5f5f7
      const rgb = isDarkTheme ? "245, 248, 255" : "100, 116, 139";

      for (const flake of flakes) {
        flake.swayPhase += flake.swaySpeed;
        flake.prevY = flake.y;
        flake.y += flake.speedY;
        flake.x += flake.speedX + Math.sin(flake.swayPhase) * 0.35;

        // Check collision with top edge of visible cards (only below navbar)
        let landed = false;
        if (flake.y > 56) {
          for (const { rect, snow } of visibleSurfaces) {
            if (rect.top < 52 || rect.top > height) continue;
            if (flake.x >= rect.left + 2 && flake.x <= rect.right - 2) {
              const localX = flake.x - rect.left;
              const bin = Math.min(
                snow.heights.length - 1,
                Math.max(0, Math.floor(localX / BIN_WIDTH))
              );
              const surfaceY = rect.top - snow.heights[bin];

              if (flake.prevY <= surfaceY + 4 && flake.y >= surfaceY) {
                // ~70% chance to stick on the card top, ~30% drift past so lower cards also get snow
                if (Math.random() < 0.7) {
                  depositSnow(snow, rect, localX, flake.radius);
                  respawnFlake(flake);
                  landed = true;
                  break;
                }
              }
            }
          }
        }

        if (landed) continue;

        if (flake.y > height + flake.radius) {
          respawnFlake(flake);
        }
        if (flake.x > width + flake.radius) {
          flake.x = -flake.radius;
        } else if (flake.x < -flake.radius) {
          flake.x = width + flake.radius;
        }

        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, ${flake.opacity})`;
        ctx.fill();
      }

      // Update & draw snow clumps spilling/dropping off the sides of full boxes
      for (let i = droppedClumps.length - 1; i >= 0; i--) {
        const clump = droppedClumps[i];
        clump.vy = Math.min(4.8, clump.vy + 0.065);
        clump.vx *= 0.992;
        clump.x += clump.vx;
        clump.y += clump.vy;

        if (clump.y > height + 10) {
          droppedClumps.splice(i, 1);
          continue;
        }

        ctx.beginPath();
        ctx.arc(clump.x, clump.y, clump.radius, 0, Math.PI * 2);
        ctx.fillStyle = isDarkTheme
          ? `rgba(248, 250, 252, ${clump.opacity})`
          : `rgba(226, 232, 240, ${clump.opacity})`;
        ctx.fill();
        if (!isDarkTheme) {
          ctx.strokeStyle = "rgba(100, 116, 139, 0.35)";
          ctx.lineWidth = 0.6;
          ctx.stroke();
        }
      }

      animationFrameId = window.requestAnimationFrame(render);
    };

    animationFrameId = window.requestAnimationFrame(render);

    const themeObserver = new MutationObserver(updateThemeState);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-theme"],
    });

    // Watch DOM for newly mounted/drawn CadDraftBox cards or route transitions
    const domObserver = new MutationObserver(refreshSurfaces);
    domObserver.observe(document.body, {
      attributes: true,
      attributeFilter: ["data-snow-surface"],
      childList: true,
      subtree: true,
    });

    const colorSchemeQuery = window.matchMedia("(prefers-color-scheme: dark)");
    colorSchemeQuery.addEventListener("change", updateThemeState);
    window.addEventListener("resize", resizeCanvas);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
      themeObserver.disconnect();
      domObserver.disconnect();
      colorSchemeQuery.removeEventListener("change", updateThemeState);
      window.removeEventListener("resize", resizeCanvas);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        inset: 0,
        pointerEvents: "none",
        position: "fixed",
        zIndex: 50,
      }}
    />
  );
}
