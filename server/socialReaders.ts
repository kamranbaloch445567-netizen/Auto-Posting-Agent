/**
 * Instagram and Facebook readers built on the Crawlee page session.
 *
 * Both platforms render a public logged-out page for a real browser. That page
 * carries the post's `og:image` (the poster), `og:description` (caption plus
 * engagement counts) and, for a profile, links to its recent posts. Reading it
 * needs no key and no login, only a browser-like request.
 */

import { crawlPage } from "./browserCrawl.ts";

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function decodeHtmlEntities(text: string): string {
  return String(text || "")
    .replace(/&(amp|lt|gt|quot|apos|nbsp);/g, (_a, name: string) => ENTITIES[name] ?? _a)
    .replace(/&#(\d+);/g, (_a, dec: string) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_a, hex: string) => String.fromCharCode(parseInt(hex, 16)));
}

function metaContent(html: string, property: string): string {
  const escaped = property.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const forward = new RegExp(`<meta[^>]+property=["']${escaped}["'][^>]*content=["']([^"']*)["']`, "i");
  const reverse = new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*property=["']${escaped}["']`, "i");
  const hit = html.match(forward) || html.match(reverse);
  return hit ? decodeHtmlEntities(hit[1]) : "";
}

/** Splits `28K likes, 200 comments - natgeo on November 17, 2026: "…"` into parts. */
function readEngagement(text: string): { likes: number; comments: number } {
  const toNumber = (raw: string | undefined): number => {
    if (!raw) return 0;
    const clean = raw.replace(/,/g, "").trim();
    const m = clean.match(/^([\d.]+)\s*([KMB])?$/i);
    if (!m) return 0;
    const base = Number(m[1]);
    const suffix = (m[2] || "").toUpperCase();
    const factor = suffix === "K" ? 1_000 : suffix === "M" ? 1_000_000 : suffix === "B" ? 1_000_000_000 : 1;
    return Math.round(base * factor);
  };
  return {
    likes: toNumber((text.match(/([\d.,]+[KMB]?)\s+likes?/i) || [])[1]),
    comments: toNumber((text.match(/([\d.,]+[KMB]?)\s+comments?/i) || [])[1])
  };
}

/** Reads `natgeo on November 17, 2026` out of the og:description. */
function readPostedAt(text: string): string {
  const hit = text.match(/\bon\s+([A-Z][a-z]+\s+\d{1,2},\s+\d{4})/);
  if (!hit) return "";
  const parsed = new Date(hit[1]);
  return Number.isNaN(parsed.getTime()) ? "" : parsed.toISOString();
}

/** The caption is the quoted part after the date, unescaped. */
function readCaption(text: string): string {
  const quoted = text.match(/:\s*"([\s\S]+)"\s*$/);
  const body = quoted ? quoted[1] : text;
  return decodeHtmlEntities(body.replace(/\\u([0-9a-fA-F]{4})/g, (_a, hex: string) => String.fromCharCode(parseInt(hex, 16)))).trim();
}

export type SocialPost = {
  url: string;
  caption: string;
  imageUrl: string;
  authorName: string;
  handle: string;
  postedAt: string;
  likes: number;
  comments: number;
};

export type SocialRead<T> = { status: "ok"; value: T } | { status: "blocked" } | { status: "missing" };

/** Reads one Instagram post (`/p/…`, `/reel/…`) into a post record. */
export async function readInstagramPost(url: string): Promise<SocialRead<SocialPost>> {
  const page = await crawlPage(url);
  if (!page.ok || !page.html) return page.status === 429 || page.status === 999 ? { status: "blocked" } : { status: "missing" };

  const image = metaContent(page.html, "og:image");
  const description = metaContent(page.html, "og:description");
  const title = metaContent(page.html, "og:title");

  if (!image && !description) return { status: "missing" };

  const { likes, comments } = readEngagement(description);
  const handle = (url.match(/instagram\.com\/([^/]+)\//i) || [])[1] || (title.match(/\(@([^)]+)\)/) || [])[1] || "";

  return {
    status: "ok",
    value: {
      url,
      caption: readCaption(description),
      imageUrl: image,
      authorName: handle,
      handle: handle ? `@${handle}` : "",
      postedAt: readPostedAt(description),
      likes,
      comments
    }
  };
}

/** Reads an Instagram profile page into its recent post URLs. */
export async function readInstagramProfile(url: string): Promise<SocialRead<{ handle: string; displayName: string; avatar: string; posts: string[] }>> {
  const page = await crawlPage(url);
  if (!page.ok || !page.html) return page.status === 429 || page.status === 999 ? { status: "blocked" } : { status: "missing" };

  const title = metaContent(page.html, "og:title");
  const avatar = metaContent(page.html, "og:image");
  const handle = (url.match(/instagram\.com\/([^/?#]+)/i) || [])[1] || "";
  const displayName = title.replace(/\s*\(@[^)]+\).*$/, "").trim() || handle;

  const seen = new Set<string>();
  const posts: string[] = [];
  for (const m of page.html.matchAll(/href="(\/[A-Za-z0-9_.]+\/(?:p|reel)\/[A-Za-z0-9_-]+)\/?"/g)) {
    const path = m[1];
    if (seen.has(path)) continue;
    seen.add(path);
    posts.push(`https://www.instagram.com${path}/`);
    if (posts.length >= 6) break;
  }

  return { status: "ok", value: { handle, displayName, avatar, posts } };
}

/** Reads one Facebook video/post page into a post record. */
export async function readFacebookPost(url: string): Promise<SocialRead<SocialPost>> {
  const page = await crawlPage(url);
  if (!page.ok || !page.html) return page.status === 429 || page.status === 999 ? { status: "blocked" } : { status: "missing" };

  const html = page.html;
  const description = metaContent(html, "og:description");
  const title = metaContent(html, "og:title");
  const directImage = metaContent(html, "og:image");

  // Facebook often omits og:image on video posts; the real poster is the first
  // large `scontent…/t15…` frame in the page. Profile pictures (t39.30808) are
  // excluded on purpose.
  let image = directImage;
  if (!image) {
    const frames = [...html.matchAll(/https:\/\/scontent[^"'\\ ]+\/t15\.\d+-\d+\/[^"'\\ ]+/g)]
      .map(m => m[0].replace(/\\\//g, "/"))
      .map(u => decodeHtmlEntities(u))
      .filter(u => /mx1080|mx576|mx720|mx960/i.test(u));
    image = frames[0] || "";
  }

  if (!image && !description) return { status: "missing" };

  const handle = (url.match(/facebook\.com\/([^/?#]+)/i) || [])[1] || "";
  const authorName = title.replace(/^Facebook$/i, "") || handle;
  const { likes, comments } = readEngagement(html.slice(0, 400000));

  return {
    status: "ok",
    value: {
      url,
      caption: description || title,
      imageUrl: image,
      authorName,
      handle: handle ? `@${handle}` : "",
      postedAt: "",
      likes,
      comments
    }
  };
}

export function isSocialCdnHost(rawUrl: string): boolean {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    return (
      host.endsWith("cdninstagram.com") ||
      host.endsWith("fbcdn.net") ||
      host === "instagram.com" ||
      host.endsWith(".instagram.com") ||
      host.endsWith("facebook.com")
    );
  } catch {
    return false;
  }
}