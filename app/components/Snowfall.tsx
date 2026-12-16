"use client";

import { useEffect, useRef, useState } from "react";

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
  rotation: number;
  rotationSpeed: number;
  variant: number;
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
  rotation: number;
  rotationSpeed: number;
  variant: number;
}

const BIN_WIDTH = 4; // px per heightmap sample
const MAX_PILE_HEIGHT = 11; // max snowcap height in px
const MAX_SLOPE_DIFF = 1.1; // smooths steep peaks into soft rounded drifts
const EDGE_SPILL_THRESHOLD = 1.1; // height at box corners before snow spills off the sides
const CRYSTAL_VARIANTS = 4;
const SPRITE_SIZE = 32; // offscreen HiDPI crystal sprite size

/**
 * Pre-renders an intricate 6-pointed crystalline snowflake onto an offscreen canvas
 * so 60fps rotation + rendering stays ultra-fast.
 */
function createCrystalSprite(variant: number, isDark: boolean): HTMLCanvasElement {
  const sprite = document.createElement("canvas");
  const scale = 2; // 2x for crisp retina rendering
  sprite.width = SPRITE_SIZE * scale;
  sprite.height = SPRITE_SIZE * scale;

  const sctx = sprite.getContext("2d");
  if (!sctx) return sprite;

  sctx.scale(scale, scale);
  const cx = SPRITE_SIZE / 2;
  const cy = SPRITE_SIZE / 2;
  const armLen = SPRITE_SIZE * 0.42;

  const primary = isDark ? "rgba(245, 250, 255, 0.96)" : "rgba(71, 85, 105, 0.85)";
  const highlight = isDark ? "rgba(186, 230, 253, 0.85)" : "rgba(148, 163, 184, 0.7)";

  sctx.translate(cx, cy);
  sctx.lineCap = "round";
  sctx.lineJoin = "round";

  // Subtle icy glow
  if (isDark) {
    sctx.shadowColor = "rgba(186, 230, 253, 0.55)";
    sctx.shadowBlur = 3;
  }

  for (let arm = 0; arm < 6; arm++) {
    sctx.save();
    sctx.rotate((arm * Math.PI) / 3);

    // Main crystal spine
    sctx.strokeStyle = primary;
    sctx.lineWidth = variant === 2 ? 1.15 : 1.05;
    sctx.beginPath();
    sctx.moveTo(0, 0);
    sctx.lineTo(0, -armLen);
    sctx.stroke();

    // Inner & outer dendritic V-branches
    sctx.strokeStyle = highlight;
    sctx.lineWidth = 0.85;

    const branchPositions =
      variant === 0
        ? [0.42, 0.72]
        : variant === 1
        ? [0.35, 0.62, 0.82]
        : variant === 2
        ? [0.5, 0.78]
        : [0.38, 0.68];

    for (let b = 0; b < branchPositions.length; b++) {
      const pos = -armLen * branchPositions[b];
      const bLen = armLen * (0.34 - b * 0.06);
      sctx.beginPath();
      sctx.moveTo(0, pos);
      sctx.lineTo(-bLen * 0.72, pos - bLen * 0.68);
      sctx.moveTo(0, pos);
      sctx.lineTo(bLen * 0.72, pos - bLen * 0.68);
      sctx.stroke();
    }

    // Optional crystal tip diamond on variant 1 & 3
    if (variant === 1 || variant === 3) {
      sctx.fillStyle = primary;
      sctx.beginPath();
      sctx.arc(0, -armLen, 0.9, 0, Math.PI * 2);
      sctx.fill();
    }

    sctx.restore();
  }

  // Central hexagonal crystal core
  sctx.strokeStyle = primary;
  sctx.lineWidth = 0.8;
  sctx.beginPath();
  const coreR = variant === 2 ? 2.6 : 1.9;
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3;
    const px = Math.cos(angle) * coreR;
    const py = Math.sin(angle) * coreR;
    if (i === 0) sctx.moveTo(px, py);
    else sctx.lineTo(px, py);
  }
  sctx.closePath();
  sctx.stroke();

  return sprite;
}

const MIN_SPEED = 0.25;
const MAX_SPEED = 2.5;
const SPEED_STEP = 0.25;

/**
 * Full-viewport ambient crystalline snowfall overlay rendered via HTML5 Canvas.
 * 6-pointed crystal snowflakes gently drift, rotate, collect along the top edges
 * of `[data-snow-surface="true"]` cards, and spill off the sides when piled up.
 */
export function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isSnowing, setIsSnowing] = useState(true);
  const [speed, setSpeed] = useState(1);
  const isSnowingRef = useRef(true);
  const speedRef = useRef(1);

  useEffect(() => {
    isSnowingRef.current = isSnowing;
  }, [isSnowing]);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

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

    const darkSprites = Array.from({ length: CRYSTAL_VARIANTS }, (_, i) =>
      createCrystalSprite(i, true)
    );
    const lightSprites = Array.from({ length: CRYSTAL_VARIANTS }, (_, i) =>
      createCrystalSprite(i, false)
    );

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

    const flakeCount = Math.min(95, Math.max(42, Math.floor((width * height) / 17000)));
    const flakes: Snowflake[] = Array.from({ length: flakeCount }, () => {
      const y = Math.random() * height;
      return {
        x: Math.random() * width,
        y,
        prevY: y,
        radius: 3.4 + Math.random() * 4.2,
        speedY: 0.42 + Math.random() * 0.85,
        speedX: (Math.random() - 0.5) * 0.25,
        opacity: 0.45 + Math.random() * 0.5,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.008 + Math.random() * 0.015,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.022,
        variant: Math.floor(Math.random() * CRYSTAL_VARIANTS),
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
        radius: 2.8 + Math.random() * 2.4 + sizeBoost,
        opacity: 0.78 + Math.random() * 0.2,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: dir * (0.03 + Math.random() * 0.05),
        variant: Math.floor(Math.random() * CRYSTAL_VARIANTS),
      });
    };

    const respawnFlake = (flake: Snowflake) => {
      flake.y = -flake.radius * 2 - Math.random() * 14;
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
      const amount = 0.55 + radius * 0.14;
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
            0.35
          );
        }
      }

      // Spill excess snow directly off the left corner
      if (heights[0] > EDGE_SPILL_THRESHOLD) {
        const spill = heights[0] - EDGE_SPILL_THRESHOLD * 0.72;
        heights[0] -= spill;
        if (len > 1) heights[1] = Math.max(0, heights[1] - spill * 0.35);
        spawnSideClump(rect.left, rect.top - 1, -1, Math.min(1, spill * 0.3));
      }

      // Spill excess snow directly off the right corner
      if (heights[len - 1] > EDGE_SPILL_THRESHOLD) {
        const spill = heights[len - 1] - EDGE_SPILL_THRESHOLD * 0.72;
        heights[len - 1] -= spill;
        if (len > 1) heights[len - 2] = Math.max(0, heights[len - 2] - spill * 0.35);
        spawnSideClump(rect.right, rect.top - 1, 1, Math.min(1, spill * 0.3));
      }
    };

    const drawCrystal = (
      sprites: HTMLCanvasElement[],
      x: number,
      y: number,
      radius: number,
      rotation: number,
      opacity: number,
      variant: number
    ) => {
      const sprite = sprites[variant % sprites.length];
      const drawSize = radius * 2.3;
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
      ctx.restore();
    };

    const drawSurfaceSnow = (rect: DOMRect, surface: SurfaceSnow) => {
      const heights = surface.heights;
      const len = heights.length;
      if (len < 2) return;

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
        grad.addColorStop(0, "rgba(255, 255, 255, 0.95)");
        grad.addColorStop(0.55, "rgba(224, 242, 254, 0.85)");
        grad.addColorStop(1, "rgba(186, 230, 253, 0.62)");
      } else {
        grad.addColorStop(0, "rgba(255, 255, 255, 0.98)");
        grad.addColorStop(0.65, "rgba(226, 232, 240, 0.92)");
        grad.addColorStop(1, "rgba(148, 163, 184, 0.55)");
      }

      ctx.fillStyle = grad;
      ctx.fill();

      ctx.strokeStyle = isDarkTheme
        ? "rgba(224, 242, 254, 0.45)"
        : "rgba(100, 116, 139, 0.28)";
      ctx.lineWidth = 0.75;
      ctx.stroke();
    };

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      if (!isSnowingRef.current) {
        animationFrameId = window.requestAnimationFrame(render);
        return;
      }

      const speedMul = speedRef.current;
      const sprites = isDarkTheme ? darkSprites : lightSprites;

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

      for (const flake of flakes) {
        flake.swayPhase += flake.swaySpeed * speedMul;
        flake.rotation += flake.rotationSpeed * speedMul;
        flake.prevY = flake.y;
        flake.y += flake.speedY * speedMul;
        flake.x += (flake.speedX + Math.sin(flake.swayPhase) * 0.35) * speedMul;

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

        if (flake.y > height + flake.radius * 2) {
          respawnFlake(flake);
        }
        if (flake.x > width + flake.radius * 2) {
          flake.x = -flake.radius * 2;
        } else if (flake.x < -flake.radius * 2) {
          flake.x = width + flake.radius * 2;
        }

        drawCrystal(
          sprites,
          flake.x,
          flake.y,
          flake.radius,
          flake.rotation,
          flake.opacity,
          flake.variant
        );
      }

      // Update & draw crystal snow clumps spilling/dropping off the sides of boxes
      for (let i = droppedClumps.length - 1; i >= 0; i--) {
        const clump = droppedClumps[i];
        clump.vy = Math.min(4.8, clump.vy + 0.065);
        clump.vx *= 0.992;
        clump.rotation += clump.rotationSpeed;
        clump.x += clump.vx;
        clump.y += clump.vy;

        if (clump.y > height + 12) {
          droppedClumps.splice(i, 1);
          continue;
        }

        drawCrystal(
          sprites,
          clump.x,
          clump.y,
          clump.radius,
          clump.rotation,
          clump.opacity,
          clump.variant
        );
      }

      animationFrameId = window.requestAnimationFrame(render);
    };

    animationFrameId = window.requestAnimationFrame(render);

    const themeObserver = new MutationObserver(updateThemeState);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-theme"],
    });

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

  const decreaseSpeed = () => {
    setSpeed((prev) => Math.max(MIN_SPEED, Number((prev - SPEED_STEP).toFixed(2))));
    if (!isSnowing) setIsSnowing(true);
  };

  const increaseSpeed = () => {
    setSpeed((prev) => Math.min(MAX_SPEED, Number((prev + SPEED_STEP).toFixed(2))));
    if (!isSnowing) setIsSnowing(true);
  };

  return (
    <>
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

      {/* CAD Snow Controls: Stop / Start & Speed (- / +) */}
      <div
        role="group"
        aria-label="Snowfall controls"
        style={{
          alignItems: "center",
          backdropFilter: "blur(8px)",
          backgroundColor: "var(--background)",
          border: "1px solid var(--line-stroke-accent)",
          borderRadius: "4px",
          bottom: "16px",
          boxShadow: "0 2px 10px rgba(0, 0, 0, 0.14)",
          color: "var(--foreground)",
          display: "inline-flex",
          fontFamily: "var(--font-geist-mono)",
          fontSize: "10px",
          gap: "6px",
          left: "16px",
          letterSpacing: "0.06em",
          padding: "5px 8px",
          position: "fixed",
          zIndex: 51,
        }}
      >
        <button
          type="button"
          onClick={() => setIsSnowing((prev) => !prev)}
          title={isSnowing ? "Stop snow" : "Start snow"}
          aria-label={isSnowing ? "Stop snow" : "Start snow"}
          style={{
            alignItems: "center",
            background: "transparent",
            border: "none",
            color: isSnowing ? "var(--foreground)" : "var(--nav-link)",
            cursor: "pointer",
            display: "inline-flex",
            gap: "5px",
            padding: "2px 4px",
          }}
        >
          <span
            style={{
              backgroundColor: isSnowing ? "#38bdf8" : "var(--nav-link)",
              borderRadius: "50%",
              boxShadow: isSnowing ? "0 0 6px #38bdf8" : "none",
              display: "inline-block",
              height: "6px",
              width: "6px",
            }}
          />
          <span>{isSnowing ? "STOP" : "SNOW"}</span>
        </button>

        <span
          style={{
            backgroundColor: "var(--line-stroke-accent)",
            height: "12px",
            width: "1px",
          }}
        />

        <span style={{ color: "var(--nav-link)", fontSize: "9px" }}>SPD</span>

        <button
          type="button"
          onClick={decreaseSpeed}
          disabled={isSnowing && speed <= MIN_SPEED}
          title="Decrease snow speed"
          aria-label="Decrease snow speed"
          style={{
            alignItems: "center",
            backgroundColor: "var(--line-fill)",
            border: "1px solid var(--line-stroke)",
            borderRadius: "2px",
            color: "var(--foreground)",
            cursor: isSnowing && speed <= MIN_SPEED ? "not-allowed" : "pointer",
            display: "inline-flex",
            fontSize: "12px",
            fontWeight: 700,
            height: "20px",
            justifyContent: "center",
            opacity: isSnowing && speed <= MIN_SPEED ? 0.4 : 1,
            width: "20px",
          }}
        >
          −
        </button>

        <span
          style={{
            color: isSnowing ? "var(--foreground)" : "var(--nav-link)",
            minWidth: "34px",
            textAlign: "center",
          }}
        >
          {speed.toFixed(2).replace(/\.00$/, "").replace(/(\.\d)0$/, "$1")}x
        </span>

        <button
          type="button"
          onClick={increaseSpeed}
          disabled={isSnowing && speed >= MAX_SPEED}
          title="Increase snow speed"
          aria-label="Increase snow speed"
          style={{
            alignItems: "center",
            backgroundColor: "var(--line-fill)",
            border: "1px solid var(--line-stroke)",
            borderRadius: "2px",
            color: "var(--foreground)",
            cursor: isSnowing && speed >= MAX_SPEED ? "not-allowed" : "pointer",
            display: "inline-flex",
            fontSize: "12px",
            fontWeight: 700,
            height: "20px",
            justifyContent: "center",
            opacity: isSnowing && speed >= MAX_SPEED ? 0.4 : 1,
            width: "20px",
          }}
        >
          +
        </button>
      </div>
    </>
  );
}
