/**
 * Server-side API key store.
 *
 * Keys are entered once in the main Settings page and are written to a small
 * JSON file inside `server/.data/`. The browser only ever receives a masked
 * hint (last 4 characters), never the key itself.
 */

import fs from "node:fs";
import path from "node:path";

export type ApiKeyName = "apify" | "ai" | "openai" | "buffer";

export const API_KEY_NAMES: ApiKeyName[] = ["apify", "ai", "openai", "buffer"];

const DATA_DIR = path.resolve(process.cwd(), "server", ".data");
const KEYS_FILE = path.join(DATA_DIR, "api-keys.json");

type StoredKeys = Partial<Record<ApiKeyName, string>>;

function readAll(): StoredKeys {
  try {
    const raw = fs.readFileSync(KEYS_FILE, "utf8");
    const parsed = JSON.parse(raw) as StoredKeys;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeAll(keys: StoredKeys) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(KEYS_FILE, JSON.stringify(keys, null, 2), "utf8");
}

export function maskKey(value: string): string {
  const v = String(value || "");
  if (!v) return "";
  if (v.length <= 4) return "••••";
  return `••••••••${v.slice(-4)}`;
}

export type KeyStatus = { set: boolean; hint: string };

export function getKeyStatuses(): Record<ApiKeyName, KeyStatus> {
  const all = readAll();
  const out = {} as Record<ApiKeyName, KeyStatus>;
  for (const name of API_KEY_NAMES) {
    const value = all[name] || "";
    out[name] = { set: value.length > 0, hint: maskKey(value) };
  }
  return out;
}

export function getKey(name: ApiKeyName): string {
  return readAll()[name] || "";
}

export function getPosterKey(): string {
  const keys = readAll();
  return keys.openai || keys.ai || "";
}

export function setKey(name: ApiKeyName, value: string): Record<ApiKeyName, KeyStatus> {
  const all = readAll();
  const trimmed = String(value || "").trim();
  if (trimmed) all[name] = trimmed;
  else delete all[name];
  writeAll(all);
  return getKeyStatuses();
}

export function isApiKeyName(name: string): name is ApiKeyName {
  return (API_KEY_NAMES as string[]).includes(name);
}

/**
 * Tests a saved key against its provider. Only providers with a simple public
 * "who am I" endpoint can be verified here; the rest are reported as saved.
 */
export async function testKey(name: ApiKeyName): Promise<{ ok: boolean; message: string }> {
  const value = getKey(name);
  if (!value) return { ok: false, message: "No key saved yet." };

  if (name === "apify") {
    try {
      const res = await fetch(`https://api.apify.com/v2/users/me?token=${encodeURIComponent(value)}`, {
        signal: AbortSignal.timeout(12000)
      });
      if (res.ok) {
        const data = (await res.json()) as { data?: { username?: string } };
        const user = data?.data?.username;
        return { ok: true, message: user ? `Connected as ${user}` : "Apify token is valid." };
      }
      return { ok: false, message: `Apify rejected this token (status ${res.status}).` };
    } catch {
      return { ok: false, message: "Could not reach Apify to test the token." };
    }
  }

  if (name === "ai" || name === "openai") {
    try {
      const res = await fetch("https://api.openai.com/v1/models", {
        headers: { authorization: `Bearer ${value}` },
        signal: AbortSignal.timeout(12000)
      });
      if (res.ok) return { ok: true, message: "OpenAI connection verified." };
      if (res.status === 401) return { ok: false, message: "The AI provider rejected this key (401)." };
      return { ok: false, message: `Could not verify this key with OpenAI (${res.status}).` };
    } catch {
      return { ok: false, message: "Could not reach OpenAI to verify the key." };
    }
  }

  return { ok: true, message: "Key saved." };
}
