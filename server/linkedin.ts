/**
 * LinkedIn resolver.
 *
 * LinkedIn renders a public, logged-out version of every profile, company page
 * and post. Those pages are readable without cookies or an API key, which is
 * enough to read:
 *
 *  - a single post  → `/posts/...` page carries og:title, og:description and
 *                     og:image, so the caption and the poster image come back
 *                     in one request.
 *  - a profile      → `/in/<handle>/` lists the person's recent posts, each with
 *                     its own `/posts/...` URL, so the newest post can be read
 *                     the same way. This is what makes "pick up new posts from
 *                     this account" possible without logging in.
 *  - a company      → `/company/<slug>/posts/` behaves the same way.
 *
 * The pages are HTML, so this module parses them with small, tolerant readers
 * rather than a full DOM.
 */

const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const PAGE_HEADERS: Record<string, string> = {
  "user-agent": BROWSER_UA,
  accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "accept-language": "en-US,en;q=0.9"
};

export type LinkedInPost = {
  url: string;
  caption: string;
  title: string;
  imageUrl: string;
  authorName: string;
  handle: string;
  postedAt: string;
  likes: number;
  comments: number;
};

export type LinkedInFeed = {
  handle: string;
  displayName: string;
  avatar: string;
  posts: LinkedInPost[];
};

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  "#39": "'",
  "#x27": "'",
  "#x2F": "/",
  "#47": "/"
};

export function decodeEntities(text: string): string {
  return String(text || "")
    .replace(/&([a-zA-Z]+|#\d+|#x[0-9a-fA-F]+);/g, (_all, name: string) => ENTITIES[name] ?? `&${name};`)
    .replace(/&#(\d+);/g, (_all, dec: string) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_all, hex: string) => String.fromCharCode(parseInt(hex, 16)));
}

function stripTags(html: string): string {
  return decodeEntities(String(html || "").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, " "))
    .replace(/[ \t ]+/g, " ")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

/** Reads a `<meta property="og:x" content="...">`, in either attribute order. */
function metaContent(html: string, property: string): string {
  const escaped = property.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const forward = new RegExp(`<meta[^>]+property=["']${escaped}["'][^>]*content=["']([^"']*)["']`, "i");
  const reverse = new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*property=["']${escaped}["']`, "i");
  const hit = html.match(forward) || html.match(reverse);
  return hit ? decodeEntities(hit[1]) : "";
}

/**
 * LinkedIn answers 999 when it decides a visitor is automated. It is not a normal
 * HTTP error, so it is surfaced separately: the app can then wait and retry
 * instead of reporting a missing profile.
 */
export const RATE_LIMITED = 999;

/** Pages are cached for a few minutes so repeated opens do not trigger the block. */
const CACHE_TTL_MS = 5 * 60 * 1000;
const pageCache = new Map<string, { at: number; status: number; html: string }>();

async function fetchPage(url: string): Promise<{ ok: boolean; status: number; html: string }> {
  const cached = pageCache.get(url);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return { ok: cached.status >= 200 && cached.status < 300, status: cached.status, html: cached.html };
  }
  try {
    const res = await fetch(url, { headers: PAGE_HEADERS, redirect: "follow", signal: AbortSignal.timeout(20000) });
    const html = await res.text();
    const result = { ok: res.ok, status: res.status, html };
    // Only remember a good page; a block must not be cached as "this profile is empty".
    if (res.ok && html.length > 5000) pageCache.set(url, { at: Date.now(), ...result });
    return result;
  } catch {
    return { ok: false, status: 0, html: "" };
  }
}

/** Turns `https://www.linkedin.com/in/Some-Handle` into a clean handle. */
export function readLinkedInHandle(rawUrl: string): { handle: string; kind: "person" | "company" | "post" } {
  const path = (() => {
    try {
      return new URL(rawUrl).pathname;
    } catch {
      return "";
    }
  })();
  if (/\/posts\/|\/pulse\/|\/feed\/update\//.test(path)) return { handle: "", kind: "post" };
  const company = path.match(/\/company\/([^/?#]+)/i);
  if (company) return { handle: company[1], kind: "company" };
  const person = path.match(/\/in\/([^/?#]+)/i);
  if (person) return { handle: person[1], kind: "person" };
  return { handle: "", kind: "person" };
}

/**
 * LinkedIn puts the author and the reaction count in `og:title` in different
 * orders on different post types, so read the author from a verified position
 * instead: the segment that is not the headline and not a comment count.
 */
function splitPostTitle(raw: string): { title: string; authorName: string } {
  const parts = raw
    .split("|")
    .map(x => x.trim())
    .filter(Boolean)
    .filter(x => !/^[\d,]+\s+(comments?|reactions?)$/i.test(x));
  return { title: parts[0] || "", authorName: parts[1] || "" };
}

/**
 * LinkedIn's og:image is sometimes a placeholder icon served from static.licdn,
 * which is not a poster. Prefer real media from media/dms.licdn and never treat
 * the `/aero-v1/sc/h/` icon set as a poster.
 */
function pickPosterImage(raw: string): string {
  const url = String(raw || "");
  if (!url) return "";
  if (!/licdn\.(com|cn)/i.test(url)) return "";
  if (/\/aero-v1\/sc\/h\//i.test(url)) return "";
  return url;
}

export type LinkedInRead<T> =
  | { status: "ok"; value: T }
  | { status: "blocked" }
  | { status: "missing" };

/** Reads one `/posts/...` page into a post record. */
export async function readLinkedInPost(url: string): Promise<LinkedInRead<LinkedInPost>> {
  const page = await fetchPage(url);
  if (page.status === RATE_LIMITED) return { status: "blocked" };
  if (!page.ok || !page.html) return { status: "missing" };

  const rawTitle = metaContent(page.html, "og:title");
  const description = metaContent(page.html, "og:description");
  const imageUrl = pickPosterImage(metaContent(page.html, "og:image"));

  if (!description && !rawTitle) return { status: "missing" };

  const { title, authorName } = splitPostTitle(rawTitle);
  const handleMatch = url.match(/\/posts\/([^_/?#]+)_/i);

  // LinkedIn puts the reaction count in the og:description as "… | 82 comments".
  const likes = Number((page.html.match(/([\d,]+)\s+reactions?/i) || [])[1]?.replace(/,/g, "") || 0);
  const comments = Number(
    (description.match(/([\d,]+)\s+comments?/i) || [])[1]?.replace(/,/g, "") ||
      (rawTitle.match(/([\d,]+)\s+comments?/i) || [])[1]?.replace(/,/g, "") ||
      0
  );

  // The caption is the part of og:description before the trailing "| N comments".
  const caption = description
    .replace(/\s*\|\s*[\d,]+\s+comments?.*$/i, "")
    .replace(/\s*\|.*$/, "")
    .trim();

  // A published date is not in the og tags; the JSON-LD block on post pages has it.
  const ld = page.html.match(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/i);
  let postedAt = "";
  if (ld) {
    const dateHit = ld[1].match(/"datePublished"\s*:\s*"([^"]+)"/);
    if (dateHit) postedAt = dateHit[1];
  }

  return {
    status: "ok" as const,
    value: {
      url,
      caption,
      title,
      imageUrl,
      authorName: authorName || "LinkedIn member",
      handle: handleMatch ? handleMatch[1] : "",
      postedAt,
      likes,
      comments
    }
  };
}

/** Pulls a post card's full text and its poster image out of the profile HTML. */
function readPostCards(html: string): Map<string, { caption: string; imageUrl: string }> {
  const cards = new Map<string, { caption: string; imageUrl: string }>();
  const section = html.slice(html.indexOf('data-section="posts"'));
  if (!section) return cards;

  for (const part of section.split("base-card__full-link").slice(1)) {
    const href = (part.match(/href="(https:\/\/www\.linkedin\.com\/posts\/[^"]+)"/) || [])[1];
    if (!href) continue;
    const cleanUrl = href.replace(/&amp;/g, "&").split("?")[0];

    const textBlock = (part.match(/see-more-text[^>]*>([\s\S]*?)<\/div>/) || [])[1] || "";
    const caption = stripTags(textBlock);

    // The poster lives in an <img> whose src or data-delayed-url points at licdn media.
    // Ignore profile pictures, company logos and the static icon set.
    const imageCandidates = [...part.matchAll(/https:\/\/[a-z0-9.-]*licdn\.(?:com|cn)[^"'\\\s)]+/gi)]
      .map(m => decodeEntities(m[0]))
      .filter(u => /\/dms\/image\/|\/media\//i.test(u))
      .filter(u => !/profile-displayphoto|company-logo|profile-framedphoto|\/aero-v1\//i.test(u));
    const imageUrl = pickPosterImage(imageCandidates[0] || "");

    if (!cards.has(cleanUrl)) cards.set(cleanUrl, { caption, imageUrl });
  }
  return cards;
}

/** Reads a public profile/company page into its display info and recent posts. */
export async function readLinkedInFeed(url: string): Promise<LinkedInRead<LinkedInFeed>> {
  const page = await fetchPage(url);
  if (page.status === RATE_LIMITED) return { status: "blocked" };
  if (!page.ok || !page.html) return { status: "missing" };

  const ogTitle = metaContent(page.html, "og:title");
  const ogImage = pickPosterImage(metaContent(page.html, "og:image"));
  const displayName = ogTitle.split("|")[0]?.split(" - ")[0]?.trim() || "";
  const { handle } = readLinkedInHandle(url);
  const cards = readPostCards(page.html);

  // Post links live in the "Activity" section; keep the first unique few in page order.
  const seen = new Set<string>();
  const postUrls: string[] = [];
  for (const m of page.html.matchAll(/https:\/\/www\.linkedin\.com\/posts\/[A-Za-z0-9_\-%]+/g)) {
    const clean = m[0].replace(/&amp;.*$/, "");
    if (seen.has(clean)) continue;
    seen.add(clean);
    postUrls.push(clean);
    if (postUrls.length >= 6) break;
  }
  for (const cardUrl of cards.keys()) if (!seen.has(cardUrl) && postUrls.length < 8) postUrls.push(cardUrl);

  const posts: LinkedInPost[] = [];
  for (const postUrl of postUrls) {
    const card = cards.get(postUrl);
    const read = await readLinkedInPost(postUrl);
    if (read.status === "ok") {
      const post = read.value;
      // The profile card carries the complete text; the post page may cut it short.
      if (card?.caption && card.caption.length > post.caption.length) post.caption = card.caption;
      if (!post.imageUrl && card?.imageUrl) post.imageUrl = card.imageUrl;
      if (!post.authorName || post.authorName === "LinkedIn member") post.authorName = displayName || post.authorName;
      posts.push(post);
    } else if (card) {
      posts.push({
        url: postUrl,
        caption: card.caption,
        title: "",
        imageUrl: card.imageUrl,
        authorName: displayName || "LinkedIn member",
        handle,
        postedAt: "",
        likes: 0,
        comments: 0
      });
    }
  }

  return {
    status: "ok",
    value: { handle, displayName: displayName || handle || "LinkedIn profile", avatar: ogImage, posts }
  };
}

export function isLinkedInImageHost(rawUrl: string): boolean {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    return host === "media.licdn.com" || host.endsWith(".licdn.com") || host.endsWith(".licdn.cn");
  } catch {
    return false;
  }
}