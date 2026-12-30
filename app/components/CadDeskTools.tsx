"use client";

import React from "react";

export function CadDeskTools() {
  return (
    <div
      aria-hidden="true"
      className="cad-desk-tools pointer-events-none fixed inset-0 z-20 hidden xl:block overflow-hidden"
    >
      {/* ── LEFT GUTTER TOP: SMOKED-ACRYLIC 30°/60°/90° SET SQUARE + BEVELED EDGE ── */}
      <div
        style={{
          left: "calc(var(--col-left) - 148px)",
          position: "absolute",
          top: "92px",
          transform: "rotate(-10deg)",
          filter: "drop-shadow(6px 14px 18px rgba(0,0,0,0.42))",
        }}
      >
        <svg width="190" height="245" viewBox="0 0 190 245" fill="none">
          <defs>
            <linearGradient id="acrylicGlass" x1="0" y1="0" x2="190" y2="245" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="rgba(255, 255, 255, 0.34)" />
              <stop offset="35%" stopColor="rgba(203, 213, 225, 0.16)" />
              <stop offset="70%" stopColor="rgba(148, 163, 184, 0.12)" />
              <stop offset="100%" stopColor="rgba(226, 232, 240, 0.28)" />
            </linearGradient>
            <linearGradient id="acrylicSheen" x1="20" y1="0" x2="140" y2="180" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="rgba(255, 255, 255, 0.45)" />
              <stop offset="45%" stopColor="rgba(255, 255, 255, 0)" />
              <stop offset="100%" stopColor="rgba(255, 255, 255, 0.18)" />
            </linearGradient>
          </defs>

          {/* Outer acrylic thickness shadow */}
          <path
            d="M17 17 L17 227 L177 227 Z M43 85 L43 199 L124 199 Z"
            fill="rgba(15, 23, 42, 0.22)"
            fillRule="evenodd"
          />
          {/* Main clear/smoked acrylic body */}
          <path
            d="M14 14 L14 224 L174 224 Z M40 82 L40 196 L121 196 Z"
            fill="url(#acrylicGlass)"
            fillRule="evenodd"
            stroke="rgba(226, 232, 240, 0.72)"
            strokeWidth="1.4"
          />
          {/* Specular diagonal reflection across plastic */}
          <path
            d="M14 14 L14 224 L174 224 Z M40 82 L40 196 L121 196 Z"
            fill="url(#acrylicSheen)"
            fillRule="evenodd"
          />
          {/* Inner cutout bevel highlight */}
          <path
            d="M40 82 L40 196 L121 196 Z"
            stroke="rgba(255, 255, 255, 0.45)"
            strokeWidth="0.9"
          />
          {/* Precision ink-printed mm/cm ticks */}
          {Array.from({ length: 38 }).map((_, i) => {
            const y = 26 + i * 5;
            const isCm = i % 10 === 0;
            const isHalf = i % 5 === 0;
            return (
              <g key={`v-${i}`}>
                <line
                  x1="14"
                  y1={y}
                  x2={isCm ? "27" : isHalf ? "23" : "19"}
                  y2={y}
                  stroke="rgba(241, 245, 249, 0.85)"
                  strokeWidth={isCm ? "1.2" : "0.7"}
                />
                {isCm && (
                  <text x="29" y={y + 2.5} fill="rgba(241, 245, 249, 0.75)" fontSize="6" fontFamily="monospace">
                    {i / 10}
                  </text>
                )}
              </g>
            );
          })}
          {Array.from({ length: 28 }).map((_, i) => {
            const x = 22 + i * 5;
            const isCm = i % 10 === 0;
            const isHalf = i % 5 === 0;
            return (
              <line
                key={`h-${i}`}
                x1={x}
                y1="224"
                x2={x}
                y2={isCm ? "211" : isHalf ? "215" : "219"}
                stroke="rgba(241, 245, 249, 0.85)"
                strokeWidth={isCm ? "1.2" : "0.7"}
              />
            );
          })}
        </svg>
      </div>

      {/* ── LEFT GUTTER MID: REALISTIC BRUSHED-STEEL BOW COMPASS ── */}
      <div
        style={{
          left: "calc(var(--col-left) - 126px)",
          position: "absolute",
          top: "368px",
          transform: "rotate(16deg)",
          filter: "drop-shadow(8px 16px 20px rgba(0,0,0,0.48))",
        }}
      >
        <svg width="150" height="235" viewBox="0 0 150 235" fill="none">
          <defs>
            <linearGradient id="chromeBarrel" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#475569" />
              <stop offset="28%" stopColor="#f8fafc" />
              <stop offset="52%" stopColor="#cbd5e1" />
              <stop offset="78%" stopColor="#334155" />
              <stop offset="100%" stopColor="#94a3b8" />
            </linearGradient>
            <linearGradient id="darkAnodized" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#3f3f46" />
              <stop offset="50%" stopColor="#18181b" />
              <stop offset="100%" stopColor="#09090b" />
            </linearGradient>
            <linearGradient id="brassWheel" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="45%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#78350f" />
            </linearGradient>
          </defs>

          {/* Knurled top finger grip */}
          <rect x="69" y="5" width="12" height="26" rx="2" fill="url(#chromeBarrel)" stroke="#1e293b" strokeWidth="1" />
          {Array.from({ length: 7 }).map((_, i) => (
            <line key={i} x1="69" y1={8 + i * 3} x2="81" y2={8 + i * 3} stroke="#334155" strokeWidth="0.9" />
          ))}

          {/* Spring bow head & pivot */}
          <path d="M56 46 C56 26, 94 26, 94 46" stroke="url(#chromeBarrel)" strokeWidth="6" strokeLinecap="round" />
          <circle cx="75" cy="40" r="11" fill="url(#darkAnodized)" stroke="#cbd5e1" strokeWidth="1.2" />
          <circle cx="75" cy="40" r="4" fill="url(#chromeBarrel)" />

          {/* Left leg (machined steel + needle chuck) */}
          <path d="M62 45 L34 180 L43 182 L71 49 Z" fill="url(#chromeBarrel)" stroke="#1e293b" strokeWidth="1" />
          <rect x="31" y="176" width="13" height="12" rx="2" transform="rotate(11 37 182)" fill="url(#darkAnodized)" stroke="#94a3b8" strokeWidth="0.8" />
          <circle cx="29" cy="182" r="2.8" fill="url(#chromeBarrel)" />
          <polygon points="35,188 40,189 31,224" fill="url(#chromeBarrel)" stroke="#334155" strokeWidth="0.7" />

          {/* Right leg (lead chuck + 2mm graphite lead) */}
          <path d="M79 49 L107 182 L116 180 L88 45 Z" fill="url(#chromeBarrel)" stroke="#1e293b" strokeWidth="1" />
          <rect x="106" y="174" width="13" height="16" rx="2" transform="rotate(-11 112 182)" fill="url(#darkAnodized)" stroke="#94a3b8" strokeWidth="0.8" />
          <circle cx="121" cy="181" r="3.2" fill="url(#brassWheel)" />
          <polygon points="110,190 115,189 117,216" fill="#09090b" />

          {/* Threaded adjustment spindle + brass center thumbwheel */}
          <rect x="44" y="113" width="62" height="3.5" fill="url(#chromeBarrel)" stroke="#334155" strokeWidth="0.6" />
          {Array.from({ length: 18 }).map((_, i) => (
            <line key={i} x1={46 + i * 3.3} y1="113" x2={46 + i * 3.3} y2="116.5" stroke="#1e293b" strokeWidth="0.7" />
          ))}
          <rect x="67" y="102" width="16" height="25" rx="2.5" fill="url(#brassWheel)" stroke="#451a03" strokeWidth="1" />
          {Array.from({ length: 6 }).map((_, i) => (
            <line key={i} x1="68" y1={106 + i * 3.5} x2="82" y2={106 + i * 3.5} stroke="#78350f" strokeWidth="0.9" />
          ))}
        </svg>
      </div>

      {/* ── LEFT GUTTER LOWER: VINYL DRAFTING ERASER IN SLEEVE ── */}
      <div
        style={{
          left: "calc(var(--col-left) - 96px)",
          position: "absolute",
          top: "640px",
          transform: "rotate(-24deg)",
          filter: "drop-shadow(5px 10px 14px rgba(0,0,0,0.36))",
        }}
      >
        <svg width="90" height="54" viewBox="0 0 90 54" fill="none">
          <defs>
            <linearGradient id="vinylWhite" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="80%" stopColor="#e2e8f0" />
              <stop offset="100%" stopColor="#cbd5e1" />
            </linearGradient>
          </defs>
          {/* White vinyl block */}
          <rect x="4" y="10" width="80" height="32" rx="4" fill="url(#vinylWhite)" stroke="#94a3b8" strokeWidth="1" />
          {/* Cardboard sleeve */}
          <rect x="24" y="8" width="46" height="36" rx="2" fill="#0f172a" stroke="#334155" strokeWidth="1" />
          <rect x="24" y="8" width="12" height="36" fill="#2563eb" />
          <text x="53" y="29" textAnchor="middle" fill="#f8fafc" fontSize="7" fontWeight="700" fontFamily="monospace">
            PLASTIC
          </text>
        </svg>
      </div>

      {/* ── RIGHT GUTTER TOP: ROTRING-STYLE MECHANICAL PENCIL + WOOD GRAPHITE SHADE PENCILS ── */}
      <div
        style={{
          position: "absolute",
          right: "calc(var(--col-right) - 134px)",
          top: "96px",
          filter: "drop-shadow(-6px 14px 18px rgba(0,0,0,0.44))",
        }}
      >
        <svg width="185" height="275" viewBox="0 0 185 275" fill="none">
          <defs>
            <linearGradient id="cedarWood" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#d4a373" />
              <stop offset="45%" stopColor="#f3d5b5" />
              <stop offset="100%" stopColor="#a47148" />
            </linearGradient>
            <linearGradient id="steelGrip" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#64748b" />
              <stop offset="45%" stopColor="#f1f5f9" />
              <stop offset="100%" stopColor="#334155" />
            </linearGradient>
          </defs>

          {/* 1. Rotring-style 0.5mm Black & Red Mechanical Drafting Pencil */}
          <g transform="translate(14, 18) rotate(-25 14 115)">
            <rect x="9" y="206" width="8" height="14" rx="1.5" fill="#18181b" stroke="#3f3f46" strokeWidth="0.8" />
            <rect x="8" y="196" width="10" height="10" fill="#dc2626" />
            {/* Pocket clip */}
            <rect x="17" y="146" width="3" height="46" rx="1" fill="url(#steelGrip)" />
            {/* Hex matte black barrel */}
            <rect x="8" y="64" width="10" height="132" fill="#18181b" stroke="#09090b" strokeWidth="0.8" />
            <rect x="11" y="64" width="3" height="132" fill="#27272a" />
            <text x="13" y="132" textAnchor="middle" fill="#e4e4e7" fontSize="6" fontFamily="monospace" transform="rotate(-90 13 132)">
              0.5mm CAD
            </text>
            {/* Knurled metal grip */}
            <rect x="7.5" y="34" width="11" height="30" fill="url(#steelGrip)" stroke="#1e293b" strokeWidth="0.7" />
            {Array.from({ length: 8 }).map((_, i) => (
              <line key={i} x1="7.5" y1={37 + i * 3.4} x2="18.5" y2={37 + i * 3.4} stroke="#475569" strokeWidth="0.6" />
            ))}
            {/* Stepped cone + precision lead sleeve */}
            <polygon points="8,34 18,34 14.5,14 11.5,14" fill="url(#steelGrip)" />
            <rect x="12.3" y="4" width="1.4" height="10" fill="#cbd5e1" />
            <rect x="12.6" y="0" width="0.8" height="4" fill="#09090b" />
          </g>

          {/* 2. Wood Drafting Pencils in 2H, HB, 4B */}
          {[
            { grade: "2H", barrel: "#1d4ed8", highlight: "#60a5fa", band: "#e2e8f0", lead: "#64748b", x: 52, y: 12, rot: -15 },
            { grade: "HB", barrel: "#b45309", highlight: "#f59e0b", band: "#fef3c7", lead: "#3f3f46", x: 88, y: 16, rot: -6 },
            { grade: "4B", barrel: "#0f172a", highlight: "#334155", band: "#cbd5e1", lead: "#09090b", x: 124, y: 26, rot: 4 },
          ].map((p) => (
            <g key={p.grade} transform={`translate(${p.x}, ${p.y}) rotate(${p.rot} 12 105)`}>
              {/* Brass/chrome ferrule & eraser */}
              <rect x="7" y="192" width="10" height="9" rx="2" fill="#f43f5e" />
              <rect x="6.5" y="180" width="11" height="13" fill="url(#steelGrip)" stroke="#334155" strokeWidth="0.7" />
              {/* Hexagonal lacquered wood barrel */}
              <rect x="6.5" y="38" width="11" height="142" fill={p.barrel} stroke="#09090b" strokeWidth="0.7" />
              <rect x="9.5" y="38" width="3.5" height="142" fill={p.highlight} opacity="0.45" />
              {/* Grade collar */}
              <rect x="6.5" y="162" width="11" height="14" fill={p.band} />
              <text x="12" y="171.5" textAnchor="middle" fill="#09090b" fontSize="6.5" fontWeight="700" fontFamily="monospace">
                {p.grade}
              </text>
              {/* Shaved cedar wood cone */}
              <polygon points="6.5,38 17.5,38 12,12" fill="url(#cedarWood)" stroke="#78350f" strokeWidth="0.6" />
              {/* Sharp graphite core */}
              <polygon points="9.9,21 14.1,21 12,10" fill={p.lead} />
            </g>
          ))}
        </svg>
      </div>

      {/* ── RIGHT GUTTER LOWER: BEVELED ALUMINUM SCALE RULER + 180° PROTRACTOR ── */}
      <div
        style={{
          position: "absolute",
          right: "calc(var(--col-right) - 118px)",
          top: "420px",
          filter: "drop-shadow(-6px 14px 20px rgba(0,0,0,0.44))",
        }}
      >
        <svg width="175" height="285" viewBox="0 0 175 285" fill="none">
          <defs>
            <linearGradient id="brushedAlu" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#94a3b8" />
              <stop offset="28%" stopColor="#f8fafc" />
              <stop offset="52%" stopColor="#e2e8f0" />
              <stop offset="82%" stopColor="#cbd5e1" />
              <stop offset="100%" stopColor="#64748b" />
            </linearGradient>
          </defs>

          {/* 180° Acrylic Protractor */}
          <g transform="translate(2, 82) rotate(-90 58 58)">
            <path
              d="M10 68 A48 48 0 0 1 106 68 Z M30 68 A28 28 0 0 1 86 68 Z"
              fill="rgba(226, 232, 240, 0.2)"
              fillRule="evenodd"
              stroke="rgba(241, 245, 249, 0.72)"
              strokeWidth="1.3"
            />
            {Array.from({ length: 37 }).map((_, i) => {
              const deg = i * 5;
              const rad = (deg * Math.PI) / 180;
              const x1 = 58 + Math.cos(rad) * 48;
              const y1 = 68 - Math.sin(rad) * 48;
              const len = i % 6 === 0 ? 8 : i % 2 === 0 ? 5.5 : 3.5;
              const x2 = 58 + Math.cos(rad) * (48 - len);
              const y2 = 68 - Math.sin(rad) * (48 - len);
              return (
                <line
                  key={`deg-${deg}`}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="rgba(248, 250, 252, 0.8)"
                  strokeWidth={i % 6 === 0 ? "1.1" : "0.6"}
                />
              );
            })}
          </g>

          {/* Triangular / Beveled Aluminum Architectural Scale */}
          <g transform="translate(82, 10) rotate(5)">
            <rect x="0" y="0" width="42" height="248" rx="3" fill="url(#brushedAlu)" stroke="#334155" strokeWidth="1.2" />
            {/* Color-coded center flute (classic red/black architect scale) */}
            <rect x="18" y="4" width="6" height="240" rx="1" fill="#dc2626" opacity="0.88" />
            {Array.from({ length: 46 }).map((_, i) => {
              const y = 10 + i * 5;
              const isMajor = i % 5 === 0;
              return (
                <g key={`sc-${i}`}>
                  <line x1="0" y1={y} x2={isMajor ? "12" : "7"} y2={y} stroke="#0f172a" strokeWidth={isMajor ? "1.1" : "0.6"} />
                  <line x1="42" y1={y} x2={isMajor ? "30" : "35"} y2={y} stroke="#0f172a" strokeWidth={isMajor ? "1.1" : "0.6"} />
                </g>
              );
            })}
            <text
              x="23.5"
              y="228"
              fill="#ffffff"
              fontSize="5.5"
              fontWeight="700"
              fontFamily="monospace"
              transform="rotate(-90 23.5 228)"
              letterSpacing="1"
            >
              1:50 · 1:100 · METRIC
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
}
