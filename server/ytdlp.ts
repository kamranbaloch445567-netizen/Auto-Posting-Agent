/**
 * Free TikTok reader built on the local `yt-dlp` install in `.tools/ytdlp`.
 *
 * yt-dlp is open source and needs no key, no login and no paid provider, so
 * TikTok posters work even when no Apify token is saved. It runs as a short
 * Python subprocess and returns one JSON document.
 */

import { spawn } from "node:child_process";
import path from "node:path";

export type YtDlpPost = {
  url: string;
  caption: string;
  imageUrl: string;
  authorName: string;
  handle: string;
  authorAvatar: string;
  postedAt: string;
  durationSeconds: number;
  likes: number;
  comments: number;
  shares: number;
  plays: number;
};

export type YtDlpResult = { status: "ok"; value: YtDlpPost } | { status: "failed"; message: string };

const TOOL_DIR = path.resolve(process.cwd(), ".tools", "ytdlp");

/** The script yt-dlp runs. Kept inline so nothing is written to disk per request. */
const PY_SCRIPT = `
import sys, json
sys.path.insert(0, sys.argv[1])
import yt_dlp

url = sys.argv[2]
opts = {"quiet": True, "no_warnings": True, "skip_download": True, "noplaylist": True, "socket_timeout": 20}
try:
    with yt_dlp.YoutubeDL(opts) as y:
        info = y.extract_info(url, download=False)
except Exception as exc:
    print(json.dumps({"error": str(exc)[:300]}))
    sys.exit(0)

if not info:
    print(json.dumps({"error": "no data"}))
    sys.exit(0)

thumbs = info.get("thumbnails") or []
best = info.get("thumbnail") or ""
if not best:
    for key in ("originCover", "cover", "dynamicCover"):
        for item in thumbs:
            if item.get("id") == key and item.get("url"):
                best = item["url"]
                break
        if best:
            break
if not best and thumbs:
    best = thumbs[-1].get("url") or ""

print(json.dumps({
    "url": info.get("webpage_url") or url,
    "caption": info.get("title") or info.get("description") or "",
    "image": best,
    "uploader": info.get("uploader") or info.get("uploader_id") or "",
    "uploaderId": info.get("uploader_id") or info.get("uploader") or "",
    "likes": info.get("like_count") or 0,
    "comments": info.get("comment_count") or 0,
    "shares": info.get("repost_count") or 0,
    "plays": info.get("view_count") or 0,
    "timestamp": info.get("timestamp") or 0,
    "duration": info.get("duration") or 0,
}))
`;

function runPython(url: string, timeoutMs: number): Promise<string> {
  return new Promise(resolve => {
    let stdout = "";
    let settled = false;
    const done = (value: string) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };

    let child;
    try {
      child = spawn("python", ["-I", "-c", PY_SCRIPT, TOOL_DIR, url], {
        windowsHide: true,
        timeout: timeoutMs
      });
    } catch {
      return done("");
    }

    const timer = setTimeout(() => {
      try {
        child.kill();
      } catch {
        /* already gone */
      }
      done("");
    }, timeoutMs);

    child.stdout?.on("data", chunk => {
      stdout += chunk.toString();
    });
    child.on("error", () => {
      clearTimeout(timer);
      done("");
    });
    child.on("close", () => {
      clearTimeout(timer);
      done(stdout);
    });
  });
}

function toNumber(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

/** Reads one TikTok post (video/photo) into a post record. */
export async function readTikTokWithYtDlp(url: string): Promise<YtDlpResult> {
  const raw = await runPython(url, 45000);
  if (!raw.trim()) return { status: "failed", message: "The local TikTok reader did not respond." };

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(raw.trim().split("\n").pop() || "{}") as Record<string, unknown>;
  } catch {
    return { status: "failed", message: "The local TikTok reader returned unreadable data." };
  }

  if (typeof parsed.error === "string") return { status: "failed", message: parsed.error };

  const image = typeof parsed.image === "string" ? parsed.image : "";
  if (!image) return { status: "failed", message: "The local TikTok reader found no poster image." };

  const uploader = typeof parsed.uploaderId === "string" ? parsed.uploaderId : "";
  const stamp = toNumber(parsed.timestamp);

  return {
    status: "ok",
    value: {
      url: typeof parsed.url === "string" ? parsed.url : url,
      caption: typeof parsed.caption === "string" ? parsed.caption : "",
      imageUrl: image,
      authorName: typeof parsed.uploader === "string" ? parsed.uploader : uploader,
      handle: uploader ? `@${uploader}` : "",
      authorAvatar: "",
      postedAt: stamp ? new Date(stamp * 1000).toISOString() : "",
      durationSeconds: Math.round(toNumber(parsed.duration)),
      likes: toNumber(parsed.likes),
      comments: toNumber(parsed.comments),
      shares: toNumber(parsed.shares),
      plays: toNumber(parsed.plays)
    }
  };
}