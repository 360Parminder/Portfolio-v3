"use client";

import { useEffect, useRef, useState } from "react";

type WeatherMode = "snow" | "rain" | "sand" | "off";

interface Particle {
  x: number;
  y: number;
  prevY: number;
  size: number;
  speedY: number;
  speedX: number;
  opacity: number;
  swayPhase: number;
  swaySpeed: number;
  rotation: number;
  rotationSpeed: number;
  variant: number;
}

interface SurfaceAccumulation {
  heights: Float32Array;
  width: number;
  glassCanvas: HTMLCanvasElement;
  glassCtx: CanvasRenderingContext2D | null;
  glassWidth: number;
  glassHeight: number;
  glassTick: number;
}

interface SideDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  opacity: number;
  rotation: number;
  rotationSpeed: number;
  variant: number;
  kind: "snow" | "rain" | "sand";
}

interface SplashRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  opacity: number;
}

const BIN_WIDTH = 4;
const MAX_SNOW_HEIGHT = 11;
const MAX_SAND_HEIGHT = 10;
const MAX_RAIN_HEIGHT = 3.6;
const MAX_SLOPE_DIFF = 1.1;
const EDGE_SPILL_THRESHOLD = 1.1;
const CRYSTAL_VARIANTS = 4;
const SPRITE_SIZE = 32;

const MIN_SPEED = 0.25;
const MAX_SPEED = 2.5;
const SPEED_STEP = 0.25;

/**
 * Pre-renders an intricate 6-pointed crystalline snowflake onto an offscreen canvas.
 */
function createCrystalSprite(variant: number, isDark: boolean): HTMLCanvasElement {
  const sprite = document.createElement("canvas");
  const scale = 2;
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

  if (isDark) {
    sctx.shadowColor = "rgba(186, 230, 253, 0.55)";
    sctx.shadowBlur = 3;
  }

  for (let arm = 0; arm < 6; arm++) {
    sctx.save();
    sctx.rotate((arm * Math.PI) / 3);

    sctx.strokeStyle = primary;
    sctx.lineWidth = variant === 2 ? 1.15 : 1.05;
    sctx.beginPath();
    sctx.moveTo(0, 0);
    sctx.lineTo(0, -armLen);
    sctx.stroke();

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

    if (variant === 1 || variant === 3) {
      sctx.fillStyle = primary;
      sctx.beginPath();
      sctx.arc(0, -armLen, 0.9, 0, Math.PI * 2);
      sctx.fill();
    }

    sctx.restore();
  }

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

/**
 * Full-viewport multi-weather overlay rendered via HTML5 Canvas.
 * Supports Crystal Snow, Rain (with water puddles & dripping droplets),
 * and Sandstorm (with wind-sculpted sand dunes on cards), plus speed & stop controls.
 */
export function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [weather, setWeather] = useState<WeatherMode>("snow");
  const [speed, setSpeed] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const weatherRef = useRef<WeatherMode>("snow");
  const speedRef = useRef(1);
  const resetSignalRef = useRef(0);
  const wipeTriggerRef = useRef(0);

  // Ambient Web Audio API nodes for Rain & Sandstorm
  const audioRef = useRef<{
    ctx: AudioContext;
    mainGain: GainNode;
    filter: BiquadFilterNode;
    hissGain: GainNode;
    lfoGain: GainNode;
    lfo: OscillatorNode;
  } | null>(null);

  const syncWeatherAudio = (
    nextWeather: WeatherMode,
    nextSpeed: number,
    muted: boolean,
    allowCreate = false
  ) => {
    try {
      let engine = audioRef.current;

      if (!engine && allowCreate && (nextWeather === "rain" || nextWeather === "sand") && !muted) {
        const AudioContextClass =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioContextClass) return;

        const actx = new AudioContextClass();
        const bufferLen = actx.sampleRate * 3;
        const noiseBuffer = actx.createBuffer(1, bufferLen, actx.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        // Pink-ish noise for warm rain & wind texture
        let b0 = 0;
        let b1 = 0;
        let b2 = 0;
        for (let i = 0; i < bufferLen; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.997 * b0 + white * 0.029;
          b1 = 0.985 * b1 + white * 0.032;
          b2 = 0.95 * b2 + white * 0.048;
          data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.14) * 0.65));
        }

        const source = actx.createBufferSource();
        source.buffer = noiseBuffer;
        source.loop = true;

        const filter = actx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 1400;

        const mainGain = actx.createGain();
        mainGain.gain.value = 0;

        // Secondary high-frequency sand-hiss / rain-sizzle layer
        const hissFilter = actx.createBiquadFilter();
        hissFilter.type = "highpass";
        hissFilter.frequency.value = 3200;

        const hissGain = actx.createGain();
        hissGain.gain.value = 0;

        // Slow LFO for sandstorm wind gusts
        const lfo = actx.createOscillator();
        lfo.type = "sine";
        lfo.frequency.value = 0.3;
        const lfoGain = actx.createGain();
        lfoGain.gain.value = 0;

        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);

        source.connect(filter);
        filter.connect(mainGain);
        mainGain.connect(actx.destination);

        source.connect(hissFilter);
        hissFilter.connect(hissGain);
        hissGain.connect(actx.destination);

        source.start();
        lfo.start();

        engine = { ctx: actx, mainGain, filter, hissGain, lfoGain, lfo };
        audioRef.current = engine;
      }

      if (!engine) return;
      if (engine.ctx.state === "suspended" && allowCreate) {
        engine.ctx.resume().catch(() => {});
      }

      const now = engine.ctx.currentTime;
      if (muted || nextWeather === "snow" || nextWeather === "off") {
        engine.mainGain.gain.setTargetAtTime(0, now, 0.14);
        engine.hissGain.gain.setTargetAtTime(0, now, 0.14);
        engine.lfoGain.gain.setTargetAtTime(0, now, 0.14);
        return;
      }

      if (nextWeather === "rain") {
        engine.filter.type = "lowpass";
        engine.filter.Q.setTargetAtTime(0.65, now, 0.1);
        engine.filter.frequency.setTargetAtTime(900 + nextSpeed * 950, now, 0.12);
        engine.lfoGain.gain.setTargetAtTime(0, now, 0.1);
        engine.mainGain.gain.setTargetAtTime(Math.min(0.24, 0.04 + nextSpeed * 0.075), now, 0.14);
        engine.hissGain.gain.setTargetAtTime(Math.min(0.06, 0.008 + nextSpeed * 0.02), now, 0.14);
      } else if (nextWeather === "sand") {
        engine.filter.type = "bandpass";
        engine.filter.Q.setTargetAtTime(1.8, now, 0.1);
        engine.filter.frequency.setTargetAtTime(240 + nextSpeed * 260, now, 0.14);
        engine.lfo.frequency.setTargetAtTime(0.18 + nextSpeed * 0.22, now, 0.14);
        engine.lfoGain.gain.setTargetAtTime(75 + nextSpeed * 65, now, 0.14);
        engine.mainGain.gain.setTargetAtTime(Math.min(0.26, 0.05 + nextSpeed * 0.08), now, 0.14);
        engine.hissGain.gain.setTargetAtTime(Math.min(0.045, 0.006 + nextSpeed * 0.015), now, 0.14);
      }
    } catch {
      // ignore browser audio policy errors
    }
  };

  useEffect(() => {
    weatherRef.current = weather;
    resetSignalRef.current += 1;
  }, [weather]);

  useEffect(() => {
    syncWeatherAudio(weather, speed, isMuted, weather === "rain" || weather === "sand");
  }, [weather, speed, isMuted]);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.ctx.close().catch(() => {});
        audioRef.current = null;
      }
    };
  }, []);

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

    let surfaceMap = new WeakMap<HTMLElement, SurfaceAccumulation>();
    let trackedSurfaces: HTMLElement[] = [];
    let lastResetSignal = resetSignalRef.current;
    let lastWipeTrigger = wipeTriggerRef.current;

    const rappelImg = new window.Image();
    rappelImg.src = "/wipe-rappel-sheet.png";
    let rappelLoaded = false;
    rappelImg.onload = () => {
      rappelLoaded = true;
    };

    interface WipeJob {
      phase: "drop" | "sweepTop" | "sweepGlass" | "ascend";
      targets: HTMLElement[];
      cardIndex: number;
      x: number;
      y: number;
      sweepDir: 1 | -1;
      pass: number;
      bobPhase: number;
    }

    let wipeJob: WipeJob | null = null;

    const refreshSurfaces = () => {
      trackedSurfaces = Array.from(
        document.querySelectorAll<HTMLElement>('[data-snow-surface="true"]')
      );
    };

    const getOrCreateSurface = (
      el: HTMLElement,
      elWidth: number,
      elHeight: number
    ): SurfaceAccumulation => {
      const bins = Math.max(4, Math.ceil(elWidth / BIN_WIDTH) + 1);
      const gw = Math.max(36, Math.round(elWidth / 5));
      const gh = Math.max(20, Math.round(elHeight / 5));
      const existing = surfaceMap.get(el);
      if (
        existing &&
        Math.abs(existing.width - elWidth) < BIN_WIDTH * 2 &&
        Math.abs(existing.glassHeight - gh) < 8
      ) {
        return existing;
      }

      const glassCanvas = document.createElement("canvas");
      glassCanvas.width = gw;
      glassCanvas.height = gh;
      const glassCtx = glassCanvas.getContext("2d");

      const next: SurfaceAccumulation = {
        heights: new Float32Array(bins),
        width: elWidth,
        glassCanvas,
        glassCtx,
        glassWidth: gw,
        glassHeight: gh,
        glassTick: 0,
      };

      if (existing) {
        const ratio = existing.heights.length / bins;
        for (let i = 0; i < bins; i++) {
          const srcIdx = Math.min(existing.heights.length - 1, Math.floor(i * ratio));
          next.heights[i] = existing.heights[srcIdx];
        }
        if (glassCtx) {
          glassCtx.drawImage(existing.glassCanvas, 0, 0, gw, gh);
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

    const poolSize = Math.min(180, Math.max(80, Math.floor((width * height) / 10000)));
    const particles: Particle[] = Array.from({ length: poolSize }, () => {
      const y = Math.random() * height;
      return {
        x: Math.random() * width,
        y,
        prevY: y,
        size: 3.4 + Math.random() * 4.2,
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

    const sideDrops: SideDrop[] = [];
    const ripples: SplashRipple[] = [];

    const spawnSideDrop = (
      x: number,
      y: number,
      dir: -1 | 1,
      kind: "snow" | "rain" | "sand",
      sizeBoost = 0
    ) => {
      if (sideDrops.length > 140) return;
      sideDrops.push({
        x: x + dir * (1 + Math.random() * 2),
        y,
        vx:
          kind === "rain"
            ? dir * (0.2 + Math.random() * 0.35)
            : kind === "sand"
            ? dir * (0.8 + Math.random() * 1.1)
            : dir * (0.38 + Math.random() * 0.65),
        vy: kind === "rain" ? 0.6 + Math.random() * 0.8 : 0.25 + Math.random() * 0.45,
        size:
          kind === "rain"
            ? 1.5 + Math.random() * 1.2
            : kind === "sand"
            ? 1.3 + Math.random() * 1.3 + sizeBoost * 0.4
            : 2.8 + Math.random() * 2.4 + sizeBoost,
        opacity: kind === "rain" ? 0.72 : 0.8 + Math.random() * 0.18,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: dir * (0.03 + Math.random() * 0.05),
        variant: Math.floor(Math.random() * CRYSTAL_VARIANTS),
        kind,
      });
    };

    const respawnParticle = (p: Particle, mode: WeatherMode) => {
      if (mode === "sand") {
        // Sand blows in from top and left edge
        if (Math.random() < 0.45) {
          p.x = -12 - Math.random() * 40;
          p.y = Math.random() * height;
        } else {
          p.x = Math.random() * width;
          p.y = -12 - Math.random() * 24;
        }
        p.prevY = p.y;
        return;
      }

      p.y = -p.size * 2 - Math.random() * 20;
      p.prevY = p.y;
      p.x = Math.random() * width;
    };

    const depositOnSurface = (
      surface: SurfaceAccumulation,
      rect: DOMRect,
      localX: number,
      pSize: number,
      mode: "snow" | "rain" | "sand"
    ) => {
      const heights = surface.heights;
      const len = heights.length;
      const centerBin = Math.floor(localX / BIN_WIDTH);
      if (centerBin < 0 || centerBin >= len) return;

      if (mode === "rain") {
        // Rain forms shallow water beads/puddles and splashes, then drips off edges
        const amount = 0.24;
        for (let offset = -2; offset <= 2; offset++) {
          const idx = centerBin + offset;
          if (idx < 0 || idx >= len) continue;
          const falloff = offset === 0 ? 1 : Math.abs(offset) === 1 ? 0.75 : 0.4;
          heights[idx] = Math.min(MAX_RAIN_HEIGHT, heights[idx] + amount * falloff);
        }

        if (ripples.length < 40 && Math.random() < 0.55) {
          ripples.push({
            x: rect.left + localX,
            y: rect.top - heights[centerBin] * 0.4,
            radius: 1.2,
            maxRadius: 6 + Math.random() * 5,
            opacity: 0.75,
          });
        }

        // Drip water droplets down off the card edges/corners when water collects
        if (heights[centerBin] >= 1.8 && Math.random() < 0.42) {
          const dropLeft = centerBin < len * 0.5;
          heights[centerBin] = Math.max(0, heights[centerBin] - 0.35);
          spawnSideDrop(
            dropLeft ? rect.left + 2 : rect.right - 2,
            rect.top + 1,
            dropLeft ? -1 : 1,
            "rain"
          );
        }
        return;
      }

      const maxH = mode === "sand" ? MAX_SAND_HEIGHT : MAX_SNOW_HEIGHT;
      const amount = mode === "sand" ? 0.42 + pSize * 0.1 : 0.55 + pSize * 0.14;

      for (let offset = -2; offset <= 2; offset++) {
        const idx = centerBin + offset;
        if (idx < 0 || idx >= len) continue;
        const falloff = offset === 0 ? 1 : Math.abs(offset) === 1 ? 0.68 : 0.28;
        heights[idx] = Math.min(maxH, heights[idx] + amount * falloff);
      }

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

      // Slide excess snow/sand off the sides after building a modest layer
      if (heights[centerBin] >= 3.0) {
        const dropLeft = mode === "sand" ? Math.random() < 0.2 : centerBin < len * 0.5;
        const edgeIdx = dropLeft ? 0 : len - 1;
        const innerIdx = dropLeft ? Math.min(len - 1, 1) : Math.max(0, len - 2);
        const slideChance = heights[centerBin] >= 6.5 ? 0.72 : 0.48;
        if (heights[edgeIdx] > 0.7 || Math.random() < slideChance) {
          heights[centerBin] = Math.max(0, heights[centerBin] - 0.45);
          heights[innerIdx] = Math.min(maxH, heights[innerIdx] + 0.25);
          spawnSideDrop(
            dropLeft ? rect.left : rect.right,
            rect.top - Math.max(0.8, heights[edgeIdx]) * 0.5,
            dropLeft ? -1 : 1,
            mode,
            0.35
          );
        }
      }

      if (heights[0] > EDGE_SPILL_THRESHOLD) {
        const spill = heights[0] - EDGE_SPILL_THRESHOLD * 0.72;
        heights[0] -= spill;
        if (len > 1) heights[1] = Math.max(0, heights[1] - spill * 0.35);
        spawnSideDrop(rect.left, rect.top - 1, -1, mode, Math.min(1, spill * 0.3));
      }

      if (heights[len - 1] > EDGE_SPILL_THRESHOLD) {
        const spill = heights[len - 1] - EDGE_SPILL_THRESHOLD * 0.72;
        heights[len - 1] -= spill;
        if (len > 1) heights[len - 2] = Math.max(0, heights[len - 2] - spill * 0.35);
        spawnSideDrop(rect.right, rect.top - 1, 1, mode, Math.min(1, spill * 0.3));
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

    const drawSurfaceLayer = (
      rect: DOMRect,
      surface: SurfaceAccumulation,
      mode: "snow" | "rain" | "sand"
    ) => {
      const heights = surface.heights;
      const len = heights.length;
      if (len < 2) return;

      let hasLayer = false;
      for (let i = 0; i < len; i++) {
        if (heights[i] > 0.15) {
          hasLayer = true;
          break;
        }
      }
      if (!hasLayer) return;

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

      const maxH =
        mode === "sand" ? MAX_SAND_HEIGHT : mode === "rain" ? MAX_RAIN_HEIGHT : MAX_SNOW_HEIGHT;
      const grad = ctx.createLinearGradient(0, baseY - maxH, 0, baseY + 1);

      if (mode === "sand") {
        grad.addColorStop(0, "rgba(253, 224, 141, 0.95)");
        grad.addColorStop(0.55, "rgba(245, 185, 86, 0.88)");
        grad.addColorStop(1, "rgba(180, 114, 34, 0.72)");
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.strokeStyle = isDarkTheme
          ? "rgba(251, 191, 36, 0.4)"
          : "rgba(146, 64, 14, 0.3)";
        ctx.lineWidth = 0.7;
        ctx.stroke();
      } else if (mode === "rain") {
        grad.addColorStop(
          0,
          isDarkTheme ? "rgba(125, 211, 252, 0.75)" : "rgba(56, 189, 248, 0.65)"
        );
        grad.addColorStop(
          1,
          isDarkTheme ? "rgba(14, 165, 233, 0.35)" : "rgba(2, 132, 199, 0.3)"
        );
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.strokeStyle = isDarkTheme
          ? "rgba(186, 230, 253, 0.55)"
          : "rgba(14, 116, 144, 0.35)";
        ctx.lineWidth = 0.7;
        ctx.stroke();
      } else {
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
      }
    };

    const updateCardGlass = (
      acc: SurfaceAccumulation,
      mode: "snow" | "rain" | "sand",
      speedMul: number
    ) => {
      const gctx = acc.glassCtx;
      if (!gctx) return;
      acc.glassTick += speedMul;
      if (acc.glassTick < 15) return;
      acc.glassTick = 0;

      const gw = acc.glassWidth;
      const gh = acc.glassHeight;

      gctx.save();
      gctx.globalCompositeOperation = "source-over";

      if (mode === "snow") {
        // Frosted / fogged condensation film (gradual, scaled by weather speed)
        gctx.fillStyle = isDarkTheme
          ? "rgba(219, 234, 254, 0.006)"
          : "rgba(255, 255, 255, 0.01)";
        gctx.fillRect(0, 0, gw, gh);

        // Subtle icy frost crystals near edges
        if (Math.random() < 0.45) {
          const fx = Math.random() * gw;
          const fy = Math.random() < 0.5 ? Math.random() * (gh * 0.25) : gh - Math.random() * (gh * 0.2);
          gctx.fillStyle = isDarkTheme
            ? "rgba(224, 242, 254, 0.09)"
            : "rgba(148, 163, 184, 0.09)";
          gctx.beginPath();
          gctx.arc(fx, fy, 0.7 + Math.random() * 1.1, 0, Math.PI * 2);
          gctx.fill();
        }
      } else if (mode === "rain") {
        // Wet misty glass film (gradual, scaled by weather speed)
        gctx.fillStyle = isDarkTheme
          ? "rgba(125, 211, 252, 0.005)"
          : "rgba(56, 189, 248, 0.006)";
        gctx.fillRect(0, 0, gw, gh);

        // Clinging water droplets on the glass
        if (Math.random() < 0.6) {
          const dx = Math.random() * gw;
          const dy = Math.random() * gh;
          const dr = 0.65 + Math.random() * 1.0;
          gctx.fillStyle = isDarkTheme
            ? "rgba(186, 230, 253, 0.18)"
            : "rgba(2, 132, 199, 0.15)";
          gctx.beginPath();
          gctx.arc(dx, dy, dr, 0, Math.PI * 2);
          gctx.fill();

          // Tiny droplet specular highlight
          gctx.fillStyle = "rgba(255, 255, 255, 0.35)";
          gctx.beginPath();
          gctx.arc(dx - dr * 0.28, dy - dr * 0.28, dr * 0.32, 0, Math.PI * 2);
          gctx.fill();
        }
      } else {
        // Dirty sandstorm dust film (gradual, scaled by weather speed)
        gctx.fillStyle = isDarkTheme
          ? "rgba(194, 130, 56, 0.007)"
          : "rgba(180, 114, 34, 0.007)";
        gctx.fillRect(0, 0, gw, gh);

        // Fine sand dust grains sticking to the glass
        if (Math.random() < 0.75) {
          const sx = Math.random() * gw;
          const sy = Math.random() * gh;
          gctx.fillStyle = isDarkTheme
            ? "rgba(245, 185, 86, 0.14)"
            : "rgba(146, 64, 14, 0.12)";
          gctx.fillRect(sx, sy, 1, 1);
        }
      }

      gctx.restore();
    };

    const drawCardGlass = (rect: DOMRect, acc: SurfaceAccumulation) => {
      // Draw accumulated fog / water drops / sand grime over the card mirror glass
      ctx.save();
      ctx.drawImage(acc.glassCanvas, rect.left, rect.top, rect.width, rect.height);

      // Subtle mirror-case diagonal glass reflection sheen
      const sheen = ctx.createLinearGradient(
        rect.left,
        rect.top,
        rect.right,
        rect.bottom
      );
      sheen.addColorStop(0, "rgba(255, 255, 255, 0.045)");
      sheen.addColorStop(0.35, "rgba(255, 255, 255, 0.0)");
      sheen.addColorStop(0.7, "rgba(255, 255, 255, 0.025)");
      sheen.addColorStop(1, "rgba(255, 255, 255, 0.0)");
      ctx.fillStyle = sheen;
      ctx.fillRect(rect.left, rect.top, rect.width, rect.height);
      ctx.restore();
    };

    const drawWipeMascot = (job: WipeJob) => {
      const mx = Math.round(job.x + Math.sin(job.bobPhase) * 1.5);
      const my = Math.round(job.y);

      ctx.save();
      ctx.imageSmoothingEnabled = false;

      // Full-Body 8-bit Rappelling Cleaning Mascot on Rope (1024x682, 6 cols x 4 rows)
      if (rappelLoaded) {
        const animTick = Math.floor(job.bobPhase * 2.6);
        let col = 0;
        let row = 0;
        let flipX = false;

        if (job.phase === "drop") {
          const dropFrames: Array<[number, number]> = [
            [0, 0],
            [1, 0],
            [2, 0],
            [3, 0],
            [4, 0],
            [5, 0],
          ];
          [col, row] = dropFrames[animTick % dropFrames.length];
        } else if (job.phase === "ascend") {
          const ascendFrames: Array<[number, number]> = [
            [2, 3],
            [3, 3],
            [4, 3],
            [5, 3],
          ];
          [col, row] = ascendFrames[Math.floor(job.bobPhase * 1.8) % ascendFrames.length];
        } else if (job.phase === "sweepTop") {
          // Reach for spray -> spray mist -> high-reach squeegee across top edge
          const topFrames: Array<[number, number]> = [
            [0, 1],
            [1, 1],
            [2, 1],
            [3, 1],
            [4, 1],
            [0, 2],
            [1, 2],
            [2, 2],
          ];
          [col, row] = topFrames[animTick % topFrames.length];
          flipX = job.sweepDir < 0;
        } else {
          // sweepGlass: spray -> mist -> squeegee drips -> low scrub -> white cloth polish
          const glassFrames: Array<[number, number]> = [
            [2, 1],
            [3, 1],
            [4, 1],
            [1, 2],
            [2, 2],
            [3, 2],
            [5, 2],
            [4, 2],
            [0, 3],
            [1, 3],
          ];
          [col, row] = glassFrames[animTick % glassFrames.length];
          flipX = job.sweepDir < 0;
        }

        const cellW = 1024 / 6;
        const cellH = 682 / 4;
        const sx = Math.round(col * cellW);
        const sy = Math.round(row * cellH);
        const spriteSize = 68;
        const half = spriteSize / 2;

        // Exact X offset of the rope inside each 170x170 cell (null for no-rope cheering frames)
        const ropeOffsetByCell: Array<number | null> = [
          91, 91, 91, 102, 100, 94, // row 0
          94, 94, 95, 95, 94, 94,   // row 1
          94, 93, 93, 92, 106, 93,  // row 2
          95, 96, 98, 105, null, null, // row 3
        ];
        const ropeCellX = ropeOffsetByCell[row * 6 + col];

        ctx.save();
        ctx.translate(mx, my);
        if (flipX) {
          ctx.scale(-1, 1);
        }

        // Tile the exact 8x16 rope strip from the sprite sheet upward to the top edge
        if (ropeCellX !== null && my > half) {
          const scale = spriteSize / 170;
          const destX = -half + ropeCellX * scale;
          const destW = 8 * scale;
          const destH = 16 * scale;
          for (let dy = -half - destH; dy > -my - destH; dy -= destH) {
            ctx.drawImage(
              rappelImg,
              sx + ropeCellX,
              sy,
              8,
              16,
              destX,
              dy,
              destW,
              destH
            );
          }
        }

        ctx.drawImage(
          rappelImg,
          sx,
          sy,
          170,
          170,
          -half,
          -half,
          spriteSize,
          spriteSize
        );
        ctx.restore();
      }

      ctx.restore();
    };

    const stepWipeJob = (
      visibleSurfaces: Array<{ el: HTMLElement; rect: DOMRect; acc: SurfaceAccumulation }>,
      mode: "snow" | "rain" | "sand"
    ) => {
      if (!wipeJob) return;
      wipeJob.bobPhase += 0.055;

      if (wipeJob.phase === "ascend") {
        wipeJob.y -= 1.4;
        const lastEl = wipeJob.targets[wipeJob.targets.length - 1];
        const lastSurface = visibleSurfaces.find((s) => s.el === lastEl);
        const exitTop = lastSurface ? lastSurface.rect.top - 28 : -36;
        if (wipeJob.y < exitTop) {
          // Clear any remaining off-screen surfaces cleanly at mission end
          for (const el of trackedSurfaces) {
            const acc = surfaceMap.get(el);
            if (acc) {
              acc.heights.fill(0);
              acc.glassCtx?.clearRect(0, 0, acc.glassWidth, acc.glassHeight);
            }
          }
          wipeJob = null;
        }
        return;
      }

      const targetEl = wipeJob.targets[wipeJob.cardIndex];
      const match = visibleSurfaces.find((s) => s.el === targetEl);
      if (!match) {
        wipeJob.cardIndex += 1;
        if (wipeJob.cardIndex >= wipeJob.targets.length) {
          wipeJob.phase = "ascend";
        } else {
          wipeJob.phase = "drop";
        }
        return;
      }

      const { rect, acc } = match;
      const leftBound = rect.left + 16;
      const rightBound = rect.right - 16;

      if (wipeJob.phase === "drop") {
        const targetX = leftBound;
        const targetY = rect.top - 6;
        wipeJob.x += (targetX - wipeJob.x) * 0.055;
        const dy = targetY - wipeJob.y;
        wipeJob.y += Math.sign(dy) * Math.min(Math.abs(dy), 1.3);

        if (Math.abs(targetY - wipeJob.y) < 3 && Math.abs(targetX - wipeJob.x) < 5) {
          wipeJob.x = targetX;
          wipeJob.y = targetY;
          wipeJob.phase = "sweepTop";
          wipeJob.sweepDir = 1;
        }
        return;
      }

      if (wipeJob.phase === "sweepTop") {
        const sweepSpeed = Math.max(1.0, rect.width * 0.0032);
        wipeJob.x += sweepSpeed * wipeJob.sweepDir;
        wipeJob.y = rect.top - 6;

        // Clear accumulated snow / sand / water strictly under the mascot's wiper position
        const wiperX = wipeJob.x + wipeJob.sweepDir * 20;
        const localX = wiperX - rect.left;
        const binCenter = Math.floor(localX / BIN_WIDTH);
        for (let b = binCenter - 3; b <= binCenter + 3; b++) {
          if (b >= 0 && b < acc.heights.length) {
            if (acc.heights[b] > 1.2 && Math.random() < 0.25) {
              spawnSideDrop(
                wiperX,
                rect.top,
                wipeJob.sweepDir,
                mode
              );
            }
            acc.heights[b] = 0;
          }
        }

        if (wipeJob.x >= rightBound) {
          wipeJob.x = rightBound;
          acc.heights.fill(0);
          wipeJob.phase = "sweepGlass";
          wipeJob.sweepDir = -1;
          wipeJob.pass = 0;
        }
        return;
      }

      if (wipeJob.phase === "sweepGlass") {
        const totalPasses = Math.max(2, Math.ceil(Math.max(1, rect.height - 24) / 24));
        const passStep = totalPasses > 1 ? (rect.height - 28) / (totalPasses - 1) : 0;
        const targetY = rect.top + Math.min(rect.height - 14, 16 + wipeJob.pass * passStep);
        wipeJob.y += (targetY - wipeJob.y) * 0.06;

        const sweepSpeed = Math.max(1.15, rect.width * 0.0038);
        const prevX = wipeJob.x;
        wipeJob.x += sweepSpeed * wipeJob.sweepDir;

        // Erase glass fog / water / sand strictly across the area covered by the mascot's wiper blade
        const gctx = acc.glassCtx;
        if (gctx) {
          const scaleX = acc.glassWidth / Math.max(1, rect.width);
          const scaleY = acc.glassHeight / Math.max(1, rect.height);
          const wiperOffsetX = wipeJob.sweepDir * 20;
          const gx0 = (prevX + wiperOffsetX - rect.left) * scaleX;
          const gx1 = (wipeJob.x + wiperOffsetX - rect.left) * scaleX;
          const gy = (wipeJob.y - 2 - rect.top) * scaleY;

          gctx.save();
          gctx.globalCompositeOperation = "destination-out";
          gctx.lineCap = "round";
          gctx.strokeStyle = "rgba(0, 0, 0, 1)";
          gctx.lineWidth = Math.max(10, 26 * scaleY);
          gctx.beginPath();
          gctx.moveTo(gx0, gy);
          gctx.lineTo(gx1, gy);
          gctx.stroke();
          gctx.restore();
        }

        const hitEnd =
          (wipeJob.sweepDir === -1 && wipeJob.x <= leftBound) ||
          (wipeJob.sweepDir === 1 && wipeJob.x >= rightBound);

        if (hitEnd) {
          wipeJob.x = wipeJob.sweepDir === -1 ? leftBound : rightBound;
          if (wipeJob.pass + 1 < totalPasses) {
            wipeJob.pass += 1;
            wipeJob.sweepDir = wipeJob.sweepDir === 1 ? -1 : 1;
          } else {
            // Ensure this card's glass is 100% spotless
            acc.glassCtx?.clearRect(0, 0, acc.glassWidth, acc.glassHeight);
            wipeJob.cardIndex += 1;
            if (wipeJob.cardIndex >= wipeJob.targets.length) {
              wipeJob.phase = "ascend";
            } else {
              // Position mascot just above the next card's top edge to drop down
              const nextEl = wipeJob.targets[wipeJob.cardIndex];
              const nextMatch = visibleSurfaces.find((s) => s.el === nextEl);
              if (nextMatch) {
                wipeJob.x = nextMatch.rect.left + 20;
                wipeJob.y = nextMatch.rect.top - 26;
              }
              wipeJob.phase = "drop";
            }
          }
        }
      }
    };

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      if (lastResetSignal !== resetSignalRef.current) {
        lastResetSignal = resetSignalRef.current;
        surfaceMap = new WeakMap<HTMLElement, SurfaceAccumulation>();
        sideDrops.length = 0;
        ripples.length = 0;
      }

      const mode = weatherRef.current;
      if (mode === "off") {
        animationFrameId = window.requestAnimationFrame(render);
        return;
      }

      const speedMul = speedRef.current;
      const sprites = isDarkTheme ? darkSprites : lightSprites;

      // Subtle atmospheric tint for sandstorm
      if (mode === "sand") {
        ctx.fillStyle = isDarkTheme
          ? "rgba(180, 115, 36, 0.045)"
          : "rgba(217, 155, 67, 0.055)";
        ctx.fillRect(0, 0, width, height);
      }

      const visibleSurfaces: Array<{
        el: HTMLElement;
        rect: DOMRect;
        acc: SurfaceAccumulation;
      }> = [];
      for (const el of trackedSurfaces) {
        if (!el.isConnected) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width < 12 || rect.height < 12) continue;
        if (rect.bottom < -20 || rect.top > height + 20) continue;
        visibleSurfaces.push({
          el,
          rect,
          acc: getOrCreateSurface(el, rect.width, rect.height),
        });
      }

      // Start a new rappelling mascot wipe mission when user clicks WIPE
      if (lastWipeTrigger !== wipeTriggerRef.current) {
        lastWipeTrigger = wipeTriggerRef.current;
        const sorted = [...visibleSurfaces].sort((a, b) => a.rect.top - b.rect.top);
        if (sorted.length > 0) {
          wipeJob = {
            phase: "drop",
            targets: sorted.map((s) => s.el),
            cardIndex: 0,
            x: sorted[0].rect.left + 20,
            y: sorted[0].rect.top - 26,
            sweepDir: 1,
            pass: 0,
            bobPhase: 0,
          };
        }
      }

      if (wipeJob) {
        stepWipeJob(visibleSurfaces, mode);
      }

      // Update & draw mirror-glass fog / water droplets / sand grime on cards
      for (const { rect, acc } of visibleSurfaces) {
        updateCardGlass(acc, mode, speedMul);
        drawCardGlass(rect, acc);
      }

      // Draw accumulated snow / water / sand on top of visible cards
      for (const { rect, acc } of visibleSurfaces) {
        drawSurfaceLayer(rect, acc, mode);
      }

      // Active particle count per weather mode
      const activeCount =
        mode === "snow"
          ? Math.min(particles.length, Math.max(42, Math.floor(poolSize * 0.52)))
          : mode === "rain"
          ? Math.min(particles.length, Math.max(70, Math.floor(poolSize * 0.85)))
          : particles.length;

      for (let i = 0; i < activeCount; i++) {
        const p = particles[i];
        p.swayPhase += p.swaySpeed * speedMul;
        p.prevY = p.y;

        if (mode === "rain") {
          p.y += (7.2 + p.speedY * 3.8) * speedMul;
          p.x += -1.35 * speedMul;
        } else if (mode === "sand") {
          p.x += (4.8 + Math.abs(p.speedX) * 6 + Math.sin(p.swayPhase) * 1.1) * speedMul;
          p.y += (1.35 + p.speedY * 1.45 + Math.cos(p.swayPhase * 1.3) * 0.45) * speedMul;
        } else {
          p.rotation += p.rotationSpeed * speedMul;
          p.y += p.speedY * speedMul;
          p.x += (p.speedX + Math.sin(p.swayPhase) * 0.35) * speedMul;
        }

        // Check collision with top edge of visible cards (only below navbar)
        let landed = false;
        if (p.y > 56) {
          for (const { rect, acc } of visibleSurfaces) {
            if (rect.top < 52 || rect.top > height) continue;
            if (p.x >= rect.left + 2 && p.x <= rect.right - 2) {
              const localX = p.x - rect.left;
              const bin = Math.min(
                acc.heights.length - 1,
                Math.max(0, Math.floor(localX / BIN_WIDTH))
              );
              const surfaceY = rect.top - acc.heights[bin];

              if (p.prevY <= surfaceY + 6 && p.y >= surfaceY) {
                const stickProb = mode === "rain" ? 0.55 : mode === "sand" ? 0.58 : 0.7;
                if (Math.random() < stickProb) {
                  depositOnSurface(acc, rect, localX, p.size, mode);
                  respawnParticle(p, mode);
                  landed = true;
                  break;
                }
              }
            }
          }
        }

        if (landed) continue;

        if (p.y > height + 16 || p.x > width + 24 || p.x < -24) {
          respawnParticle(p, mode);
          continue;
        }

        if (mode === "rain") {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - 2.2, p.y + 12 + p.size * 0.6);
          ctx.strokeStyle = isDarkTheme
            ? `rgba(125, 211, 252, ${p.opacity * 0.65})`
            : `rgba(2, 132, 199, ${p.opacity * 0.52})`;
          ctx.lineWidth = 1.15;
          ctx.lineCap = "round";
          ctx.stroke();
        } else if (mode === "sand") {
          const grainRadius = Math.max(0.9, p.size * 0.28);
          ctx.beginPath();
          ctx.arc(p.x, p.y, grainRadius, 0, Math.PI * 2);
          ctx.fillStyle = isDarkTheme
            ? `rgba(251, 191, 36, ${p.opacity * 0.78})`
            : `rgba(180, 114, 34, ${p.opacity * 0.72})`;
          ctx.fill();
        } else {
          drawCrystal(sprites, p.x, p.y, p.size, p.rotation, p.opacity, p.variant);
        }
      }

      // Draw rain splash ripples on card tops
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.radius += 0.45 * speedMul;
        rp.opacity -= 0.045 * speedMul;
        if (rp.opacity <= 0 || rp.radius >= rp.maxRadius) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rp.radius, rp.radius * 0.35, 0, 0, Math.PI * 2);
        ctx.strokeStyle = isDarkTheme
          ? `rgba(186, 230, 253, ${rp.opacity})`
          : `rgba(2, 132, 199, ${rp.opacity})`;
        ctx.lineWidth = 0.85;
        ctx.stroke();
      }

      // Update & draw snow/sand/water drops falling off the sides of cards
      for (let i = sideDrops.length - 1; i >= 0; i--) {
        const drop = sideDrops[i];
        drop.vy = Math.min(5.8, drop.vy + 0.075 * speedMul);
        drop.vx *= 0.992;
        drop.rotation += drop.rotationSpeed;
        drop.x += drop.vx * speedMul;
        drop.y += drop.vy * speedMul;

        if (drop.y > height + 14) {
          sideDrops.splice(i, 1);
          continue;
        }

        if (drop.kind === "rain") {
          ctx.beginPath();
          ctx.ellipse(drop.x, drop.y, drop.size * 0.75, drop.size * 1.45, 0, 0, Math.PI * 2);
          ctx.fillStyle = isDarkTheme
            ? `rgba(125, 211, 252, ${drop.opacity})`
            : `rgba(2, 132, 199, ${drop.opacity})`;
          ctx.fill();
        } else if (drop.kind === "sand") {
          ctx.beginPath();
          ctx.arc(drop.x, drop.y, drop.size, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(245, 185, 86, ${drop.opacity})`;
          ctx.fill();
        } else {
          drawCrystal(
            sprites,
            drop.x,
            drop.y,
            drop.size,
            drop.rotation,
            drop.opacity,
            drop.variant
          );
        }
      }

      if (wipeJob) {
        drawWipeMascot(wipeJob);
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

    // Wipe card glass clean wherever the user moves their cursor/finger
    let prevPointer: { x: number; y: number } | null = null;
    const handlePointerMove = (e: PointerEvent) => {
      if (weatherRef.current === "off") {
        prevPointer = null;
        return;
      }

      const currX = e.clientX;
      const currY = e.clientY;
      const p0 = prevPointer ?? { x: currX, y: currY };
      prevPointer = { x: currX, y: currY };

      for (const el of trackedSurfaces) {
        if (!el.isConnected) continue;
        const rect = el.getBoundingClientRect();
        if (
          currX < rect.left - 32 ||
          currX > rect.right + 32 ||
          currY < rect.top - 32 ||
          currY > rect.bottom + 32
        ) {
          continue;
        }

        const acc = surfaceMap.get(el);
        const gctx = acc?.glassCtx;
        if (!acc || !gctx) continue;

        const scaleX = acc.glassWidth / Math.max(1, rect.width);
        const scaleY = acc.glassHeight / Math.max(1, rect.height);
        const gx0 = (p0.x - rect.left) * scaleX;
        const gy0 = (p0.y - rect.top) * scaleY;
        const gx1 = (currX - rect.left) * scaleX;
        const gy1 = (currY - rect.top) * scaleY;

        gctx.save();
        gctx.globalCompositeOperation = "destination-out";
        gctx.lineCap = "round";
        gctx.lineJoin = "round";
        gctx.strokeStyle = "rgba(0, 0, 0, 0.92)";
        gctx.lineWidth = Math.max(10, 34 * scaleX);
        gctx.beginPath();
        gctx.moveTo(gx0, gy0);
        gctx.lineTo(gx1, gy1);
        gctx.stroke();
        gctx.restore();
      }
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });

    return () => {
      window.cancelAnimationFrame(animationFrameId);
      themeObserver.disconnect();
      domObserver.disconnect();
      colorSchemeQuery.removeEventListener("change", updateThemeState);
      window.removeEventListener("resize", resizeCanvas);
      window.removeEventListener("pointermove", handlePointerMove);
    };
  }, []);

  const decreaseSpeed = () => {
    setSpeed((prev) => Math.max(MIN_SPEED, Number((prev - SPEED_STEP).toFixed(2))));
    if (weather === "off") setWeather("snow");
  };

  const increaseSpeed = () => {
    setSpeed((prev) => Math.min(MAX_SPEED, Number((prev + SPEED_STEP).toFixed(2))));
    if (weather === "off") setWeather("snow");
  };

  const weatherOptions: Array<{ id: WeatherMode; label: string; dotColor: string }> = [
    { id: "snow", label: "SNOW", dotColor: "#38bdf8" },
    { id: "rain", label: "RAIN", dotColor: "#0ea5e9" },
    { id: "sand", label: "SAND", dotColor: "#f59e0b" },
  ];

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

      {/* Bottom-Left: Weather Type Switcher (Snow / Rain / Sand) */}
      <div
        role="group"
        aria-label="Weather type"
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
          gap: "4px",
          left: "16px",
          letterSpacing: "0.06em",
          padding: "5px 8px",
          position: "fixed",
          zIndex: 51,
        }}
      >
        {weatherOptions.map((opt) => {
          const isActive = weather === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setWeather(opt.id)}
              title={`Switch weather to ${opt.label}`}
              aria-label={`Weather: ${opt.label}`}
              style={{
                alignItems: "center",
                backgroundColor: isActive ? "var(--line-fill-accent)" : "transparent",
                border: isActive
                  ? "1px solid var(--line-stroke-accent)"
                  : "1px solid transparent",
                borderRadius: "2px",
                color: isActive ? "var(--foreground)" : "var(--nav-link)",
                cursor: "pointer",
                display: "inline-flex",
                fontWeight: isActive ? 600 : 400,
                gap: "4px",
                padding: "2px 6px",
              }}
            >
              <span
                style={{
                  backgroundColor: isActive ? opt.dotColor : "var(--nav-link)",
                  borderRadius: "50%",
                  boxShadow: isActive ? `0 0 6px ${opt.dotColor}` : "none",
                  display: "inline-block",
                  height: "5px",
                  opacity: isActive ? 1 : 0.5,
                  width: "5px",
                }}
              />
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>

      {/* Bottom-Right: Speed, Wipe, Sound & Off Controls */}
      <div
        role="group"
        aria-label="Weather speed and actions"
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
          gap: "4px",
          letterSpacing: "0.06em",
          padding: "5px 8px",
          position: "fixed",
          right: "16px",
          zIndex: 51,
        }}
      >
        <span style={{ color: "var(--nav-link)", fontSize: "9px" }}>SPD</span>

        <button
          type="button"
          onClick={decreaseSpeed}
          disabled={weather !== "off" && speed <= MIN_SPEED}
          title="Decrease weather speed"
          aria-label="Decrease weather speed"
          style={{
            alignItems: "center",
            backgroundColor: "var(--line-fill)",
            border: "1px solid var(--line-stroke)",
            borderRadius: "2px",
            color: "var(--foreground)",
            cursor: weather !== "off" && speed <= MIN_SPEED ? "not-allowed" : "pointer",
            display: "inline-flex",
            fontSize: "12px",
            fontWeight: 700,
            height: "20px",
            justifyContent: "center",
            opacity: weather !== "off" && speed <= MIN_SPEED ? 0.4 : 1,
            width: "20px",
          }}
        >
          −
        </button>

        <span
          style={{
            color: weather !== "off" ? "var(--foreground)" : "var(--nav-link)",
            minWidth: "34px",
            textAlign: "center",
          }}
        >
          {speed.toFixed(2).replace(/\.00$/, "").replace(/(\.\d)0$/, "$1")}x
        </span>

        <button
          type="button"
          onClick={increaseSpeed}
          disabled={weather !== "off" && speed >= MAX_SPEED}
          title="Increase weather speed"
          aria-label="Increase weather speed"
          style={{
            alignItems: "center",
            backgroundColor: "var(--line-fill)",
            border: "1px solid var(--line-stroke)",
            borderRadius: "2px",
            color: "var(--foreground)",
            cursor: weather !== "off" && speed >= MAX_SPEED ? "not-allowed" : "pointer",
            display: "inline-flex",
            fontSize: "12px",
            fontWeight: 700,
            height: "20px",
            justifyContent: "center",
            opacity: weather !== "off" && speed >= MAX_SPEED ? 0.4 : 1,
            width: "20px",
          }}
        >
          +
        </button>

        {weather !== "off" && (
          <>
            <span
              style={{
                backgroundColor: "var(--line-stroke-accent)",
                height: "12px",
                margin: "0 2px",
                width: "1px",
              }}
            />
            <button
              type="button"
              onClick={() => {
                wipeTriggerRef.current += 1;
              }}
              title="Send mascot to wipe all card glass clean"
              aria-label="Send mascot to wipe all card glass clean"
              style={{
                alignItems: "center",
                backgroundColor: "var(--line-fill)",
                border: "1px solid var(--line-stroke)",
                borderRadius: "2px",
                color: "var(--foreground)",
                cursor: "pointer",
                display: "inline-flex",
                fontSize: "9px",
                fontWeight: 600,
                height: "20px",
                padding: "0 6px",
              }}
            >
              WIPE
            </button>

            {(weather === "rain" || weather === "sand") && (
              <button
                type="button"
                onClick={() => setIsMuted((prev) => !prev)}
                title={isMuted ? "Unmute weather sound" : "Mute weather sound"}
                aria-label={isMuted ? "Unmute weather sound" : "Mute weather sound"}
                style={{
                  alignItems: "center",
                  backgroundColor: "var(--line-fill)",
                  border: "1px solid var(--line-stroke)",
                  borderRadius: "2px",
                  color: isMuted ? "var(--nav-link)" : "var(--foreground)",
                  cursor: "pointer",
                  display: "inline-flex",
                  fontSize: "9px",
                  fontWeight: 600,
                  height: "20px",
                  padding: "0 6px",
                }}
              >
                {isMuted ? "MUTE" : "SFX"}
              </button>
            )}
          </>
        )}

        <span
          style={{
            backgroundColor: "var(--line-stroke-accent)",
            height: "12px",
            margin: "0 2px",
            width: "1px",
          }}
        />

        <button
          type="button"
          onClick={() => setWeather(weather === "off" ? "snow" : "off")}
          title={weather === "off" ? "Turn weather on" : "Turn weather off"}
          aria-label={weather === "off" ? "Turn weather on" : "Turn weather off"}
          style={{
            alignItems: "center",
            backgroundColor: weather === "off" ? "var(--line-fill-accent)" : "var(--line-fill)",
            border: weather === "off" ? "1px solid var(--line-stroke-accent)" : "1px solid var(--line-stroke)",
            borderRadius: "2px",
            color: weather === "off" ? "var(--foreground)" : "var(--nav-link)",
            cursor: "pointer",
            display: "inline-flex",
            fontSize: "9px",
            fontWeight: 600,
            height: "20px",
            padding: "0 6px",
          }}
        >
          {weather === "off" ? "ON" : "OFF"}
        </button>
      </div>
    </>
  );
}
