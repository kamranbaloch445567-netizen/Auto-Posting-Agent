/**
 * Picked-post store.
 *
 * The app's job is to watch public accounts and lift their new posters. This
 * module keeps a small JSON record of every post the server has actually
 * picked, so the category dashboard, live status and daily report can show
 * real numbers instead of placeholders.
 *
 * The browser owns the link list (it lives in localStorage), so it registers
 * its links here. A background pass then reads each link and appends anything
 * new. Nothing is invented: a post only exists once it was fetched.
 */

import { enqueue } from "./cricket";
import fs from "node:fs";
import path from "node:path";
import { resolveFeed, resolveLink, type LinkPreview } from "./linkPreview";

const DATA_DIR = path.resolve(process.cwd(), "server", ".data");
const STORE_FILE = path.join(DATA_DIR, "picked-posts.json");

/** How many posts to read per account on one pass. Every extra post costs credit. */
const POSTS_PER_LINK = 3;
/** Automatic re-check cadence. Apify actors are billed per result, so this is deliberately slow. */
const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;

export type WatchedLink = {
  id: string;
  url: string;
  platform: string;
  categoryId: string | null;
  handle: string;
};

export type PickedPost = {
  id: string;
  linkId: string;
  categoryId: string | null;
  platform: string;
  handle: string;
  authorName: string;
  caption: string;
  posterUrl: string;
  postUrl: string;
  postedAt: string;
  pickedAt: string;
  stats: { likes: number; comments: number; shares: number; plays: number };
  source: string;
};

export type CollectStatus = {
  failures?:{linkId:string;platform:string;at:string}[];
  checkedAt?: Record<string,string>;
  activeId?: string; checkedIds?:string[];
  running: boolean;
  lastCheckedAt: string;
  nextCheckAt: string;
  done: number;
  total: number;
  errors: { linkId: string; message: string }[];
};

type Store = { version: 1; posts: PickedPost[] };

function readStore(): Store {
  try {
    const raw = fs.readFileSync(STORE_FILE, "utf8");
    const parsed = JSON.parse(raw) as Store;
    if (parsed && Array.isArray(parsed.posts)) return { version: 1, posts: parsed.posts };
  } catch {
    /* first run, or the file was removed */
  }
  return { version: 1, posts: [] };
}

function writeStore(store: Store) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  // Keep the newest 2000 posts so the file cannot grow without bound.
  const posts = store.posts.slice(0, 2000);
  fs.writeFileSync(STORE_FILE, JSON.stringify({ version: 1, posts }, null, 1), "utf8");
}

function shortHash(text: string): string {
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) | 0;
  return Math.abs(hash).toString(36);
}

/** A stable id per (link, post) pair, so the same post is never stored twice. */
export function pickedId(linkId: string, postUrl: string): string {
  return `${linkId}#${shortHash(postUrl || "")}`;
}

function toPicked(link: WatchedLink, post: LinkPreview): PickedPost | null {
  if (!post.ok || (!post.caption?.trim() && !post.posterUrl)) return null;
  const postUrl = post.url || link.url;
  return {
    id: pickedId(link.id, postUrl),
    linkId: link.id,
    categoryId: link.categoryId,
    platform: post.platform,
    handle: post.handle || link.handle,
    authorName: post.authorName,
    caption: post.caption,
    posterUrl: post.posterUrl,
    postUrl,
    postedAt: post.postedAt,
    pickedAt: new Date().toISOString(),
    stats: post.stats,
    source: post.source
  };
}

const FAILURE_FILE = path.join(DATA_DIR, "channel-failures.json");
function loadFailures(): NonNullable<CollectStatus["failures"]> {
  try {
    const history = JSON.parse(fs.readFileSync(FAILURE_FILE,"utf8"));
    return Array.isArray(history) ? history : [];
  } catch { return []; }
}
const status: CollectStatus = {
  failures: loadFailures(),
  running: false,
  lastCheckedAt: "",
  nextCheckAt: "",
  done: 0,
  total: 0,
  errors: []
};

let watched: WatchedLink[] = [];
let timer: ReturnType<typeof setInterval> | null = null;

export function getStatus(): CollectStatus {
  return { ...status, errors: [...status.errors] };
}

export function listPicked(): PickedPost[] {
  return readStore().posts;
}

/** Reads every registered link once and appends any post it has not seen before. */
async function collectOnce(cricketOnly = false) {
  if (status.running) return;
  const snapshot = [...watched];
  const links = cricketOnly ? snapshot.filter(link=>link.categoryId==="cricket") : snapshot;
  if (!links.length) {
    status.lastCheckedAt = new Date().toISOString();
    return;
  }

  status.running = true;
  status.done = 0;
  status.total = links.length;
  const ids = new Set(links.map(link=>link.id));
  status.errors = cricketOnly ? status.errors.filter(e=>!ids.has(e.linkId)) : [];
  status.checkedIds=cricketOnly ? (status.checkedIds||[]).filter(id=>!ids.has(id)) : [];
  status.checkedAt ??= {};

  const store = readStore();
  const known = new Set(store.posts.map(p => p.id));
  const added: PickedPost[] = [];

  for (const link of links) {
    status.activeId=link.id;
    try {
      const feed = await resolveFeed(link.url);
      if (feed.ok && feed.posts.length) {
        for (const post of feed.posts.slice(0, POSTS_PER_LINK)) {
          const record = toPicked(link, post);
          if (record && !known.has(record.id)) {
            known.add(record.id);
            added.push(record);
          }
        }
      } else {
        // No feed for this platform yet: fall back to its newest single post.
        const single = await resolveLink(link.url);
        const record = toPicked(link, single);
        if (record && !known.has(record.id)) {
          known.add(record.id);
          added.push(record);
        } else if (!record && !single.ok) {
          status.errors.push({ linkId: link.id, message: single.message });
        }
      }
    } catch (error) {
      status.errors.push({ linkId: link.id, message: error instanceof Error ? error.message : "Could not read this link." });
    }
    if(added.length){
      const batch=added.splice(0);
      store.posts=[...batch,...store.posts];
      writeStore(store);
      enqueue(batch);
    }
    status.checkedAt[link.id]=new Date().toISOString();
    if (status.errors.some(e => e.linkId === link.id)) {
      status.failures = [...(status.failures || []).slice(-1999),
        {linkId:link.id, platform:link.platform, at:status.checkedAt[link.id]}];
      try {
        fs.mkdirSync(DATA_DIR,{recursive:true});
        fs.writeFileSync(FAILURE_FILE,JSON.stringify(status.failures),"utf8");
      } catch { console.warn("Could not persist channel check history."); }
    }
    status.checkedIds.push(link.id);
    status.done += 1;
  }
  status.activeId=undefined;

  status.running = false;
  status.lastCheckedAt = new Date().toISOString();
  status.nextCheckAt = new Date(Date.now() + CHECK_INTERVAL_MS).toISOString();
  if(watched.some(w=>!snapshot.some(l=>l.id===w.id)))void collectOnce();
}

function startTimer() {
  if (timer) return;
  timer = setInterval(() => {
    void collectOnce();
  }, CHECK_INTERVAL_MS);
}

/**
 * Replaces the watched link list. The browser sends it whenever its saved links
 * change, so newly pasted accounts are read straight away.
 */
export function registerLinks(links: WatchedLink[]): CollectStatus {
  const clean = links.filter(l => l && typeof l.url === "string" && l.url.trim()).map(l => ({
    id: String(l.id || ""),
    url: String(l.url),
    platform: String(l.platform || ""),
    categoryId: l.categoryId == null ? null : String(l.categoryId),
    handle: String(l.handle || "")
  }));

  const signature = (list: WatchedLink[]) => list.map(l => `${l.id}:${l.url}:${l.categoryId}`).sort().join("|");
  const changed = signature(clean) !== signature(watched);
  watched = clean;
  startTimer();

  if (changed && !status.running) void collectOnce();
  return getStatus();
}

/** Manual "check now" from the UI. */
export function collectNow(cricketOnly = false): CollectStatus {
  if (!status.running) void collectOnce(cricketOnly);
  return getStatus();
}

export function removeLinkPosts(linkId: string): PickedPost[] {
  const store = readStore();
  store.posts = store.posts.filter(p => p.linkId !== linkId);
  writeStore(store);
  return store.posts;
}
