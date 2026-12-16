import type { Metadata } from "next";
import { blogPosts } from "../data";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = blogPosts.find((p) => p.slug === slug);

  if (!post) {
    return {
      title: "Post Not Found | Parminder Singh",
      description: "The requested blog post could not be found.",
    };
  }

  const pageUrl = `https://parminder.pro/blog/${post.slug}`;

  return {
    title: `${post.title} | Parminder Singh`,
    description: post.excerpt,
    keywords: post.tags,
    openGraph: {
      title: post.title,
      description: post.excerpt,
      url: pageUrl,
      siteName: "Parminder Singh Blog",
      type: "article",
      publishedTime: post.date,
      authors: ["Parminder Singh"],
      tags: post.tags,
      ...(post.coverImage
        ? {
            images: [
              {
                url: post.coverImage,
                width: 1200,
                height: 630,
                alt: post.title,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.excerpt,
      ...(post.coverImage ? { images: [post.coverImage] } : {}),
    },
  };
}

export default function BlogSlugLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
