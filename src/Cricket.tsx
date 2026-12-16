import { useEffect, useRef, useState } from "react";
import type { Job } from "../server/cricket";
import type {
  PickedPost,
  LinkedAccount,
  CollectStatus,
  EditRule,
  PosterDraft,
  Category,
} from "./App";
import "./cricket.css";
import { draftTime } from "./mainActivity";

type Data = { rules?: EditRule[]; jobs: Job[]; rule: EditRule | null; hasKey: boolean };
type Decision = "Approved" | "Rejected";
type TopicRecord = Record<string, Decision | { state: Decision; at: string }>;
function readDecisions(): TopicRecord {
  return JSON.parse(localStorage.getItem("apa-topic-reviews") || "{}") || {};
}
export function useReviews(active: boolean) {
  const [data, set] = useState<Data>({ jobs: [], rule: null, hasKey: false });
  const [ready, loaded] = useState(false);
  const [error, fail] = useState("");
  const [offline, disconnect] = useState(false);
  const [busy, pending] = useState(false);
  const [records, save] = useState<TopicRecord>(() => {
    try {
      return readDecisions();
    } catch {
      return {};
    }
  });
  const topics: Record<string, Decision> = {},
    decisionTimes: Record<string, string> = {};
  for (const [id, record] of Object.entries(records)) {
    topics[id] = typeof record === "string" ? record : record.state;
    if (typeof record !== "string") decisionTimes[id] = record.at;
  }
  useEffect(() => {
    function sync(e: StorageEvent) {
      if (e.key === "apa-topic-reviews") save(readDecisions());
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  useEffect(() => {
    let alive = true;
    let timer: number;
    async function read() {
      try {
        const d = await (await fetch("/api/cricket")).json();
        if (!d.ok) throw Error();
        if (alive) {
          set(d);
          loaded(true);
          disconnect(false);
        }
      } catch {
        if (alive) disconnect(true);
      }
      if (alive && active) timer = window.setTimeout(read, 3000);
    }
    if (!busy) void read();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [active, busy]);
  async function act(payload: object) {
    pending(true);
    fail("");
    try {
      const d = await (
        await fetch("/api/cricket", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })
      ).json();
      if (!d.ok) throw Error(d.message || "Could not save changes.");
      set(d);
      loaded(true);
      return true;
    } catch (e) {
      fail(e instanceof Error ? e.message : "Could not save changes.");
      return false;
    } finally {
      pending(false);
    }
  }
  function review(ids: string[], value: Decision) {
    try {
      const next = readDecisions();
      const at = new Date().toISOString();
      for (const id of ids) if (!next[id]) next[id] = { state: value, at };
      localStorage.setItem("apa-topic-reviews", JSON.stringify(next));
      save(next);
      fail("");
      return true;
    } catch {
      fail("Topic decisions could not be saved in this browser. Check storage and retry.");
      return false;
    }
  }
  async function approveAll(channels: Job[], ids: string[]) {
    for (let i = 0; i < channels.length; i += 100) {
      const items = channels.slice(i, i + 100).map((j) => ({ id: j.id, version: j.createdAt }));
      if (!(await act({ action: "approveAll", items }))) return false;
    }
    return !ids.length || review(ids, "Approved");
  }
  return {
    ...data,
    act,
    ready,
    busy,
    error: offline ? "Review service unavailable. Data may be out of date." : error,
    topics,
    decisionTimes,
    approveAll,
    offline,
    review,
  };
}
type Reviews = ReturnType<typeof useReviews>;
const dateFormat = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Karachi" });
const day = (iso?: string) => (iso ? dateFormat.format(new Date(iso)) : "");
const when = (s: string) =>
  new Date(s).toLocaleString("en-GB", {
    timeZone: "Asia/Karachi",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
const image = (j: Job) =>
  "/api/cricket?id=" + encodeURIComponent(j.id) + "&v=" + encodeURIComponent(j.createdAt || "");
const name = (p: string) =>
  ({ facebook: "Facebook", linkedin: "LinkedIn", instagram: "Instagram", tiktok: "TikTok" })[p] ||
  p;
const state = (p: PickedPost, j?: Job) => j?.state || (p.posterUrl ? "Picked" : "No image");
function Photo({ url, alt, fallback }: { url: string; alt: string; fallback?: string }) {
  const [bad, set] = useState("");
  if (fallback && bad === url) return <Photo url={fallback} alt={alt} />;
  return !url || bad === url ? (
    <small>Image unavailable</small>
  ) : (
    <img src={url} alt={alt} loading="lazy" onError={() => set(url)} />
  );
}
function Source({ post: p, job: j }: { post: PickedPost; job: Job }) {
  return (
    <div className="ck-source">
      <div className="review-image-head">
        <h3>Original post</h3>
        {/^https:\/\//.test(p.postUrl) && (
          <a href={p.postUrl} target="_blank" rel="noreferrer">Open source ↗</a>
        )}
      </div>
      <div className="review-image">
        <Photo
          url={p.posterUrl ? "/api/cricket?original&id=" + encodeURIComponent(p.id) : ""}
          fallback={p.posterUrl}
          alt={"Original from " + p.handle}
        />
      </div>
      <small>
        Picked {when(p.pickedAt)} PKT
        {j.width && j.height ? ` · ${j.width} × ${j.height} px` : ""}
      </small>
      <strong>Post description</strong>
      <p>{p.caption || "No description was provided with this post."}</p>
    </div>
  );
}
function Result({ job: j, reviews: r }: { job?: Job; reviews: Reviews }) {
  if (!j) return <p>Save a rule to edit the picked image.</p>;
  return (
    <div className="ck-source">
      <div className="review-image-head">
        <h3>Edited poster</h3>
        {j.createdAt && (
          <a href={image(j)} download={j.rule.categoryId + ".jpg"}>Download JPG</a>
        )}
      </div>
      {j.createdAt && (
        <>
          <div className="review-image"><Photo url={image(j)} alt="Edited poster" /></div>
          <small>Edited {when(j.createdAt)} PKT</small>
        </>
      )}
      <strong>Editing rule</strong>
      <p>
        {j.rule.ratio} · {j.rule.keepColours ? "Original colours" : j.rule.palette} ·{" "}
        {j.rule.keepLayout ? "Original layout" : j.rule.tone} ·{" "}
        {j.rule.keepText ? "Keep text" : "Rewrite text"}
      </p>
      {j.rule.instruction && <p>{j.rule.instruction}</p>}
      {j.error && (
        <>
          <p role="alert">{j.error}</p>
          <button disabled={r.busy} onClick={() => r.act({ action: "retry", id: j.id })}>
            Retry edit
          </button>
        </>
      )}
    </div>
  );
}
function DashboardList({
  title,
  count,
  children,
  expanded,
  scrollable = false,
}: {
  title: string;
  count: number;
  children: React.ReactNode;
  expanded: boolean;
  scrollable?: boolean;
}) {
  if (expanded)
    return (
      <section className="card">
        <h2>
          {title} · {count}
        </h2>
        {scrollable && count > 0 ? (
          <div className="ck-daily-picks" role="region" aria-label={title} tabIndex={0}>
            {children}
          </div>
        ) : children}
      </section>
    );
  return (
    <details className="card mw-fold ck-dropdown">
      <summary>
        {title}
        <span>{count}</span>
      </summary>
      <div className="ck-dropdown-body">{children}</div>
    </details>
  );
}
type Props = {
  page: string;
  posts: PickedPost[];
  links: LinkedAccount[];
  status: CollectStatus;
  reviews: Reviews;
  select: (id: string) => void;
  selected: string;
  open: () => void;
};
export default function Cricket({
  page,
  posts,
  links,
  status,
  reviews: r,
  select,
  selected,
  open,
}: Props) {
  const [date, pick] = useState(day(new Date().toISOString()));
  const [platform, filter] = useState("");
  const report = page === "daily",
    live = page === "live",
    analysis = page === "analysis";
  const all = [...posts].sort((a, b) => b.pickedAt.localeCompare(a.pickedAt));
  const jobs = new Map(r.jobs.map((j) => [j.id, j]));
  const list = all.filter(
    (p) => (!report || day(p.pickedAt) === date) && (!platform || platform === p.platform),
  );
  const current = list.find((p) => p.id === selected) || list[0];
  const work = list.flatMap((p) => jobs.get(p.id) || []);
  const today = day(new Date().toISOString());
  const metrics = [
    ["Posts picked up", list.length],
    ["Analyzed", work.filter((j) => j.analyzedAt).length],
    ["Posters created", work.filter((j) => j.createdAt).length],
    ["Waiting approval", work.filter((j) => j.state === "Waiting approval").length],
    ["Approved", work.filter((j) => j.state === "Approved").length],
    ["Rejected", work.filter((j) => j.state === "Rejected").length],
    ["Failed edits", work.filter((j) => j.failedAt).length],
  ];
  const title = report
    ? "Cricket Daily Report"
    : analysis
      ? "Post analysis"
      : live
        ? "Live Status"
        : "Dashboard";
  const active = links.find((l) => l.id === status.activeId);
  return (
    <div className="ck">
      <div className="ck-head">
        <div>
          <span className="eyebrow">Cricket · Channel category</span>
          <h1>{title}</h1>
          <p>
            {report
              ? "Current results for posts picked on the selected day · Asia/Karachi"
              : live
                ? active
                  ? "Checking " + active.handle
                  : "Showing the latest collection and editing activity"
                : analysis
                  ? "Select a pick to compare its source and edited poster."
                  : all.filter((p) => day(p.pickedAt) === today).length +
                    " picked today · " +
                    links.length +
                    " linked accounts"}
          </p>
        </div>
        <div className="ck-actions">
          {report && (
            <>
              <input
                aria-label="Report date"
                type="date"
                value={date}
                max={today}
                onChange={(e) => e.target.value && pick(e.target.value)}
              />
              <button onClick={() => pick(today)}>Today</button>
              <button onClick={() => pick(day(new Date(Date.now() - 86400000).toISOString()))}>
                Yesterday
              </button>
            </>
          )}
          <select aria-label="Platform" value={platform} onChange={(e) => filter(e.target.value)}>
            <option value="">All platforms</option>
            {[...new Set(all.map((p) => p.platform))].map((v) => (
              <option key={v} value={v}>
                {name(v)}
              </option>
            ))}
          </select>
          {report && <button onClick={() => window.print()}>Print / PDF</button>}
        </div>
      </div>
      {r.error && <p role="alert">{r.error}</p>}
      {!analysis && (
        <div className="ck-metrics">
          {metrics.map(([label, n]) => (
            <section className="card" key={label}>
              <small>{label}</small>
              <strong>{n}</strong>
            </section>
          ))}
        </div>
      )}
      {!analysis && !report && (
        <DashboardList
          expanded={page !== "channel-overview"}
          title={live ? "Collection activity" : "Linked accounts"}
          count={links.length}
        >
          {links.map((l) => {
            const err = status.errors.find((e) => e.linkId === l.id);
            return (
              <div className="ck-link" key={l.id}>
                <a href={l.url} target="_blank" rel="noreferrer">
                  {name(l.platform)} · {l.handle} ↗
                </a>
                <span>{all.filter((p) => p.linkId === l.id).length} picked</span>
                <small>
                  {err?.message ||
                    (l.id === active?.id
                      ? "Checking now"
                      : status.checkedIds?.includes(l.id)
                        ? "Checked"
                        : status.running
                          ? "Queued"
                          : "Idle")}
                </small>
              </div>
            );
          })}
          {!links.length && <p>No linked accounts in this browser.</p>}
          {live && status.nextCheckAt && (
            <small>Next collection · {when(status.nextCheckAt)} PKT</small>
          )}
        </DashboardList>
      )}
      {report && (
        <section className="card">
          <h2>By platform</h2>
          {[...new Set(list.map((p) => p.platform))].map((v) => {
            const group = list.filter((p) => p.platform === v);
            return (
              <div className="ck-link" key={v}>
                <b>{name(v)}</b>
                <span>{group.length} picked</span>
                <span>{group.filter((p) => jobs.get(p.id)?.createdAt).length} created</span>
                <span>
                  {group.filter((p) => jobs.get(p.id)?.state === "Approved").length} approved
                </span>
              </div>
            );
          })}
        </section>
      )}
      <DashboardList
        key={report ? JSON.stringify([date, platform]) : page}
        scrollable={report}
        expanded={page !== "channel-overview"}
        title={live ? "Poster pipeline" : report ? "Daily picks" : "Latest picks"}
        count={list.length}
      >
        {!list.length && <p>No Cricket posts picked for this selection.</p>}
        {list.map((p) => {
          const j = jobs.get(p.id);
          return (
            <button className="ck-row" key={p.id} onClick={() => select(p.id)}>
              <Photo
                url={p.posterUrl ? "/api/cricket?original&id=" + encodeURIComponent(p.id) : ""}
                fallback={p.posterUrl}
                alt={p.handle}
              />
              <div>
                <b>
                  {name(p.platform)} · {p.handle}
                </b>
                <strong>Post description</strong>
                <p>{p.caption || "No description was provided with this post."}</p>
                <small>Picked {when(p.pickedAt)} PKT</small>
                {live && (
                  <small>
                    {[
                      "Picked",
                      j?.analyzedAt && "Analyzed",
                      j?.createdAt && "Created",
                      j?.decidedAt && "Reviewed",
                    ]
                      .filter(Boolean)
                      .join(" → ")}
                  </small>
                )}
                {j?.error && <small role="alert">{j.error}</small>}
              </div>
              <span>{state(p, j)} →</span>
            </button>
          );
        })}
      </DashboardList>
    </div>
  );
}

function ReviewStatus({ status }: { status: string }) {
  return <span className="review-status" data-state={status}>{status}</span>;
}

export function MainReviews({
  channelCategories,
  reviews: r,
  posts,
  drafts,
  categories,
  art,
}: {
  reviews: Reviews;
  posts: PickedPost[];
  channelCategories: { id: string; name: string }[];
  drafts: PosterDraft[];
  categories: Category[];
  art: (draft: PosterDraft, category: Category) => React.ReactNode;
}) {
  const [filter, set] = useState("");
  const [system, choose] = useState("");
  const [selected, select] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const items = [
    ...r.jobs.flatMap((j) => {
      const p = posts.find((p) => p.categoryId === j.rule.categoryId && p.id === j.id);
      if (!p || !j.createdAt) return [];
      return [
        {
          id: "channel:" + j.id,
          title: p.handle,
          author: p.authorName,
          source:
            "Channels · " +
            (channelCategories.find((c) => c.id === p.categoryId)?.name || p.categoryId) +
            " · " +
            name(p.platform),
          status: j.state,
          time: when(j.createdAt) + " PKT",
          url: image(j),
          detail: (
            <div className="ck-pair">
              <Source post={p} job={j} />
              <Result job={j} reviews={r} />
            </div>
          ),
          decide: (action: Decision) => r.act({ action, id: j.id, version: j.createdAt }),
        },
      ];
    }),
    ...drafts.map((d) => {
      const cat = categories.find((c) => c.id === d.categoryId);
      return {
        id: "topic:" + d.id,
        title: d.topic,
        author: "",
        source: "Topics · " + (cat?.name || d.categoryId),
        status: r.topics[d.id] || "Waiting approval",
        time: draftTime(d) ? when(draftTime(d)) + " PKT" : d.createdAt,
        url: "",
        detail: (
          <>
            <p>{d.instruction}</p>
            {cat && art(d, cat)}
          </>
        ),
        decide: (action: Decision) => r.review([d.id], action),
      };
    }),
  ];
  items.sort(
    (a, b) => Number(b.status === "Waiting approval") - Number(a.status === "Waiting approval"),
  );
  const visible = items.filter(
    (i) => (!filter || i.status === filter) && i.source.startsWith(system),
  );
  const item = visible.find((i) => i.id === selected) || visible[0];
  useEffect(() => {
    const container = list.current;
    const row = container?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!container || !row) return;
    const viewport = container.getBoundingClientRect();
    const bounds = row.getBoundingClientRect();
    if (bounds.top < viewport.top) container.scrollTop += bounds.top - viewport.top;
    else if (bounds.bottom > viewport.bottom) container.scrollTop += bounds.bottom - viewport.bottom;
  }, [item?.id, system, filter]);
  const waiting = new Set(visible.filter((i) => i.status === "Waiting approval").map((i) => i.id));
  const [notice, notify] = useState("");
  async function approveVisible() {
    if (
      !waiting.size ||
      !window.confirm(
        `Approve all ${waiting.size} waiting posters in ${system || "both workspaces"}? This will not publish them.`,
      )
    )
      return;
    notify("");
    const ok = await r.approveAll(
      r.jobs.filter((j) => waiting.has("channel:" + j.id)),
      drafts.filter((d) => waiting.has("topic:" + d.id)).map((d) => d.id),
    );
    if (ok) notify(`Reviewed ${waiting.size} posters. Nothing was published.`);
  }
  return (
    <div className="ck approval-page">
      <div className="ck-head">
        <div>
          <h1>Approvals</h1>
          <p>Compare posters before approval. Approving a poster does not publish it.</p>
        </div>
        <div className="ck-actions">
          <select aria-label="System" value={system} onChange={(e) => { choose(e.target.value); select(""); }}>
            <option value="">All systems</option>
            <option>Channels</option>
            <option>Topics</option>
          </select>
          <select aria-label="Review status" value={filter} onChange={(e) => { set(e.target.value); select(""); }}>
            <option value="">All statuses</option>
            <option>Waiting approval</option>
            <option>Approved</option>
            <option>Rejected</option>
          </select>
          <button
            className="ck-primary"
            disabled={r.busy || !waiting.size}
            onClick={approveVisible}
          >
            Approve all · {waiting.size}
          </button>
        </div>
      </div>
      {r.error && <p role="alert">{r.error}</p>}
      {notice && <p role="status">{notice}</p>}
      {item ? (
        <div className="ck-review">
          <section className="card review-queue">
            <div className="review-queue-head">
              <h2 id="poster-list-title">Posters <span>{visible.length}</span></h2>
              <small>{waiting.size} waiting</small>
            </div>
            <div className="review-list" ref={list} role="region" aria-labelledby="poster-list-title" tabIndex={0}>
              {visible.map((i) => (
                <button
                  className="ck-row"
                  aria-pressed={item.id === i.id}
                  key={i.id}
                  onClick={() => select(i.id)}
                >
                  {i.url && <span className="review-thumbnail"><Photo url={i.url} alt="" /></span>}
                  <span className="review-row-text">
                    <b title={i.title}>{i.title}</b>
                    <small title={i.source}>{i.source}</small>
                    <span className="review-row-meta">
                      <ReviewStatus status={i.status} />
                      <small>{i.time}</small>
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </section>
          <section className="card review-detail" key={item.id}>
            <div className="review-detail-head">
              <div>
                <h2>{item.author || item.title}</h2>
                <small>
                  {item.author && item.author !== item.title && item.title + " · "}
                  {item.source}{!item.url && " · " + item.time}
                </small>
              </div>
              {item.status === "Waiting approval" ? (
                <div className="ck-actions">
                  <button disabled={r.busy} onClick={() => item.decide("Rejected")}>
                    Reject
                  </button>
                  <button
                    disabled={r.busy}
                    className="ck-primary"
                    onClick={() => item.decide("Approved")}
                  >
                    Approve poster
                  </button>
                </div>
              ) : <ReviewStatus status={item.status} />}
            </div>
            {item.detail}
          </section>
        </div>
      ) : (
        <section className="card">No posters in this view.</section>
      )}
    </div>
  );
}
