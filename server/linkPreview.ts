/**
 * Link → real post resolver.
 *
 * TikTok  — public tikwm endpoint returns the post's cover image, caption,
 *           author and engagement numbers. No key, no login.
 * LinkedIn — public logged-out pages (`/posts/...` and `/in/...`) are readable
 *           without cookies, so a profile link can be followed to its newest
 *           post, and `/api/feed` can list the account's recent posts.
 *
 * Facebook and Instagram still need a token or a provider, so this module says
 * so plainly instead of inventing data.
 */

import { readLinkedInFeed, readLinkedInPost, readLinkedInHandle, isLinkedInImageHost } from "./linkedin";
import { readInstagramPost, readInstagramProfile, readFacebookPost, isSocialCdnHost } from "./socialReaders";
import {
  hasApifyKey,
  apifyInstagram,
  apifyFacebook,
  apifyLinkedInPost,
  apifyLinkedInProfile,
  type ApifyPost
} from "./apify";
import { readTikTokWithYtDlp } from "./ytdlp";

const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export type Platform = "linkedin" | "facebook" | "instagram" | "tiktok";

export type LinkPreview =
  | {
      ok: true;
      platform: Platform;
      url: string;
      handle: string;
      authorName: string;
      authorAvatar: string;
      caption: string;
      posterUrl: string;
      posterWidth: number;
      posterHeight: number;
      postedAt: string;
      durationSeconds: number;
      stats: { likes: number; comments: number; shares: number; plays: number };
      source: "tiktok" | "linkedin" | "instagram" | "facebook";
      fetchedAt: string;
    }
  | {
      ok: false;
      platform: Platform | null;
      reason: "unsupported-platform" | "needs-connection" | "not-a-post" | "fetch-failed" | "bad-url" | "rate-limited";
      message: string;
    };

/** Hosts the image proxy is allowed to read from. Anything else is refused. */
const IMAGE_HOST_ALLOWLIST = [
  "tiktokcdn.com",
  "tiktokcdn-us.com",
  "tiktokcdn-eu.com",
  "ibytedtos.com",
  "tiktok.com",
  // Apify sometimes serves actor media through its own storage/CDN.
  "apifyusercontent.com",
  "api.apify.com"
];

export function isAllowedImageHost(rawUrl: string): boolean {
  if (isLinkedInImageHost(rawUrl)) return true;
  if (isSocialCdnHost(rawUrl)) return true;
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== "https:") return false;
    const host = u.hostname.toLowerCase();
    return IMAGE_HOST_ALLOWLIST.some(domain => host === domain || host.endsWith(`.${domain}`));
  } catch {
    return false;
  }
}

export function detectPlatform(rawUrl: string): Platform | null {
  const u = rawUrl.toLowerCase();
  if (u.includes("linkedin")) return "linkedin";
  if (u.includes("facebook") || u.includes("fb.com") || u.includes("fb.me")) return "facebook";
  if (u.includes("instagram") || u.includes("instagr.am")) return "instagram";
  if (u.includes("tiktok")) return "tiktok";
  return null;
}

function stripAt(handle: string): string {
  return String(handle || "").replace(/^@/, "");
}

/**
 * Picks the newest post, preferring one that actually carries a poster image.
 * The app exists to lift posters, so a text-only post is a poor first result.
 */
function newestWithPoster(posts: ApifyPost[]): ApifyPost {
  const sorted = [...posts].sort((a, b) => (b.postedAt || "").localeCompare(a.postedAt || ""));
  return sorted.find(p => p.imageUrl) || sorted[0];
}

/** Turns an Apify actor item into the same LinkPreview shape the UI already reads. */
function fromApify(p: ApifyPost, platform: Platform, source: "instagram" | "facebook" | "linkedin"): LinkPreview {
  return {
    ok: true,
    platform,
    url: p.url,
    handle: p.handle || `@${platform}`,
    authorName: p.authorName || p.handle || platform,
    authorAvatar: p.authorAvatar ? `/api/image?src=${encodeURIComponent(p.authorAvatar)}` : "",
    caption: p.caption,
    posterUrl: p.imageUrl ? `/api/image?src=${encodeURIComponent(p.imageUrl)}` : "",
    posterWidth: 0,
    posterHeight: 0,
    postedAt: p.postedAt || new Date().toISOString(),
    durationSeconds: 0,
    stats: { likes: p.likes, comments: p.comments, shares: p.shares, plays: p.plays },
    source,
    fetchedAt: new Date().toISOString()
  };
}

/** Apify-backed feed (account posts, newest first) used by `/api/feed` and account watching. */
async function apifyFeed(
  platform: "instagram" | "facebook" | "linkedin",
  url: string,
  limit: number
): Promise<{ ok: true; posts: ApifyPost[] } | { ok: false; message: string } | null> {
  if (!hasApifyKey()) return null;
  const result =
    platform === "instagram"
      ? await apifyInstagram(url, limit)
      : platform === "facebook"
        ? await apifyFacebook(url, limit)
        : await apifyLinkedInProfile(url, limit);
  if (result.status === "ok") return { ok: true, posts: result.value };
  if (result.status === "no-key") return null;
  return { ok: false, message: result.message };
}

/** Follows vm.tiktok.com / vt.tiktok.com short links to the canonical post URL. */
async function followShortLink(url: string): Promise<string> {
  if (!/vm\.tiktok\.com|vt\.tiktok\.com/i.test(url)) return url;
  try {
    const res = await fetch(url, {
      redirect: "follow",
      headers: { "user-agent": BROWSER_UA, accept: "text/html" },
      signal: AbortSignal.timeout(10000)
    });
    return res.url && res.url !== url ? res.url : url;
  } catch {
    return url;
  }
}

const tiktokFailure = (reason: "not-a-post" | "fetch-failed", message: string): LinkPreview => ({
  ok: false,
  platform: "tiktok",
  reason,
  message
});

type TikwmData = {
  id?: string;
  title?: string;
  cover?: string;
  origin_cover?: string;
  ai_dynamic_cover?: string;
  duration?: number;
  create_time?: number;
  play_count?: number;
  digg_count?: number;
  comment_count?: number;
  share_count?: number;
  author?: { unique_id?: string; nickname?: string; avatar?: string };
};

async function resolveTikTok(url: string): Promise<LinkPreview> {
  const finalUrl = await followShortLink(url);

  if (!/\/(video|photo)\/\d+/i.test(finalUrl)) {
    return tiktokFailure(
      "not-a-post",
      "This is a TikTok profile link. Paste a specific post link (one that contains /video/) so we can read its poster."
    );
  }

  // Free, local reader first: yt-dlp needs no key and no login.
  const local = await readTikTokWithYtDlp(finalUrl);
  if (local.status === "ok") {
    const p = local.value;
    return {
      ok: true,
      platform: "tiktok",
      url: p.url || finalUrl,
      handle: p.handle || "@tiktok",
      authorName: p.authorName || p.handle || "TikTok creator",
      authorAvatar: "",
      caption: p.caption,
      posterUrl: p.imageUrl ? `/api/image?src=${encodeURIComponent(p.imageUrl)}` : "",
      posterWidth: 0,
      posterHeight: 0,
      postedAt: p.postedAt || new Date().toISOString(),
      durationSeconds: p.durationSeconds,
      stats: { likes: p.likes, comments: p.comments, shares: p.shares, plays: p.plays },
      source: "tiktok",
      fetchedAt: new Date().toISOString()
    };
  }

  return resolveTikTokViaTikwm(finalUrl);
}

/** Secondary free reader: the public tikwm endpoint. */
async function resolveTikTokViaTikwm(finalUrl: string): Promise<LinkPreview> {
  let res: Response;
  try {
    res = await fetch(`https://www.tikwm.com/api/?url=${encodeURIComponent(finalUrl)}`, {
      headers: { "user-agent": BROWSER_UA, accept: "application/json" },
      signal: AbortSignal.timeout(25000)
    });
  } catch {
    return tiktokFailure("fetch-failed", "TikTok did not respond. Check the connection and try the link again.");
  }

  if (!res.ok) {
    return tiktokFailure("fetch-failed", `The TikTok reader refused this link (status ${res.status}). Try again in a moment.`);
  }

  let body: { code?: number; msg?: string; data?: TikwmData };
  try {
    body = (await res.json()) as { code?: number; msg?: string; data?: TikwmData };
  } catch {
    return tiktokFailure("fetch-failed", "TikTok returned something that was not readable post data.");
  }

  const data = body.data;
  if (body.code !== 0 || !data) {
    return tiktokFailure(
      "fetch-failed",
      body.msg && body.msg !== "success"
        ? `TikTok could not read this post: ${body.msg}`
        : "TikTok could not read this post. It may be private or deleted."
    );
  }

  const cover = data.origin_cover || data.cover || data.ai_dynamic_cover || "";
  if (!cover) {
    return tiktokFailure("fetch-failed", "TikTok returned this post without a poster image.");
  }

  const uniqueId = stripAt(data.author?.unique_id || "");
  const authorName = data.author?.nickname || uniqueId || "TikTok creator";
  const postedAt = data.create_time ? new Date(data.create_time * 1000).toISOString() : new Date().toISOString();

  return {
    ok: true,
    platform: "tiktok",
    url: finalUrl,
    handle: uniqueId ? `@${uniqueId}` : "@tiktok",
    authorName,
    authorAvatar: data.author?.avatar || "",
    caption: data.title || "",
    posterUrl: `/api/image?src=${encodeURIComponent(cover)}`,
    posterWidth: 0,
    posterHeight: 0,
    postedAt,
    durationSeconds: typeof data.duration === "number" ? data.duration : 0,
    stats: {
      likes: data.digg_count || 0,
      comments: data.comment_count || 0,
      shares: data.share_count || 0,
      plays: data.play_count || 0
    },
    source: "tiktok",
    fetchedAt: new Date().toISOString()
  };
}

const CONNECTION_GUIDANCE: Record<Exclude<Platform, "tiktok" | "linkedin">, string> = {
  instagram:
    "Add an Apify token in Settings → API keys to read Instagram posts and accounts. Without it, Instagram's public page only sometimes returns a single post.",
  facebook:
    "Add an Apify token in Settings → API keys to read Facebook posts and pages reliably. Without it, only some public video posts can be read."
};

/** Joins an Apify failure onto the fallback failure so the user sees the real cause. */
function withProviderNote(fallback: LinkPreview, apifyMessage: string): LinkPreview {
  if (fallback.ok) return fallback;
  return { ...fallback, message: fallback.message + ` Apify said: ${apifyMessage}` };
}

/** Same as `withProviderNote`, for the plain `{ ok:false, message }` feed failures. */
function withProviderNoteMsg<T extends { ok: false; message: string }>(fallback: T, apifyMessage: string): T {
  return { ...fallback, message: fallback.message + ` Apify said: ${apifyMessage}` };
}

/**
 * LinkedIn resolves from its public, logged-out pages.
 *
 * A `/posts/...` link is read directly. A profile or company link is followed to
 * the newest post in its Activity section, which is what "pick up posters from
 * this account" needs on the first add.
 */
async function resolveLinkedInPublic(url: string): Promise<LinkPreview> {
  const { handle, kind } = readLinkedInHandle(url);

  const blocked: LinkPreview = {
    ok: false,
    platform: "linkedin",
    reason: "rate-limited",
    message:
      "LinkedIn is temporarily refusing requests from this server (it limits automated visitors). Wait a few minutes and try again — the link itself is fine."
  };

  if (kind === "post") {
    const read = await readLinkedInPost(url);
    if (read.status === "blocked") return blocked;
    if (read.status === "missing") {
      return {
        ok: false,
        platform: "linkedin",
        reason: "fetch-failed",
        message: "LinkedIn did not return this post. It may be private, deleted, or only visible when signed in."
      };
    }
    const post = read.value;
    if (!post.caption && !post.imageUrl) {
      return {
        ok: false,
        platform: "linkedin",
        reason: "fetch-failed",
        message: "This LinkedIn post did not include a readable caption or poster image."
      };
    }
    return {
      ok: true,
      platform: "linkedin",
      url: post.url,
      handle: post.handle ? `@${post.handle}` : "@linkedin",
      authorName: post.authorName,
      authorAvatar: "",
      caption: post.caption || post.title,
      posterUrl: post.imageUrl ? `/api/image?src=${encodeURIComponent(post.imageUrl)}` : "",
      posterWidth: 0,
      posterHeight: 0,
      postedAt: post.postedAt || new Date().toISOString(),
      durationSeconds: 0,
      stats: { likes: post.likes, comments: post.comments, shares: 0, plays: 0 },
      source: "linkedin",
      fetchedAt: new Date().toISOString()
    };
  }

  // Profile or company: read the account, then take its newest post.
  const read = await readLinkedInFeed(url);
  if (read.status === "blocked") return blocked;
  if (read.status === "missing") {
    return {
      ok: false,
      platform: "linkedin",
      reason: "fetch-failed",
      message: "LinkedIn did not return this account. Check that the profile is public."
    };
  }
  const feed = read.value;
  if (!feed.posts.length) {
    return {
      ok: false,
      platform: "linkedin",
      reason: "not-a-post",
      message: `${feed.displayName || "This account"} has no public posts to read yet. Paste one of its post links instead.`
    };
  }
  const newest = feed.posts[0];
  return {
    ok: true,
    platform: "linkedin",
    url: newest.url || url,
    handle: `@${handle}`,
    authorName: feed.displayName || newest.authorName,
    authorAvatar: feed.avatar ? `/api/image?src=${encodeURIComponent(feed.avatar)}` : "",
    caption: newest.caption || newest.title,
    posterUrl: newest.imageUrl ? `/api/image?src=${encodeURIComponent(newest.imageUrl)}` : "",
    posterWidth: 0,
    posterHeight: 0,
    postedAt: newest.postedAt || new Date().toISOString(),
    durationSeconds: 0,
    stats: { likes: newest.likes, comments: newest.comments, shares: 0, plays: 0 },
    source: "linkedin",
    fetchedAt: new Date().toISOString()
  };
}

/**
 * LinkedIn: when an Apify token is saved the actors are tried first (they are
 * not rate-limited like the public page); otherwise, or if the actor fails, the
 * free public reader is used.
 */
async function resolveLinkedIn(url: string): Promise<LinkPreview> {
  const { kind } = readLinkedInHandle(url);

  let apifyNote = "";
  if (hasApifyKey()) {
    const viaApify = kind === "post" ? await apifyLinkedInPost(url) : await apifyLinkedInProfile(url, 1);
    if (viaApify.status === "ok") return fromApify(viaApify.value[0], "linkedin", "linkedin");
    if (viaApify.status === "failed") apifyNote = viaApify.message;
  }

  const fallback = await resolveLinkedInPublic(url);
  return apifyNote ? withProviderNote(fallback, apifyNote) : fallback;
}

/**
 * Lists the recent posts of an account, newest first. This is what the app polls
 * to notice a new poster on a watched account.
 */
export async function resolveFeed(rawUrl: string): Promise<
  | { ok: true; platform: Platform; handle: string; displayName: string; posts: LinkPreview[]; fetchedAt: string }
  | { ok: false; platform: Platform | null; reason: string; message: string }
> {
  const url = (rawUrl || "").trim();
  if (!url) return { ok: false, platform: null, reason: "bad-url", message: "Paste a link first." };

  let parsed: URL;
  try {
    parsed = new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`);
  } catch {
    return { ok: false, platform: null, reason: "bad-url", message: "That does not look like a link." };
  }

  const platform = detectPlatform(parsed.hostname + parsed.pathname);
  if (!platform) return { ok: false, platform: null, reason: "unsupported-platform", message: "Unsupported link." };

  // Apify-backed feeds (Instagram, Facebook, LinkedIn) when a token is saved.
  let apifyNote = "";
  if (platform !== "tiktok" && hasApifyKey()) {
    const viaApify = await apifyFeed(platform, parsed.toString(), 6);
    if (viaApify?.ok) {
      const ordered = [...viaApify.posts].sort((a, b) => (b.postedAt || "").localeCompare(a.postedAt || ""));
      const posts = ordered.map(p => fromApify(p, platform, platform)) as LinkPreview[];
      const first = posts[0];
      const okFirst = first && first.ok ? first : null;
      return {
        ok: true,
        platform,
        handle: okFirst?.handle || `@${platform}`,
        displayName: okFirst?.authorName || platform,
        posts,
        fetchedAt: new Date().toISOString()
      };
    }
    if (viaApify && !viaApify.ok) {
      // An invalid or unpaid token is worth saying plainly; other failures fall through to the free reader.
      if (/token|credit/i.test(viaApify.message)) {
        return { ok: false, platform, reason: "fetch-failed", message: viaApify.message };
      }
      apifyNote = viaApify.message;
    }
  }

  if (platform !== "linkedin") {
    const fallback = {
      ok: false as const,
      platform,
      reason: "needs-connection",
      message:
        platform === "tiktok"
          ? "TikTok account watching is not built yet. Add a single post link for now."
          : CONNECTION_GUIDANCE[platform]
    };
    return apifyNote ? withProviderNoteMsg(fallback, apifyNote) : fallback;
  }

  const read = await readLinkedInFeed(parsed.toString());
  if (read.status === "blocked") {
    const blockedFeed = {
      ok: false as const,
      platform,
      reason: "rate-limited",
      message:
        "LinkedIn is temporarily refusing requests from this server (it limits automated visitors). Wait a few minutes and try again."
    };
    return apifyNote ? withProviderNoteMsg(blockedFeed, apifyNote) : blockedFeed;
  }
  if (read.status === "missing") {
    const missingFeed = { ok: false as const, platform, reason: "fetch-failed", message: "LinkedIn did not return this account." };
    return apifyNote ? withProviderNoteMsg(missingFeed, apifyNote) : missingFeed;
  }
  const feed = read.value;

  const posts: LinkPreview[] = feed.posts.map(p => ({
    ok: true as const,
    platform: "linkedin" as const,
    url: p.url,
    handle: `@${feed.handle}`,
    authorName: p.authorName || feed.displayName,
    authorAvatar: feed.avatar ? `/api/image?src=${encodeURIComponent(feed.avatar)}` : "",
    caption: p.caption || p.title,
    posterUrl: p.imageUrl ? `/api/image?src=${encodeURIComponent(p.imageUrl)}` : "",
    posterWidth: 0,
    posterHeight: 0,
    postedAt: p.postedAt || "",
    durationSeconds: 0,
    stats: { likes: p.likes, comments: p.comments, shares: 0, plays: 0 },
    source: "linkedin" as const,
    fetchedAt: new Date().toISOString()
  }));

  return {
    ok: true,
    platform,
    handle: `@${feed.handle}`,
    displayName: feed.displayName,
    posts,
    fetchedAt: new Date().toISOString()
  };
}

/** Reads one Instagram post (or an account's newest post). Apify first when a token is saved. */
async function resolveInstagram(url: string): Promise<LinkPreview> {
  const isPost = /\/(p|reel|tv)\//i.test(new URL(url).pathname);

  let apifyNote = "";
  if (hasApifyKey()) {
    const viaApify = await apifyInstagram(url, isPost ? 1 : 6);
    if (viaApify.status === "ok") {
      const newest = newestWithPoster(viaApify.value);
      return fromApify(newest, "instagram", "instagram");
    }
    if (viaApify.status === "failed") apifyNote = viaApify.message;
  }

  const fallback = await resolveInstagramPublic(url, isPost);
  return apifyNote ? withProviderNote(fallback, apifyNote) : fallback;
}

async function resolveInstagramPublic(url: string, isPost: boolean): Promise<LinkPreview> {
  if (!isPost) {
    const profile = await readInstagramProfile(url);
    if (profile.status === "ok" && profile.value.posts.length) {
      const first = await readInstagramPost(profile.value.posts[0]);
      if (first.status === "ok") {
        const p = first.value;
        return {
          ok: true,
          platform: "instagram",
          url: p.url,
          handle: profile.value.handle ? `@${profile.value.handle}` : p.handle,
          authorName: profile.value.displayName || p.authorName,
          authorAvatar: profile.value.avatar ? `/api/image?src=${encodeURIComponent(profile.value.avatar)}` : "",
          caption: p.caption,
          posterUrl: p.imageUrl ? `/api/image?src=${encodeURIComponent(p.imageUrl)}` : "",
          posterWidth: 0,
          posterHeight: 0,
          postedAt: p.postedAt || new Date().toISOString(),
          durationSeconds: 0,
          stats: { likes: p.likes, comments: p.comments, shares: 0, plays: 0 },
          source: "instagram",
          fetchedAt: new Date().toISOString()
        };
      }
    }
    return {
      ok: false,
      platform: "instagram",
      reason: "not-a-post",
      message:
        "Instagram no longer lists an account's posts on its public page. Paste one of its post links (a link containing /p/ or /reel/) instead."
    };
  }

  const read = await readInstagramPost(url);
  if (read.status !== "ok") {
    return {
      ok: false,
      platform: "instagram",
      reason: read.status === "blocked" ? "rate-limited" : "fetch-failed",
      message:
        read.status === "blocked"
          ? "Instagram is temporarily refusing requests. Wait a few minutes and try again."
          : "Instagram did not return this post. It may be private or deleted."
    };
  }

  const p = read.value;
  if (!p.imageUrl && !p.caption) {
    return { ok: false, platform: "instagram", reason: "fetch-failed", message: "This Instagram post had no readable poster or caption." };
  }

  return {
    ok: true,
    platform: "instagram",
    url: p.url,
    handle: p.handle,
    authorName: p.authorName,
    authorAvatar: "",
    caption: p.caption,
    posterUrl: p.imageUrl ? `/api/image?src=${encodeURIComponent(p.imageUrl)}` : "",
    posterWidth: 0,
    posterHeight: 0,
    postedAt: p.postedAt || new Date().toISOString(),
    durationSeconds: 0,
    stats: { likes: p.likes, comments: p.comments, shares: 0, plays: 0 },
    source: "instagram",
    fetchedAt: new Date().toISOString()
  };
}

/** Reads one Facebook post (or a page's newest post). Apify first when a token is saved. */
async function resolveFacebook(url: string): Promise<LinkPreview> {
  const isPost = /\/(posts|videos|reel|watch|photo)/i.test(url) || /[?&]story_fbid=/.test(url);

  let apifyNote = "";
  if (hasApifyKey()) {
    const viaApify = await apifyFacebook(url, isPost ? 1 : 6);
    if (viaApify.status === "ok") {
      const newest = newestWithPoster(viaApify.value);
      return fromApify(newest, "facebook", "facebook");
    }
    if (viaApify.status === "failed") apifyNote = viaApify.message;
  }

  const fallback = await resolveFacebookPublic(url);
  return apifyNote ? withProviderNote(fallback, apifyNote) : fallback;
}

/** Reads one Facebook video/post page. */
async function resolveFacebookPublic(url: string): Promise<LinkPreview> {
  const read = await readFacebookPost(url);
  if (read.status !== "ok") {
    return {
      ok: false,
      platform: "facebook",
      reason: read.status === "blocked" ? "rate-limited" : "fetch-failed",
      message:
        read.status === "blocked"
          ? "Facebook is temporarily refusing requests. Wait a few minutes and try again."
          : "Facebook did not return this post. It may be private or limited to friends."
    };
  }

  const p = read.value;
  if (!p.imageUrl && !p.caption) {
    return { ok: false, platform: "facebook", reason: "fetch-failed", message: "This Facebook post had no readable poster or caption." };
  }

  return {
    ok: true,
    platform: "facebook",
    url: p.url,
    handle: p.handle,
    authorName: p.authorName,
    authorAvatar: "",
    caption: p.caption,
    posterUrl: p.imageUrl ? `/api/image?src=${encodeURIComponent(p.imageUrl)}` : "",
    posterWidth: 0,
    posterHeight: 0,
    postedAt: p.postedAt || new Date().toISOString(),
    durationSeconds: 0,
    stats: { likes: p.likes, comments: p.comments, shares: 0, plays: 0 },
    source: "facebook",
    fetchedAt: new Date().toISOString()
  };
}

export async function resolveLink(rawUrl: string): Promise<LinkPreview> {
  const url = (rawUrl || "").trim();
  if (!url) {
    return { ok: false, platform: null, reason: "bad-url", message: "Paste a link first." };
  }

  let parsed: URL;
  try {
    parsed = new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`);
  } catch {
    return { ok: false, platform: null, reason: "bad-url", message: "That does not look like a link." };
  }

  const platform = detectPlatform(parsed.hostname + parsed.pathname);
  if (!platform) {
    return {
      ok: false,
      platform: null,
      reason: "unsupported-platform",
      message: "Only LinkedIn, Facebook, Instagram and TikTok links work here."
    };
  }

  if (platform === "tiktok") return resolveTikTok(parsed.toString());
  if (platform === "linkedin") return resolveLinkedIn(parsed.toString());
  if (platform === "instagram") return resolveInstagram(parsed.toString());
  if (platform === "facebook") return resolveFacebook(parsed.toString());

  return { ok: false, platform, reason: "needs-connection", message: CONNECTION_GUIDANCE[platform] };
}