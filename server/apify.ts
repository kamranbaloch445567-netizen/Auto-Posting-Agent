/**
 * Apify-backed readers for Instagram, Facebook and LinkedIn.
 *
 * The token is entered once in Settings → API keys and stored by `apiKeys.ts`.
 * When a token is saved, these readers run the official Apify Store actors and
 * normalise their output into one small post shape. When no token is saved
 * (or the actor call fails) callers fall back to the free public-page readers.
 */

import { getKey } from "./apiKeys";

const APIFY_BASE = "https://api.apify.com/v2/actors";

/** One normalised post, whichever actor produced it. */
export type ApifyPost = {
  url: string;
  caption: string;
  imageUrl: string;
  authorName: string;
  handle: string;
  authorAvatar: string;
  postedAt: string;
  likes: number;
  comments: number;
  shares: number;
  plays: number;
};

export type ApifyResult<T> =
  | { status: "ok"; value: T }
  | { status: "no-key" }
  | { status: "failed"; message: string };

export function hasApifyKey(): boolean {
  return getKey("apify").length > 0;
}

/* ------------------------------------------------------------------ */
/* Low-level run                                                       */
/* ------------------------------------------------------------------ */

type CacheEntry = { at: number; items: unknown[] };

const CACHE_TTL_MS = 2 * 60 * 1000;
const cache = new Map<string, CacheEntry>();

async function runActor(actorId: string, input: Record<string, unknown>, timeoutSecs: number): Promise<ApifyResult<unknown[]>> {
  const token = getKey("apify");
  if (!token) return { status: "no-key" };

  const cacheKey = `${actorId}:${JSON.stringify(input)}`;
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return { status: "ok", value: cached.items };

  const url =
    `${APIFY_BASE}/${encodeURIComponent(actorId)}/run-sync-get-dataset-items` +
    `?token=${encodeURIComponent(token)}&format=json&timeout=${timeoutSecs}`;

  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify(input),
      signal: AbortSignal.timeout((timeoutSecs + 20) * 1000)
    });
  } catch {
    return { status: "failed", message: "Could not reach Apify. Check the connection and try again." };
  }

  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }

  if (!res.ok) {
    const err = (body as { error?: { type?: string; message?: string } } | null)?.error;
    const type = err?.type || "";
    if (res.status === 401 || type === "token-not-provided" || type === "user-or-token-not-found") {
      return { status: "failed", message: "Apify rejected the saved token. Update it in Settings → API keys." };
    }
    if (res.status === 402) {
      return { status: "failed", message: "Apify account has no credit left for this run. Top up the Apify plan or use the free reader." };
    }
    if (res.status === 408 || type === "run-timeout-exceeded") {
      return { status: "failed", message: "Apify took too long to read this link. Try again in a moment." };
    }
    if (res.status === 429) {
      return { status: "failed", message: "Apify is rate-limiting this token. Try again in a minute." };
    }
    return { status: "failed", message: err?.message ? `Apify: ${err.message}` : `Apify refused the request (status ${res.status}).` };
  }

  const items = Array.isArray(body) ? (body as unknown[]) : [];
  cache.set(cacheKey, { at: Date.now(), items });
  return { status: "ok", value: items };
}

/* ------------------------------------------------------------------ */
/* Small helpers for reading unknown JSON                              */
/* ------------------------------------------------------------------ */

type Json = Record<string, any>;

function asObj(value: unknown): Json {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Json) : {};
}

function str(value: unknown): string {
  return typeof value === "string" ? value.trim() : value == null ? "" : String(value);
}

function num(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const clean = value.replace(/,/g, "").trim();
    const m = clean.match(/^([\d.]+)\s*([KMB])?$/i);
    if (m) {
      const suffix = (m[2] || "").toUpperCase();
      const factor = suffix === "K" ? 1_000 : suffix === "M" ? 1_000_000 : suffix === "B" ? 1_000_000_000 : 1;
      return Math.round(Number(m[1]) * factor);
    }
  }
  return 0;
}

function isoDate(value: unknown): string {
  if (typeof value === "number" && value > 0) {
    const ms = value < 10_000_000_000 ? value * 1000 : value;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? "" : d.toISOString();
  }
  const text = str(value);
  if (!text) return "";
  const d = new Date(text);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString();
}

/** Picks the first usable image URL out of an array whose items may be strings or objects. */
function firstImage(list: unknown): string {
  if (!Array.isArray(list)) return "";
  for (const item of list) {
    if (typeof item === "string" && item) return item;
    const o = asObj(item);
    // LinkedIn document pages carry an array of cover image URLs.
    const nested = Array.isArray(o.imageUrls) ? o.imageUrls.find((u): u is string => typeof u === "string" && !!u) : "";
    const hit = str(o.thumbnail) || str(o.url) || str(o.imageUrl) || str(o.displayUrl) || str(o.uri) || nested || "";
    if (hit) return hit;
  }
  return "";
}

function handleFromUrl(url: string, platform: "instagram" | "facebook" | "linkedin"): string {
  try {
    const parts = new URL(url).pathname.split("/").filter(Boolean);
    if (!parts.length) return "";
    const first = parts[0];
    if (platform === "linkedin" && ["in", "company", "posts", "feed"].includes(first)) {
      return first === "in" || first === "company" ? parts[1] || "" : "";
    }
    return first;
  } catch {
    return "";
  }
}

function withAt(handle: string): string {
  const clean = str(handle).replace(/^@/, "");
  return clean ? `@${clean}` : "";
}

/* ------------------------------------------------------------------ */
/* Instagram — apify/instagram-scraper                                 */
/* ------------------------------------------------------------------ */

const IG_ACTOR = "apify~instagram-scraper";

function normaliseInstagram(item: unknown): ApifyPost | null {
  const o = asObj(item);
  const url = str(o.url) || str(o.inputUrl);
  const image = str(o.displayUrl) || firstImage(o.images) || firstImage(o.childPosts) || str(o.videoUrl);
  const caption = str(o.caption) || str(o.alt);
  if (!url && !image) return null;
  const owner = str(o.ownerUsername);
  return {
    url,
    caption,
    imageUrl: image,
    authorName: str(o.ownerFullName) || owner,
    handle: withAt(owner),
    authorAvatar: "",
    postedAt: isoDate(o.timestamp),
    likes: num(o.likesCount),
    comments: num(o.commentsCount),
    shares: 0,
    plays: num(o.videoPlayCount) || num(o.videoViewCount)
  };
}

export async function apifyInstagram(url: string, limit: number): Promise<ApifyResult<ApifyPost[]>> {
  const isPost = /\/(p|reel|tv)\//i.test(url);
  const result = await runActor(
    IG_ACTOR,
    { directUrls: [url], resultsType: "posts", resultsLimit: isPost ? 1 : Math.max(1, limit) },
    90
  );
  if (result.status !== "ok") return result;
  const posts = result.value.map(normaliseInstagram).filter((p): p is ApifyPost => p !== null);
  if (!posts.length) return { status: "failed", message: "Apify returned no Instagram post for this link." };
  return { status: "ok", value: posts };
}

/* ------------------------------------------------------------------ */
/* Facebook — thedoor/facebook-page-scraper                            */
/*                                                                     */
/* Apify's official `apify/facebook-posts-scraper` charges $35/month   */
/* flat, which a free Apify plan cannot run. `thedoor` is charged per  */
/* result (~$0.009), so the free $5 monthly credit covers it, and it   */
/* also returns the poster thumbnail.                                  */
/* ------------------------------------------------------------------ */

const FB_ACTOR = "thedoor~facebook-page-scraper";

function normaliseFacebook(item: unknown): ApifyPost | null {
  const o = asObj(item);
  const post = asObj(o.post);
  const page = asObj(o.page);
  const created = asObj(o.created);
  const engagement = asObj(o.engagement);
  const media = Array.isArray(o.media) ? o.media : [];

  let image = "";
  for (const m of media) {
    const mo = asObj(m);
    const hit = str(mo.thumbnail) || str(mo.uri) || str(mo.url);
    if (hit) {
      image = hit;
      break;
    }
  }

  const url = str(post.url) || str(o.url);
  const caption = str(post.text) || str(o.text);
  if (!url && !image && !caption) return null;

  const pageUrl = str(page.url);
  const handle = handleFromUrl(pageUrl, "facebook") || str(page.name);
  const isImageUri = /^https?:\/\//.test(image);

  return {
    url,
    caption,
    imageUrl: isImageUri && /(scontent|fbcdn|cdninstagram)/i.test(image) ? image : "",
    authorName: str(page.name) || handle,
    handle: withAt(handle),
    authorAvatar: "",
    postedAt: isoDate(created.time) || isoDate(created.timestamp),
    likes: num(engagement.reactions),
    comments: num(engagement.comments),
    shares: num(engagement.shares),
    plays: num(engagement.views)
  };
}

export async function apifyFacebook(url: string, limit: number): Promise<ApifyResult<ApifyPost[]>> {
  const isPost = /\/(posts|videos|reel|watch|photo|permalink)/i.test(url) || /[?&](story_fbid|fbid)=/.test(url);
  // A single post URL is passed as its own "page" input; the actor returns that post.
  const result = await runActor(
    FB_ACTOR,
    isPost ? { pageUrls: [url], postsToScrape: 1 } : { pageUrls: [url], postsToScrape: Math.max(1, limit) },
    150
  );
  if (result.status !== "ok") return result;
  const posts = result.value
    .map(normaliseFacebook)
    .filter((p): p is ApifyPost => p !== null)
    .sort((a, b) => (b.postedAt || "").localeCompare(a.postedAt || ""));
  if (!posts.length) return { status: "failed", message: "Apify returned no Facebook post for this link." };
  return { status: "ok", value: posts };
}

/* ------------------------------------------------------------------ */
/* LinkedIn — apimaestro/linkedin-post-detail (single post)            */
/*            harvestapi/linkedin-profile-posts (account feed)         */
/* ------------------------------------------------------------------ */

const LI_POST_ACTOR = "apimaestro~linkedin-post-detail";
const LI_PROFILE_ACTOR = "harvestapi~linkedin-profile-posts";

function normaliseLinkedInPostDetail(item: unknown): ApifyPost | null {
  const o = asObj(item);
  const post = asObj(o.post);
  const author = asObj(o.author);
  const stats = asObj(o.stats);
  const media = Array.isArray(o.media) ? o.media : [];
  const created = asObj(post.created_at);
  const url = str(post.url) || str(o.url) || str(post.linkedinUrl);
  const image = firstImage(media);
  const caption = str(post.text) || str(post.content);
  if (!url && !image && !caption) return null;
  const handle = handleFromUrl(str(author.profile_url), "linkedin");
  return {
    url,
    caption,
    imageUrl: image,
    authorName: str(author.name),
    handle: withAt(handle),
    authorAvatar: str(author.profile_picture),
    postedAt: isoDate(created.date) || isoDate(created.timestamp),
    likes: num(stats.total_reactions) || num(stats.likes),
    comments: num(stats.comments),
    shares: num(stats.shares),
    plays: 0
  };
}

function normaliseLinkedInProfilePost(item: unknown): ApifyPost | null {
  const o = asObj(item);
  const author = asObj(o.author);
  const avatar = asObj(author.avatar);
  const posted = asObj(o.postedAt);
  const engagement = asObj(o.engagement);
  const url = str(o.linkedinUrl) || str(o.url);
  const doc = asObj(o.document);
  // Only real post media counts here: `header.image` is sometimes just the
  // author's profile photo, which is not a poster.
  const image = firstImage(o.postImages) || firstImage(doc.coverPages) || firstImage(o.video) || "";
  const caption = str(o.content) || str(o.text);
  if (!url && !image && !caption) return null;
  const handle = str(author.publicIdentifier) || handleFromUrl(str(author.linkedinUrl), "linkedin");
  return {
    url,
    caption,
    imageUrl: image,
    authorName: str(author.name),
    handle: withAt(handle),
    authorAvatar: str(avatar.url),
    postedAt: isoDate(posted.date) || isoDate(posted.timestamp),
    likes: num(engagement.likes),
    comments: num(engagement.comments),
    shares: num(engagement.shares),
    plays: 0
  };
}

export async function apifyLinkedInPost(url: string): Promise<ApifyResult<ApifyPost[]>> {
  const result = await runActor(LI_POST_ACTOR, { post_urls: [url] }, 90);
  if (result.status !== "ok") return result;
  const posts = result.value.map(normaliseLinkedInPostDetail).filter((p): p is ApifyPost => p !== null);
  if (!posts.length) return { status: "failed", message: "Apify returned no LinkedIn post for this link." };
  return { status: "ok", value: posts };
}

export async function apifyLinkedInProfile(url: string, limit: number): Promise<ApifyResult<ApifyPost[]>> {
  const result = await runActor(LI_PROFILE_ACTOR, { targetUrls: [url], maxPosts: Math.max(1, limit) }, 120);
  if (result.status !== "ok") return result;
  const posts = result.value
    .map(normaliseLinkedInProfilePost)
    .filter((p): p is ApifyPost => p !== null)
    .sort((a, b) => (b.postedAt || "").localeCompare(a.postedAt || ""));
  if (!posts.length) return { status: "failed", message: "Apify returned no posts for this LinkedIn account." };
  return { status: "ok", value: posts };
}

/** Drops cached actor results (used after the token is changed). */
export function clearApifyCache() {
  cache.clear();
}
