"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  FLOW_CATEGORIES,
  FlowCategoryId,
  PRODUCT_FLOWS,
  ProductFlowItem,
  ProductSubType,
} from "../data/productFlows";
import { FlowSimulator } from "./FlowSimulator";
import { GatewayLogoTile } from "../data/techLogos";

type SubTypeFilter = "ALL" | ProductSubType;

const SUBTYPE_FILTERS: { id: SubTypeFilter; label: string }[] = [
  { id: "ALL", label: "ALL_GATEWAYS" },
  { id: "INDIA_PG", label: "INDIA_PG" },
  { id: "GLOBAL_PG", label: "GLOBAL_PG" },
  { id: "MERCHANT_OF_RECORD", label: "MERCHANT_OF_RECORD" },
];

function getAccentInk(hex: string) {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return "#ffffff";
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.54 ? "#0a0a0a" : "#ffffff";
}

function getReadableAccent(hex: string) {
  return `color-mix(in srgb, ${hex} 74%, var(--foreground))`;
}

export function FlowsStudio() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const categoryParam = searchParams.get("category") as FlowCategoryId | null;
  const gatewayParam = searchParams.get("gateway");
  const scenarioParam = searchParams.get("scenario");

  const returnParams = {
    stripeSessionId: searchParams.get("stripe_session_id") ?? undefined,
    cfOrderId: searchParams.get("cf_order_id") ?? undefined,
    phonepeOrderId: searchParams.get("phonepe_order_id") ?? undefined,
    dodoPaymentId: searchParams.get("payment_id") ?? undefined,
    dodoStatus: searchParams.get("status") ?? undefined,
    cancelled: searchParams.get("cancelled") ?? undefined,
  };

  const activeCategoryId: FlowCategoryId = FLOW_CATEGORIES.some((c) => c.id === categoryParam)
    ? (categoryParam as FlowCategoryId)
    : "payment-gateways";

  const selectedGatewayId: string = PRODUCT_FLOWS.some((p) => p.id === gatewayParam)
    ? (gatewayParam as string)
    : PRODUCT_FLOWS[0]?.id ?? "razorpay";

  const [subTypeFilter, setSubTypeFilter] = useState<SubTypeFilter>("ALL");
  const [hoveredFileKey, setHoveredFileKey] = useState<string | null>(null);
  const [compareLeftId, setCompareLeftId] = useState<string>("razorpay");
  const [compareRightId, setCompareRightId] = useState<string>("dodo-payments");

  const activeCategory =
    FLOW_CATEGORIES.find((c) => c.id === activeCategoryId) ?? FLOW_CATEGORIES[0];

  const liveProducts = PRODUCT_FLOWS.filter((p) => p.categoryId === "payment-gateways");

  const activeProduct: ProductFlowItem =
    liveProducts.find((p) => p.id === selectedGatewayId) ?? liveProducts[0];

  const compareLeft =
    liveProducts.find((p) => p.id === compareLeftId) ?? liveProducts[0];
  const compareRight =
    liveProducts.find((p) => p.id === compareRightId) ?? liveProducts[1] ?? liveProducts[0];

  const updateUrlParams = (catId: FlowCategoryId, gwId?: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("stripe_session_id");
    params.delete("cf_order_id");
    params.delete("phonepe_order_id");
    params.delete("payment_id");
    params.delete("status");
    params.delete("cancelled");
    params.set("category", catId);
    if (gwId && catId === "payment-gateways") {
      params.set("gateway", gwId);
    } else if (catId !== "payment-gateways") {
      params.delete("gateway");
    }
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const handleSelectCategory = (catId: FlowCategoryId) => {
    updateUrlParams(catId, selectedGatewayId);
  };

  const handleSelectGateway = (id: string, scrollToSim = false) => {
    updateUrlParams("payment-gateways", id);
    if (scrollToSim && typeof document !== "undefined") {
      const el = document.getElementById("flow-simulator");
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  };

  const totalScenarios = liveProducts.reduce((acc, item) => acc + item.scenarios.length, 0);

  return (
    <main
      style={{
        gridColumn: "2",
        gridRow: "5",
        padding: "80px 24px 60px",
        fontFamily: "var(--font-geist-mono)",
        minWidth: 0,
      }}
    >
      {/* ── PAGE HEADER ── */}
      <div style={{ marginBottom: "28px" }}>
        <div
          style={{
            fontSize: "10px",
            color: "var(--nav-link)",
            letterSpacing: "0.08em",
            marginBottom: "16px",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <Link
            href="/"
            style={{ color: "var(--nav-link)", textDecoration: "none", transition: "color 0.2s" }}
          >
            HOME
          </Link>
          <span style={{ opacity: 0.5 }}>/</span>
          <span style={{ color: "var(--foreground)" }}>FLOWS</span>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          <div>
            <div
              style={{
                fontSize: "9px",
                color: "var(--nav-link)",
                letterSpacing: "0.1em",
                marginBottom: "6px",
              }}
            >
              SECTION_04 // INTERACTIVE_PRODUCT_FLOW_LAB
            </div>
            <h1
              style={{
                fontSize: "28px",
                fontWeight: 700,
                color: "var(--foreground)",
                margin: "0 0 6px 0",
                letterSpacing: "-0.02em",
                fontFamily: "var(--font-geist-sans)",
              }}
            >
              Product Flow Studio
            </h1>
            <p
              style={{
                color: "var(--nav-link)",
                fontFamily: "var(--font-geist-sans)",
                fontSize: "13px",
                lineHeight: "1.55",
                margin: 0,
                maxWidth: "680px",
              }}
            >
              Watch real-world product checkout experiences, backend API handshakes, and verified webhook pipelines step by step before picking an integration stack.
            </p>
          </div>

          <div
            style={{
              backgroundColor: "var(--line-fill)",
              border: "1px solid var(--line-stroke-accent)",
              borderRadius: "3px",
              color: "var(--foreground)",
              fontSize: "10px",
              padding: "8px 12px",
              letterSpacing: "0.06em",
            }}
          >
            {String(liveProducts.length).padStart(2, "0")}_GATEWAYS //{" "}
            {String(totalScenarios).padStart(2, "0")}_FLOW_SCENARIOS
          </div>
        </div>
      </div>

      {/* ── CATEGORY SHELF (EXTENSIBLE MULTI-CATEGORY DIRECTORY) ── */}
      <section style={{ marginBottom: "24px" }}>
        <div
          style={{
            backgroundColor: "var(--line-fill)",
            border: "1px solid var(--line-stroke-accent)",
          }}
        >
          <div
            style={{
              alignItems: "center",
              backgroundColor: "var(--line-fill-accent)",
              borderBottom: "1px solid var(--line-stroke-accent)",
              display: "flex",
              flexWrap: "wrap",
              fontSize: "10px",
              gap: "8px",
              justifyContent: "space-between",
              letterSpacing: "0.1em",
              padding: "8px 14px",
            }}
          >
            <span style={{ color: "var(--nav-link-hover)" }}>
              CATEGORY_INDEX // SIMILAR_PRODUCT_SUITES
            </span>
            <span style={{ color: "var(--nav-link)", fontSize: "9px" }}>
              MODULAR SCHEMA FOR FUTURE CATEGORIES
            </span>
          </div>

          <div
            style={{
              display: "grid",
              gap: "0px",
              gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
            }}
          >
            {FLOW_CATEGORIES.map((category, idx) => {
              const isSelected = category.id === activeCategoryId;
              const isLive = category.status === "LIVE";
              return (
                <button
                  key={category.id}
                  onClick={() => handleSelectCategory(category.id)}
                  style={{
                    backgroundColor: isSelected ? "var(--background)" : "transparent",
                    border: "none",
                    borderBottom: "1px solid var(--line-stroke)",
                    borderRight:
                      idx < FLOW_CATEGORIES.length - 1 ? "1px solid var(--line-stroke)" : "none",
                    boxShadow: isSelected ? `inset 0 2px 0 ${category.dotColor}` : "none",
                    cursor: "pointer",
                    display: "flex",
                    flexDirection: "column",
                    fontFamily: "var(--font-geist-mono)",
                    gap: "5px",
                    padding: "12px 14px",
                    textAlign: "left",
                    transition: "background-color 0.15s ease",
                  }}
                >
                  <div
                    style={{
                      alignItems: "center",
                      display: "flex",
                      justifyContent: "space-between",
                      width: "100%",
                    }}
                  >
                    <span style={{ color: "var(--nav-link)", fontSize: "9px" }}>
                      {category.code}
                    </span>
                    <span
                      style={{
                        border: isLive
                          ? "1px solid rgba(34, 197, 94, 0.5)"
                          : "1px dashed var(--line-stroke-accent)",
                        borderRadius: "2px",
                        color: isLive ? "#22c55e" : "var(--nav-link)",
                        fontSize: "8px",
                        fontWeight: 700,
                        padding: "1px 5px",
                      }}
                    >
                      {category.status}
                    </span>
                  </div>
                  <div
                    style={{
                      alignItems: "center",
                      color: isSelected ? "var(--foreground)" : "var(--nav-link-hover)",
                      display: "flex",
                      fontFamily: "var(--font-geist-sans)",
                      fontSize: "13px",
                      fontWeight: 700,
                      gap: "7px",
                    }}
                  >
                    <span
                      style={{
                        backgroundColor: category.dotColor,
                        borderRadius: "50%",
                        height: "6px",
                        opacity: isLive ? 1 : 0.6,
                        width: "6px",
                      }}
                    />
                    <span>{category.name}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── LIVE CATEGORY: PAYMENT GATEWAYS ── */}
      {activeCategory.status === "LIVE" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          {/* Filter + Gateway Selector Grid */}
          <section
            style={{
              backgroundColor: "var(--line-fill)",
              border: "1px solid var(--line-stroke-accent)",
            }}
          >
            <div
              style={{
                backgroundColor: "var(--line-fill-accent)",
                borderBottom: "1px solid var(--line-stroke-accent)",
                display: "flex",
                flexDirection: "column",
                gap: "12px",
                padding: "12px 14px",
              }}
            >
              {/* Initial Subtype Filter Tabs at Top */}
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                {SUBTYPE_FILTERS.map((filter) => {
                  const selected = subTypeFilter === filter.id;
                  const count =
                    filter.id === "ALL"
                      ? liveProducts.length
                      : liveProducts.filter((p) => p.subType === filter.id).length;
                  return (
                    <button
                      key={filter.id}
                      type="button"
                      onClick={() => setSubTypeFilter(filter.id)}
                      style={{
                        backgroundColor: selected ? "var(--background)" : "transparent",
                        border: selected
                          ? "1px solid var(--foreground)"
                          : "1px solid var(--line-stroke)",
                        borderRadius: "2px",
                        color: selected ? "var(--foreground)" : "var(--nav-link)",
                        cursor: "pointer",
                        fontFamily: "var(--font-geist-mono)",
                        fontSize: "9px",
                        fontWeight: selected ? 700 : 500,
                        padding: "5px 9px",
                      }}
                    >
                      {filter.label} ({String(count).padStart(2, "0")})
                    </button>
                  );
                })}
              </div>

              {/* Per-Type B&W Desk Trays Holding Tabbed Files */}
              <div
                style={{
                  display: "grid",
                  gap: "12px",
                  gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                  width: "100%",
                }}
              >
                {SUBTYPE_FILTERS.map((filter) => {
                  const selected = subTypeFilter === filter.id;
                  const folderProducts =
                    filter.id === "ALL"
                      ? liveProducts
                      : liveProducts.filter((p) => p.subType === filter.id);
                  const count = folderProducts.length;

                  return (
                    <div
                      key={filter.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSubTypeFilter(filter.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSubTypeFilter(filter.id);
                        }
                      }}
                      className="group"
                      style={{
                        cursor: "pointer",
                        display: "flex",
                        flexDirection: "column",
                        paddingTop: "14px",
                        position: "relative",
                        textAlign: "left",
                      }}
                    >
                      {/* 3D Open Desk Tray Container (no tall back folder wall) */}
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          position: "relative",
                          width: "100%",
                        }}
                      >
                        {/* Full-Width Tabbed Files Stacked Front-to-Back Inside the Tray */}
                        <div
                          style={{
                            clipPath: "inset(-28px -4px 0px -4px)",
                            height: "118px",
                            marginLeft: "7px",
                            marginRight: "7px",
                            position: "relative",
                            zIndex: 10,
                          }}
                        >
                          {folderProducts.map((prod, cIdx) => {
                            const stepPx = count > 4 ? 12 : count === 3 ? 18 : 20;
                            const topPx = Math.max(0, 118 - 44 - (count - 1 - cIdx) * stepPx);
                            const tabPresets =
                              count === 1
                                ? [26]
                                : count === 2
                                  ? [2, 48]
                                  : count === 3
                                    ? [2, 26, 50]
                                    : [2, 50, 14, 52, 6, 46, 20];
                            const tabOffsetPct = tabPresets[cIdx % tabPresets.length] ?? 4;
                            const isProductActive = prod.id === activeProduct.id;
                            const fileKey = `${filter.id}:${prod.id}`;
                            const isFileHovered = hoveredFileKey === fileKey;
                            const baseZ = cIdx + 2;
                            const selectThisFile = (e: React.MouseEvent | React.KeyboardEvent) => {
                              e.stopPropagation();
                              setSubTypeFilter(filter.id);
                              handleSelectGateway(prod.id, false);
                            };
                            const handleEnter = () => setHoveredFileKey(fileKey);
                            const handleLeave = () =>
                              setHoveredFileKey((prev) => (prev === fileKey ? null : prev));

                            return (
                              <div
                                key={prod.id}
                                style={{
                                  display: "flex",
                                  flexDirection: "column",
                                  height: "120px",
                                  left: 0,
                                  pointerEvents: "none",
                                  position: "absolute",
                                  top: `${topPx}px`,
                                  transform: isFileHovered
                                    ? "translateY(-14px)"
                                    : isProductActive
                                      ? "translateY(-5px)"
                                      : "translateY(0)",
                                  transition: "transform 200ms cubic-bezier(0.23, 1, 0.32, 1)",
                                  width: "100%",
                                  zIndex: isFileHovered ? 26 : baseZ,
                                }}
                              >
                                {/* Notched Top Index Tab Showing Product Icon + Title (only tab + body capture pointer events) */}
                                <button
                                  type="button"
                                  title={prod.name}
                                  aria-label={`Select ${prod.name} in ${filter.label}`}
                                  onClick={selectThisFile}
                                  onMouseEnter={handleEnter}
                                  onMouseLeave={handleLeave}
                                  onFocus={handleEnter}
                                  onBlur={handleLeave}
                                  style={{
                                    alignItems: "center",
                                    backgroundColor:
                                      isFileHovered || isProductActive ? "#ffffff" : "#f4f4f5",
                                    border:
                                      isFileHovered || isProductActive
                                        ? "1.5px solid #09090b"
                                        : "1px solid #52525b",
                                    borderBottom: "none",
                                    borderRadius: "5px 5px 0 0",
                                    cursor: "pointer",
                                    display: "inline-flex",
                                    gap: "3px",
                                    height: "17px",
                                    marginLeft: `${tabOffsetPct}%`,
                                    maxWidth: "50%",
                                    padding: "0 6px",
                                    pointerEvents: "auto",
                                    position: "relative",
                                    top: "1px",
                                    width: "fit-content",
                                    zIndex: 2,
                                  }}
                                >
                                  <GatewayLogoTile idOrName={prod.id} size={10} />
                                  <span
                                    style={{
                                      color: "#09090b",
                                      fontFamily: "var(--font-geist-sans)",
                                      fontSize: "8px",
                                      fontWeight: isFileHovered || isProductActive ? 800 : 700,
                                      overflow: "hidden",
                                      textOverflow: "ellipsis",
                                      whiteSpace: "nowrap",
                                    }}
                                  >
                                    {prod.name}
                                  </span>
                                </button>

                                {/* Full-Width Ruled Index Card Body */}
                                <div
                                  role="button"
                                  tabIndex={-1}
                                  aria-label={`Open ${prod.name}`}
                                  onClick={selectThisFile}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter" || e.key === " ") {
                                      e.preventDefault();
                                      selectThisFile(e);
                                    }
                                  }}
                                  onMouseEnter={handleEnter}
                                  onMouseLeave={handleLeave}
                                  style={{
                                    backgroundColor:
                                      isFileHovered || isProductActive ? "#ffffff" : "#f4f4f5",
                                    backgroundImage:
                                      "repeating-linear-gradient(180deg, transparent 0px, transparent 6px, #e4e4e7 6px, #e4e4e7 7px)",
                                    border:
                                      isFileHovered || isProductActive
                                        ? "1.5px solid #09090b"
                                        : "1px solid #52525b",
                                    borderBottom: "none",
                                    borderRadius: "4px 4px 0 0",
                                    boxShadow: isFileHovered
                                      ? "0 -6px 14px rgba(0, 0, 0, 0.48)"
                                      : isProductActive
                                        ? "0 -3px 10px rgba(0, 0, 0, 0.4)"
                                        : "0 -1px 5px rgba(0, 0, 0, 0.22)",
                                    cursor: "pointer",
                                    display: "flex",
                                    flex: 1,
                                    flexDirection: "column",
                                    padding: "4px 7px",
                                    pointerEvents: "auto",
                                    width: "100%",
                                  }}
                                >
                                  <div
                                    style={{
                                      borderBottom:
                                        isFileHovered || isProductActive
                                          ? "1.2px solid #09090b"
                                          : "1px solid rgba(9, 9, 11, 0.35)",
                                      height: "2px",
                                      width: "100%",
                                    }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Shallow 3D Tray Rim + Inner Well */}
                        <div
                          style={{
                            background: selected
                              ? "linear-gradient(180deg, #27272a 0%, #09090b 100%)"
                              : "linear-gradient(180deg, #18181b 0%, #09090b 100%)",
                            border: selected
                              ? "1.5px solid #ffffff"
                              : "1px solid rgba(255, 255, 255, 0.28)",
                            borderBottom: "none",
                            borderRadius: "8px 8px 0 0",
                            height: "14px",
                            marginTop: "-14px",
                            position: "relative",
                            zIndex: 4,
                          }}
                        />

                        {/* Solid B&W Tray Front Wall with Centered Pill Cutout Handle */}
                        <div
                          style={{
                            alignItems: "center",
                            background: selected
                              ? "linear-gradient(180deg, #52525b 0%, #27272a 100%)"
                              : "linear-gradient(180deg, #3f3f46 0%, #18181b 100%)",
                            border: selected
                              ? "1.5px solid #ffffff"
                              : "1px solid rgba(255, 255, 255, 0.3)",
                            borderRadius: "4px 4px 10px 10px",
                            boxShadow: selected
                              ? "0 8px 18px -6px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255,255,255,0.35)"
                              : "0 6px 14px -6px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255,255,255,0.18)",
                            display: "flex",
                            height: "28px",
                            justifyContent: "center",
                            marginTop: "-12px",
                            position: "relative",
                            zIndex: 30,
                          }}
                        >
                          <span
                            aria-hidden="true"
                            style={{
                              backgroundColor: "#09090b",
                              border: "1px solid rgba(255, 255, 255, 0.32)",
                              borderRadius: "999px",
                              boxShadow: "inset 0 1px 2px rgba(0, 0, 0, 0.85)",
                              display: "inline-block",
                              height: "7px",
                              width: "34px",
                            }}
                          />
                        </div>
                      </div>

                      {/* Tray Label & File Count Underneath */}
                      <div
                        style={{
                          alignItems: "center",
                          display: "flex",
                          flexDirection: "column",
                          gap: "1px",
                          marginTop: "7px",
                          textAlign: "center",
                        }}
                      >
                        <span
                          style={{
                            color: selected ? "var(--foreground)" : "var(--nav-link-hover)",
                            fontFamily: "var(--font-geist-mono)",
                            fontSize: "9.5px",
                            fontWeight: selected ? 700 : 600,
                            letterSpacing: "0.04em",
                          }}
                        >
                          {filter.label}
                        </span>
                        <span
                          style={{
                            color: "var(--nav-link)",
                            fontFamily: "var(--font-geist-mono)",
                            fontSize: "9px",
                          }}
                        >
                          {count} {count === 1 ? "File" : "Files"}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Main Interactive Simulator */}
          <FlowSimulator
            key={`${activeProduct.id}-${scenarioParam ?? "default"}`}
            product={activeProduct}
            initialScenarioId={scenarioParam ?? undefined}
            returnParams={returnParams}
          />

          {/* Comparison Matrix Across All Gateways */}
          <section
            style={{
              backgroundColor: "var(--line-fill)",
              border: "1px solid var(--line-stroke-accent)",
            }}
          >
            <div
              style={{
                alignItems: "center",
                backgroundColor: "var(--line-fill-accent)",
                borderBottom: "1px solid var(--line-stroke-accent)",
                display: "flex",
                flexWrap: "wrap",
                fontSize: "10px",
                gap: "8px",
                justifyContent: "space-between",
                letterSpacing: "0.1em",
                padding: "10px 14px",
              }}
            >
              <span style={{ color: "var(--foreground)", fontWeight: 700 }}>
                SPEC_DATA // SIMILAR_PRODUCTS_MATRIX (CLICK ROW TO WATCH)
              </span>
              <span style={{ color: "var(--nav-link)", fontSize: "9px" }}>
                COMPARE BEFORE INTEGRATION
              </span>
            </div>

            <div className="scrollbar-hide" style={{ overflowX: "auto" }}>
              <table
                style={{
                  backgroundColor: "var(--background)",
                  borderCollapse: "collapse",
                  fontSize: "11px",
                  minWidth: "820px",
                  width: "100%",
                }}
              >
                <thead>
                  <tr
                    style={{
                      backgroundColor: "var(--line-fill)",
                      borderBottom: "1px solid var(--line-stroke-accent)",
                      color: "var(--nav-link)",
                      fontSize: "9px",
                      letterSpacing: "0.08em",
                      textAlign: "left",
                    }}
                  >
                    <th style={{ padding: "10px 12px" }}>GATEWAY</th>
                    <th style={{ padding: "10px 12px" }}>CATEGORY</th>
                    <th style={{ padding: "10px 12px" }}>ORDER / INTENT MODEL</th>
                    <th style={{ padding: "10px 12px" }}>CHECKOUT UX</th>
                    <th style={{ padding: "10px 12px" }}>TAX / MoR</th>
                    <th style={{ padding: "10px 12px" }}>WEBHOOK_HEADER</th>
                    <th style={{ padding: "10px 12px" }}>IDEAL_WHEN</th>
                  </tr>
                </thead>
                <tbody>
                  {liveProducts.map((pg) => {
                    const isSelected = pg.id === activeProduct.id;
                    return (
                      <tr
                        key={pg.id}
                        onClick={() => handleSelectGateway(pg.id, true)}
                        style={{
                          backgroundColor: isSelected
                            ? "var(--line-fill-accent)"
                            : "transparent",
                          borderBottom: "1px solid var(--line-stroke)",
                          cursor: "pointer",
                          transition: "background-color 0.15s ease",
                        }}
                      >
                        <td style={{ padding: "10px 12px", fontWeight: 700, whiteSpace: "nowrap" }}>
                          <div style={{ alignItems: "center", display: "inline-flex", gap: "9px" }}>
                            <GatewayLogoTile idOrName={pg.id} size={22} />
                            <span style={{ color: "var(--foreground)" }}>{pg.name}</span>
                          </div>
                        </td>
                        <td style={{ color: "var(--nav-link)", fontSize: "9px", padding: "10px 12px", whiteSpace: "nowrap" }}>
                          {pg.subTypeLabel}
                        </td>
                        <td style={{ color: "var(--nav-link-hover)", padding: "10px 12px", lineHeight: "1.45" }}>
                          {pg.compareSummary.orderModel}
                        </td>
                        <td style={{ color: "var(--nav-link-hover)", padding: "10px 12px", lineHeight: "1.45" }}>
                          {pg.compareSummary.checkoutUx}
                        </td>
                        <td style={{ padding: "10px 12px", whiteSpace: "nowrap" }}>
                          <span
                            style={{
                              border: pg.compareSummary.morHandled
                                ? "1px solid rgba(34, 197, 94, 0.5)"
                                : "1px solid var(--line-stroke)",
                              borderRadius: "2px",
                              color: pg.compareSummary.morHandled
                                ? "#22c55e"
                                : "var(--nav-link)",
                              fontSize: "9px",
                              fontWeight: 700,
                              padding: "2px 6px",
                            }}
                          >
                            {pg.compareSummary.morHandled ? "YES (MoR)" : "NO (MERCHANT)"}
                          </span>
                        </td>
                        <td style={{ color: "var(--foreground)", fontSize: "10px", padding: "10px 12px", whiteSpace: "nowrap" }}>
                          {pg.compareSummary.webhookHeader}
                        </td>
                        <td style={{ color: "var(--nav-link-hover)", padding: "10px 12px", lineHeight: "1.45" }}>
                          {pg.compareSummary.idealWhen}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Head-to-Head 2-Gateway Comparison Inspector */}
          <section
            style={{
              backgroundColor: "var(--line-fill)",
              border: "1px solid var(--line-stroke-accent)",
            }}
          >
            <div
              style={{
                alignItems: "center",
                backgroundColor: "var(--line-fill-accent)",
                borderBottom: "1px solid var(--line-stroke-accent)",
                display: "flex",
                flexWrap: "wrap",
                gap: "12px",
                justifyContent: "space-between",
                padding: "10px 14px",
              }}
            >
              <span style={{ color: "var(--foreground)", fontSize: "10px", fontWeight: 700, letterSpacing: "0.1em" }}>
                HEAD_TO_HEAD // SIDE_BY_SIDE_DIFF
              </span>

              <div style={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: "8px" }}>
                <select
                  value={compareLeft.id}
                  onChange={(e) => setCompareLeftId(e.target.value)}
                  aria-label="Select first gateway to compare"
                  style={{
                    backgroundColor: "var(--background)",
                    border: "1px solid var(--line-stroke-accent)",
                    borderRadius: "2px",
                    color: "var(--foreground)",
                    fontFamily: "var(--font-geist-mono)",
                    fontSize: "10px",
                    padding: "5px 8px",
                  }}
                >
                  {liveProducts.map((pg) => (
                    <option key={pg.id} value={pg.id}>
                      A: {pg.name}
                    </option>
                  ))}
                </select>
                <span style={{ color: "var(--nav-link)", fontSize: "10px" }}>VS</span>
                <select
                  value={compareRight.id}
                  onChange={(e) => setCompareRightId(e.target.value)}
                  aria-label="Select second gateway to compare"
                  style={{
                    backgroundColor: "var(--background)",
                    border: "1px solid var(--line-stroke-accent)",
                    borderRadius: "2px",
                    color: "var(--foreground)",
                    fontFamily: "var(--font-geist-mono)",
                    fontSize: "10px",
                    padding: "5px 8px",
                  }}
                >
                  {liveProducts.map((pg) => (
                    <option key={pg.id} value={pg.id}>
                      B: {pg.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div
              style={{
                backgroundColor: "var(--background)",
                display: "grid",
                gap: "0px",
                gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
              }}
            >
              {[compareLeft, compareRight].map((item, idx) => (
                <div
                  key={`${item.id}-${idx}`}
                  style={{
                    borderBottom: "1px solid var(--line-stroke)",
                    borderRight: idx === 0 ? "1px solid var(--line-stroke)" : "none",
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                    padding: "16px 14px",
                  }}
                >
                  <div
                    style={{
                      alignItems: "center",
                      display: "flex",
                      justifyContent: "space-between",
                    }}
                  >
                    <div style={{ alignItems: "center", display: "flex", gap: "8px" }}>
                      <GatewayLogoTile idOrName={item.id} size={24} />
                      <span
                        style={{
                          backgroundColor: item.accentColor,
                          borderRadius: "2px",
                          color: getAccentInk(item.accentColor),
                          fontSize: "9px",
                          fontWeight: 700,
                          padding: "2px 6px",
                        }}
                      >
                        {idx === 0 ? "NODE_A" : "NODE_B"}
                      </span>
                      <span
                        style={{
                          color: "var(--foreground)",
                          fontFamily: "var(--font-geist-sans)",
                          fontSize: "16px",
                          fontWeight: 700,
                        }}
                      >
                        {item.name}
                      </span>
                    </div>

                    <button
                      onClick={() => handleSelectGateway(item.id, true)}
                      style={{
                        backgroundColor: "var(--line-fill-accent)",
                        border: `1px solid ${item.accentColor}`,
                        borderRadius: "2px",
                        color: "var(--foreground)",
                        cursor: "pointer",
                        fontFamily: "var(--font-geist-mono)",
                        fontSize: "9px",
                        fontWeight: 700,
                        padding: "4px 8px",
                      }}
                    >
                      WATCH FLOW ↑
                    </button>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "7px", fontSize: "11px" }}>
                    <div>
                      <span style={{ color: "var(--nav-link)", fontSize: "9px" }}>PATTERN: </span>
                      <span style={{ color: "var(--foreground)" }}>{item.architecturePattern}</span>
                    </div>
                    <div>
                      <span style={{ color: "var(--nav-link)", fontSize: "9px" }}>ORDER_MODEL: </span>
                      <span style={{ color: "var(--nav-link-hover)" }}>{item.compareSummary.orderModel}</span>
                    </div>
                    <div>
                      <span style={{ color: "var(--nav-link)", fontSize: "9px" }}>CHECKOUT_UX: </span>
                      <span style={{ color: "var(--nav-link-hover)" }}>{item.compareSummary.checkoutUx}</span>
                    </div>
                    <div>
                      <span style={{ color: "var(--nav-link)", fontSize: "9px" }}>TAX_COMPLIANCE: </span>
                      <span style={{ color: "var(--foreground)" }}>{item.taxCompliance}</span>
                    </div>
                    <div>
                      <span style={{ color: "var(--nav-link)", fontSize: "9px" }}>PRICING: </span>
                      <span style={{ color: "var(--foreground)" }}>{item.pricingSummary}</span>
                    </div>
                    <div>
                      <span style={{ color: "var(--nav-link)", fontSize: "9px" }}>SETTLEMENT: </span>
                      <span style={{ color: "var(--foreground)" }}>{item.settlementTime}</span>
                    </div>
                    <div>
                      <span style={{ color: "var(--nav-link)", fontSize: "9px" }}>WEBHOOK_SIG: </span>
                      <span style={{ color: getReadableAccent(item.accentColor), fontWeight: 700 }}>
                        {item.compareSummary.webhookHeader}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : (
        /* ── PLANNED FUTURE CATEGORY BLUEPRINT VIEW ── */
        <section
          style={{
            backgroundColor: "var(--line-fill)",
            border: "1px dashed var(--line-stroke-accent)",
          }}
        >
          <div
            style={{
              alignItems: "center",
              backgroundColor: "var(--line-fill-accent)",
              borderBottom: "1px solid var(--line-stroke-accent)",
              display: "flex",
              flexWrap: "wrap",
              gap: "8px",
              justifyContent: "space-between",
              padding: "10px 14px",
            }}
          >
            <span style={{ color: "var(--foreground)", fontSize: "10px", fontWeight: 700, letterSpacing: "0.1em" }}>
              BLUEPRINT_ROADMAP // {activeCategory.code}_{activeCategory.name.toUpperCase()}
            </span>
            <span
              style={{
                border: "1px dashed var(--line-stroke-accent)",
                borderRadius: "2px",
                color: getReadableAccent(activeCategory.dotColor),
                fontSize: "9px",
                fontWeight: 700,
                padding: "2px 7px",
              }}
            >
              STATUS: SCHEDULED_EXPANSION
            </span>
          </div>

          <div style={{ backgroundColor: "var(--background)", padding: "20px 16px" }}>
            <h2
              style={{
                color: "var(--foreground)",
                fontFamily: "var(--font-geist-sans)",
                fontSize: "20px",
                fontWeight: 700,
                margin: "0 0 6px 0",
              }}
            >
              {activeCategory.name} — Coming Soon to Flow Studio
            </h2>
            <p
              style={{
                color: "var(--nav-link-hover)",
                fontFamily: "var(--font-geist-sans)",
                fontSize: "13px",
                lineHeight: "1.6",
                margin: "0 0 18px 0",
                maxWidth: "680px",
              }}
            >
              {activeCategory.description}
            </p>

            <div
              style={{
                display: "grid",
                gap: "12px",
                gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
                marginBottom: "20px",
              }}
            >
              {activeCategory.plannedProducts?.map((planned, idx) => (
                <div
                  key={planned.name}
                  style={{
                    backgroundColor: "var(--line-fill)",
                    border: "1px solid var(--line-stroke)",
                    borderRadius: "3px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "8px",
                    padding: "14px",
                  }}
                >
                  <span style={{ color: "var(--nav-link)", fontSize: "9px" }}>
                    MODULE_0{idx + 1}
                  </span>
                  <div
                    style={{
                      color: "var(--foreground)",
                      fontFamily: "var(--font-geist-sans)",
                      fontSize: "15px",
                      fontWeight: 700,
                    }}
                  >
                    {planned.name}
                  </div>
                  <div
                    style={{
                      color: "var(--nav-link-hover)",
                      fontFamily: "var(--font-geist-sans)",
                      fontSize: "12px",
                      lineHeight: "1.5",
                    }}
                  >
                    {planned.focus}
                  </div>
                  <div
                    style={{
                      backgroundColor: "var(--background)",
                      border: "1px dashed var(--line-stroke)",
                      color: getReadableAccent(activeCategory.dotColor),
                      fontSize: "10px",
                      marginTop: "auto",
                      padding: "7px 8px",
                    }}
                  >
                    {planned.sampleFlow}
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={() => handleSelectCategory("payment-gateways")}
              style={{
                backgroundColor: "var(--line-fill-accent)",
                border: "1px solid var(--line-stroke-accent)",
                borderRadius: "3px",
                color: "var(--foreground)",
                cursor: "pointer",
                fontFamily: "var(--font-geist-mono)",
                fontSize: "10px",
                fontWeight: 700,
                letterSpacing: "0.08em",
                padding: "9px 14px",
              }}
            >
              ← RETURN TO LIVE PAYMENT GATEWAY FLOWS
            </button>
          </div>
        </section>
      )}

      {/* ── BACK TO HOME LINK ── */}
      <div style={{ marginTop: "40px", display: "flex", justifyContent: "center" }}>
        <Link
          href="/"
          style={{
            fontSize: "11px",
            letterSpacing: "0.08em",
            color: "var(--nav-link)",
            textDecoration: "none",
            padding: "8px 16px",
            border: "1px solid var(--line-stroke-accent)",
            borderRadius: "3px",
            transition: "all 0.2s",
            fontFamily: "var(--font-geist-mono)",
          }}
        >
          ← BACK_TO_HOME
        </Link>
      </div>
    </main>
  );
}

