/**
 * Browser-backed page reader.
 *
 * Instagram and Facebook refuse plain `fetch` calls (429 / empty responses), but
 * they still render a public, logged-out page for a real browser session.
 * Crawlee gives us that session — rotating headers, cookie jar, request queue —
 * without needing an API key or a paid service.
 *
 * Crawlee normally writes its queue and datasets to `./storage`. This module
 * disables that so the app folder stays clean: everything happens in memory.
 */

const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export type CrawledPage = {
  ok: boolean;
  status: number;
  html: string;
  finalUrl: string;
};

const CACHE_TTL_MS = 3 * 60 * 1000;
const pageCache = new Map<string, { at: number; page: CrawledPage }>();

/**
 * Reads one page through a real browser-like Crawlee session.
 * Results are cached briefly so opening the same link twice is instant and
 * does not count as extra traffic to the platform.
 */
export async function crawlPage(url: string): Promise<CrawledPage> {
  const cached = pageCache.get(url);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.page;

  let page: CrawledPage = { ok: false, status: 0, html: "", finalUrl: url };

  try {
    const { CheerioCrawler, Configuration, LogLevel } = await import("crawlee");
    // Crawlee ships with a Rust-based HTTP client that fails DNS on some Windows
    // setups; Node's own fetch has no such problem, so it is used explicitly.
    const { FetchHttpClient } = await import("@crawlee/http-client");

    await new CheerioCrawler({
      maxRequestRetries: 0,
      requestHandlerTimeoutSecs: 40,
      navigationTimeoutSecs: 40,
      httpClient: new FetchHttpClient(),
      configuration: new Configuration({ persistStorage: false, logLevel: LogLevel.OFF }),
      async requestHandler({ request, body, response }) {
        const html = body.toString();
        const status = Number((response as { status?: number; statusCode?: number })?.status ?? (response as { statusCode?: number })?.statusCode ?? 0);
        page = {
          ok: status >= 200 && status < 300 && html.length > 0,
          status,
          html,
          finalUrl: request.loadedUrl || request.url
        };
      }
    }).run([
      {
        url,
        headers: {
          "user-agent": BROWSER_UA,
          "accept-language": "en-US,en;q=0.9",
          accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8"
        }
      }
    ]);
  } catch {
    // A failed crawl is reported as an empty page; callers decide the message.
  }

  if (page.ok) pageCache.set(url, { at: Date.now(), page });
  return page;
}

export function clearCrawlCache() {
  pageCache.clear();
}