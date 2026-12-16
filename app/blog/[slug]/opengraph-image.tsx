import { ImageResponse } from "next/og";
import { blogPosts, getCategoryColor } from "../data";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default async function BlogOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = blogPosts.find((p) => p.slug === slug);

  const title = post?.title ?? "Parminder Singh — Engineering Blog";
  const excerpt =
    post?.excerpt ??
    "Engineering notes, system design, and deep dives from Parminder Singh.";
  const category = post?.category ?? "ENGINEERING";
  const postId = post?.id ?? "LOG";
  const readTime = post?.readTime ?? "5 min";
  const date = post?.date ?? "";
  const catColor = getCategoryColor(category);

  return new ImageResponse(
    (
      <div
        style={{
          backgroundColor: "#0a0a0a",
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.04) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          color: "#ededed",
          display: "flex",
          flexDirection: "column",
          height: "100%",
          justifyContent: "space-between",
          padding: "56px 64px",
          width: "100%",
        }}
      >
        {/* Top CAD Header */}
        <div
          style={{
            alignItems: "center",
            borderBottom: "1px solid rgba(255,255,255,0.16)",
            display: "flex",
            justifyContent: "space-between",
            paddingBottom: "20px",
            width: "100%",
          }}
        >
          <div style={{ alignItems: "center", display: "flex", gap: "14px" }}>
            <div
              style={{
                backgroundColor: catColor,
                borderRadius: "999px",
                height: "10px",
                width: "10px",
              }}
            />
            <span
              style={{
                color: "rgba(255,255,255,0.75)",
                fontSize: "20px",
                letterSpacing: "0.14em",
              }}
            >
              {`${postId} // ${category}`}
            </span>
          </div>

          <span
            style={{
              border: `1px solid ${catColor}`,
              color: catColor,
              fontSize: "18px",
              letterSpacing: "0.12em",
              padding: "6px 14px",
            }}
          >
            {readTime.toUpperCase()} READ
          </span>
        </div>

        {/* Center Title & Excerpt */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            marginTop: "12px",
          }}
        >
          <div
            style={{
              color: "#ffffff",
              fontSize: title.length > 52 ? "48px" : "56px",
              fontWeight: 700,
              letterSpacing: "-0.02em",
              lineHeight: 1.15,
            }}
          >
            {title}
          </div>

          <div
            style={{
              color: "rgba(255,255,255,0.68)",
              fontSize: "24px",
              lineHeight: 1.45,
            }}
          >
            {excerpt.length > 155 ? `${excerpt.slice(0, 152)}...` : excerpt}
          </div>
        </div>

        {/* Bottom Footer */}
        <div
          style={{
            alignItems: "center",
            borderTop: "1px dashed rgba(255,255,255,0.2)",
            display: "flex",
            justifyContent: "space-between",
            paddingTop: "20px",
            width: "100%",
          }}
        >
          <span
            style={{
              color: "rgba(255,255,255,0.85)",
              fontSize: "22px",
              fontWeight: 600,
            }}
          >
            Parminder Singh · parminder.pro/blog
          </span>
          <span
            style={{
              color: "rgba(255,255,255,0.5)",
              fontSize: "20px",
              letterSpacing: "0.08em",
            }}
          >
            {date}
          </span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
