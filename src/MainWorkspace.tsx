import { useState } from "react";
import { shiftDay, channelDay } from "./channelData";
import {
  mainActivity,
  clock,
  csvReport,
  activeStages,
  type ActivityProps,
  type Entry,
} from "./mainActivity";
import "./mainWorkspace.css";

type Props = ActivityProps & {
  page: "dashboard" | "live" | "daily";
  open: (page: "topics" | "channels" | "approvals" | "live" | "daily") => void;
  auto: boolean;
  setAuto: (v: boolean) => void;
  pipeline: (stages: [string, number, string][], subtitle: string) => React.ReactNode;
};
const stageIcons: Record<string, string> = {
  Watching: "search",
  Picked: "plus",
  Queued: "clock",
  Analyzing: "spark",
  "Saving details": "file",
  Editing: "image",
  "Waiting approval": "clock",
  Approved: "check",
  Rejected: "x",
  Failed: "pulse",
};
const systems = ["Topics", "Channels"] as const;
function metrics(values: Record<string, number | string>) {
  return (
    <div className="mw-grid">
      {Object.entries(values).map(([label, value]) => (
        <div className="card" key={label}>
          <small>{label}</small>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  );
}
function activity(items: Entry[]) {
  return (
    <div className="mw-log">
      {!items.length && <p>No recorded activity.</p>}
      {items.map((e, i) => (
        <div key={i}>
          <small>
            {channelDay(e.at)} · {clock(e.at)}
          </small>
          <b>{e.action}</b>
          <span>
            {e.system} · {e.source}
          </span>
          <span title={e.title}>{e.title}</span>
        </div>
      ))}
    </div>
  );
}
function bars(labels: string[]) {
  const groups = new Map<string, number>();
  labels.forEach((label) => groups.set(label, (groups.get(label) || 0) + 1));
  const sorted = [...groups].sort((a, b) => b[1] - a[1]);
  return (
    <div className="mw-bars">
      {!sorted.length && <p>No activity recorded yet.</p>}
      {sorted.map(([label, n]) => (
        <div key={label}>
          <div className="mw-line">
            <span>{label}</span>
            <b>{n}</b>
          </div>
          <progress value={n} max={sorted[0][1]} />
        </div>
      ))}
    </div>
  );
}
function download(items: Entry[], date: string) {
  const url = URL.createObjectURL(new Blob([csvReport(items)], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "activity-" + date + ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export default function MainWorkspace(props: Props) {
  const { page, data, reviews, open, auto, setAuto } = props;
  const { today, status, posts, links } = data;
  const { rows, count, active, errors, pending, events, daily } = mainActivity(props);
  const [picked, setDate] = useState("");
  const [profiles, group] = useState(false);
  const [recentOpen, setRecentOpen] = useState(false);
  const recent = events.slice(0, 10);
  const [filter, choose] = useState("");
  const date = picked || today;
  const day = daily(date);
  const shown = day.filter((e) => !filter || e.system === filter);
  const hours = Array.from({ length: 24 }, () => 0);
  for (const e of shown) hours[Number(clock(e.at).slice(0, 2))]++;
  const now = new Date();
  const hour = Number(clock(now.toISOString()).slice(0, 2));
  const waiting = <button onClick={() => open("approvals")}>Open approvals →</button>;
  const title =
    page === "live"
      ? "Live Status"
      : page === "daily"
        ? "Daily Report"
        : "Good " + (hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening") + ", Areeb";
  const total = (list: Entry[], action: string) => list.filter((e) => e.action === action).length;
  const summary = (list: Entry[]) =>
    metrics({
      "Posts picked": total(list, "Picked"),
      "Posters created": total(list, "Created"),
      Approved: total(list, "Approved"),
      Rejected: total(list, "Rejected"),
      Failed: total(list, "Failed"),
    });
  return (
    <div className="mw">
      <div className="mw-line">
        <div>
          {page === "dashboard" && (
            <small>
              {now.toLocaleDateString("en-US", { dateStyle: "full", timeZone: "Asia/Karachi" })}
            </small>
          )}
          <h1>{title}</h1>
          <p>
            {page === "daily"
              ? "Recorded activity across both workspaces · Asia/Karachi"
              : active + " in progress · " + pending + " waiting for approval"}
          </p>
        </div>
        {page === "dashboard" ? (
          <button className="primary" onClick={() => open("topics")}>
            ＋ Create content
          </button>
        ) : page === "daily" ? (
          <button onClick={() => download(day, date)}>Export report ↓</button>
        ) : (
          waiting
        )}
      </div>
      {page === "dashboard" && (
        <>
          <div className="mw-pair">
            <section className="card">
              <div className="mw-line">
                <h2>Auto-approve</h2>
                <button role="switch" aria-checked={auto} onClick={() => setAuto(!auto)}>
                  {auto ? "ON" : "OFF"}
                </button>
              </div>
              <p>
                {auto
                  ? "New posters are approved automatically while this session is open."
                  : "New posters wait for your approval."}{" "}
                Approval does not publish posters.
              </p>
            </section>
            <section className="card">
              <div className="mw-line">
                <h2>Needs attention</h2>
                {waiting}
              </div>
              <div className="mw-line">
                <span>
                  <b>{pending}</b> waiting approval
                </span>
                <button onClick={() => open("live")}>
                  {errors.length + count("Failed")} current errors →
                </button>
              </div>
            </section>
          </div>
          {systems.map((s) => {
            const topic = s === "Topics";
            const n = topic ? props.drafts.length : posts.length;
            return (
              <section key={s}>
                <div className="mw-line">
                  <h2>
                    {s}{" "}
                    <small>
                      System {topic ? "B" : "A"} ·{" "}
                      {topic ? "Saved drafts" : active + " in progress"}
                    </small>
                  </h2>
                  <button onClick={() => open(topic ? "topics" : "channels")}>
                    Open workspace →
                  </button>
                </div>
                {metrics({
                  [topic ? "Topics saved" : "Posts picked up"]: n,
                  "Posters created": total(
                    events.filter((e) => e.system === s),
                    "Created",
                  ),
                  "Waiting approval": count("Waiting approval", s),
                  Approved: count("Approved", s),
                })}
              </section>
            );
          })}
          <div className="mw-pair">
            <section className="card">
              <h2>Topic posters by category</h2>
              {bars(rows.filter((r) => r.system === "Topics").map((r) => r.source))}
            </section>
            <section className="card">
              <div className="mw-line">
                <h2>Where posts came from</h2>
                <button onClick={() => group(!profiles)}>
                  {profiles ? "By platform" : "By profile"}
                </button>
              </div>
              {bars(posts.map((p) => (profiles ? p.platform + " · " + p.handle : p.platform)))}
            </section>
          </div>
          <section className="card mw-recent">
            <div className="mw-line">
              <h2>
                <button
                  type="button"
                  aria-expanded={recentOpen}
                  aria-controls="recent-activity"
                  onClick={() => setRecentOpen((open) => !open)}
                >
                  Recent activity · PKT <span>{recent.length}</span>
                </button>
              </h2>
              <button onClick={() => open("daily")}>Daily report →</button>
            </div>
            <div id="recent-activity" hidden={!recentOpen}>
              {activity(recent)}
            </div>
          </section>
        </>
      )}
      {page === "live" && (
        <>
          {metrics({
            "In progress": active,
            "Waiting approval": pending,
            "Approved today": total(daily(today), "Approved"),
            "Failed today": total(daily(today), "Failed"),
          })}
          {systems.map((s) => {
            const topic = s === "Topics";
            const stages = topic
              ? ["Waiting approval", "Approved", "Rejected"]
              : [
                  "Watching",
                  "Picked",
                  ...activeStages,
                  "Waiting approval",
                  "Approved",
                  "Rejected",
                  "Failed",
                ];
            const list = rows
              .filter((r) => r.system === s)
              .sort(
                (a, b) =>
                  Number(activeStages.includes(b.state)) - Number(activeStages.includes(a.state)),
              );
            return (
              <section className="card" key={s}>
                <div className="mw-line">
                  <h2>
                    {s}{" "}
                    <small>
                      · {list.length} {topic ? "drafts" : "picks"}
                    </small>
                  </h2>
                  <button onClick={() => open(topic ? "topics" : "channels")}>
                    Open workspace →
                  </button>
                </div>
                {topic ? (
                  <p>
                    Topics records saved drafts and review decisions. Research progress is not
                    tracked.
                  </p>
                ) : (
                  <>
                    <p>
                      {status.running
                        ? "Checking links · " + status.done + "/" + status.total + " completed"
                        : "Collection idle"}
                      {status.lastCheckedAt &&
                        " · Last check " +
                          channelDay(status.lastCheckedAt) +
                          " " +
                          clock(status.lastCheckedAt) +
                          " PKT"}
                    </p>
                    <details className="mw-fold">
                      <summary>
                        Channel picks <span>{list.length}</span>
                        <small>
                          {links.length} linked accounts
                          {errors.length ? " · " + errors.length + " errors" : ""}
                        </small>
                      </summary>
                      <div className="mw-fold-body">
                        {!links.length && <p>No linked accounts.</p>}
                        {links.map((l) => (
                          <div className="mw-line" key={l.id}>
                            <span>
                              {l.platform} · {l.handle}{" "}
                              <small>· {posts.filter((p) => p.linkId === l.id).length} picks</small>
                            </span>
                            <small>
                              {status.running && status.activeId === l.id
                                ? "Checking now"
                                : errors.find((e) => e.linkId === l.id)?.message ||
                                  (status.checkedAt?.[l.id]
                                    ? "Last check " + clock(status.checkedAt[l.id]) + " PKT"
                                    : "Waiting for check")}
                            </small>
                          </div>
                        ))}
                      </div>
                    </details>
                  </>
                )}
                <div className="mw-pipeline">
                  {props.pipeline(
                    stages.map(stage => [
                      stage,
                      stage === "Watching" ? links.length : count(stage, s),
                      stageIcons[stage],
                    ]),
                    topic
                      ? list.length + " saved drafts"
                      : links.length + " watched accounts · " + list.length + " picks",
                  )}
                </div>
                {topic ? (
                  <div className="mw-log">
                    {list.map((r, i) => (
                      <div key={i}>
                        <b>{r.state}</b>
                        <span>{r.source}</span>
                        <span title={r.title}>{r.title}</span>
                        <span>{r.error}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  stages
                    .filter((stage) => stage !== "Watching")
                    .map((stage) => {
                      const group = list.filter((r) => r.state === stage);
                      if (!group.length) return null;
                      return (
                        <details className="mw-fold" key={stage}>
                          <summary>
                            {stage} <span>{group.length}</span>
                          </summary>
                          <div className="mw-fold-body">
                            {group.map((r, i) => (
                              <div className="mw-pick" key={i}>
                                <b>{r.source}</b>
                                <span>{r.title}</span>
                                {r.error && <small>{r.error}</small>}
                              </div>
                            ))}
                          </div>
                        </details>
                      );
                    })
                )}
              </section>
            );
          })}
        </>
      )}
      {page === "daily" && (
        <>
          <div className="card mw-line">
            <b>{date} · 00:00–23:59 PKT</b>
            <div className="mw-tools">
              <button aria-label="Previous day" onClick={() => setDate(shiftDay(date, -1))}>
                ←
              </button>
              <button
                aria-label="Next day"
                disabled={date >= today}
                onClick={() => setDate(shiftDay(date, 1))}
              >
                →
              </button>
              <button aria-pressed={date === today} onClick={() => setDate("")}>
                Today
              </button>
              <button
                aria-pressed={date === shiftDay(today, -1)}
                onClick={() => setDate(shiftDay(today, -1))}
              >
                Yesterday
              </button>
              <input
                type="date"
                aria-label="Pick a date"
                value={date}
                max={today}
                onChange={(e) => {
                  if (e.target.value <= today) setDate(e.target.value);
                }}
              />
            </div>
          </div>
          {summary(day)}
          <div className="mw-pair">
            {systems.map((s) => {
              const list = day.filter((e) => e.system === s);
              return (
                <section className="card" key={s}>
                  <h2>{s}</h2>
                  {["Created", "Approved", "Rejected", "Failed"].map((a) => (
                    <div className="mw-line" key={a}>
                      <span>{a}</span>
                      <b>{total(list, a)}</b>
                    </div>
                  ))}
                  {bars(list.map((e) => e.source))}
                  <small>Events by source</small>
                </section>
              );
            })}
          </div>
          <section className="card">
            <div className="mw-line">
              <h2>Activity by source</h2>
              <select
                aria-label="Activity workspace"
                value={filter}
                onChange={(e) => choose(e.target.value)}
              >
                <option value="">All workspaces</option>
                <option>Topics</option>
                <option>Channels</option>
              </select>
            </div>
            <div className="mw-hours" aria-label="Events per hour in Karachi">
              {hours.map((n, h) => (
                <div key={h} title={h + ":00 · " + n + " events"}>
                  <b>{n || ""}</b>
                  <i style={{ height: (80 * n) / Math.max(1, ...hours) }} />
                  <small>{String(h).padStart(2, "0")}</small>
                </div>
              ))}
            </div>
            {activity(shown)}
          </section>
          <small>
            Only dated records are included. Uploads are not tracked. Export includes both
            workspaces.
          </small>
        </>
      )}
    </div>
  );
}
