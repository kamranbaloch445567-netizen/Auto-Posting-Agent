import type { Category, PosterDraft } from "./App";
import type { useReviews } from "./Cricket";
import { channelDay, sampleLinks, type ChannelData } from "./channelData";

export type ActivityProps = {
  data: ChannelData;
  reviews: ReturnType<typeof useReviews>;
  drafts: PosterDraft[];
  categories: Category[];
  channelCategories: { id: string; name: string }[];
};
export type Entry = {
  system: "Topics" | "Channels";
  source: string;
  title: string;
  action: string;
  at: string;
};
export const activeStages = ["Queued", "Analyzing", "Saving details", "Editing"];
export function draftTime(d: PosterDraft) {
  const match = d.id.match(/-(\d{13})$/);
  const time = match ? Number(match[1]) : Date.parse(d.createdAt);
  return Number.isFinite(time) ? new Date(time).toISOString() : "";
}
export function mainActivity({
  data,
  reviews,
  drafts,
  categories,
  channelCategories,
}: ActivityProps) {
  const events: Entry[] = [];
  const rows: {
    system: Entry["system"];
    source: string;
    title: string;
    state: string;
    error?: string;
  }[] = [];
  const add = (
    system: Entry["system"],
    source: string,
    title: string,
    action: string,
    at?: string,
  ) => {
    if (at && Number.isFinite(Date.parse(at))) events.push({ system, source, title, action, at });
  };
  for (const d of drafts) {
    const source = categories.find((c) => c.id === d.categoryId)?.name || d.categoryId;
    const state = reviews.topics[d.id] || "Waiting approval";
    rows.push({ system: "Topics", source, title: d.topic, state });
    add("Topics", source, d.topic, "Created", draftTime(d));
    add("Topics", source, d.topic, state, reviews.decisionTimes[d.id]);
  }
  for (const p of data.posts) {
    const job = data.byId.get(p.id);
    const j = job?.rule.categoryId === p.categoryId ? job : undefined;
    const category = channelCategories.find((c) => c.id === p.categoryId)?.name || p.categoryId;
    const source = [category, p.platform, p.handle].filter(Boolean).join(" · ");
    const title = p.caption || p.postUrl || p.handle;
    rows.push({ system: "Channels", source, title, state: j?.state || "Picked", error: j?.error });
    add("Channels", source, title, "Picked", p.pickedAt);
    add("Channels", source, title, "Analyzed", j?.analyzedAt);
    add("Channels", source, title, "Created", j?.createdAt);
    if (j?.state === "Approved" || j?.state === "Rejected")
      add("Channels", source, title, j.state, j.decidedAt);
    add("Channels", source, j?.error || title, "Failed", j?.failedAt);
  }
  const { status, links } = data;
  const failures =
    status.failures ??
    status.errors.map((e) => ({ ...e, platform: "", at: status.checkedAt?.[e.linkId] }));
  for (const e of failures) {
    if (sampleLinks.has(e.linkId)) continue;
    const l = links.find((l) => l.id === e.linkId);
    add(
      "Channels",
      l ? [l.platform, l.handle].join(" · ") : e.platform || e.linkId,
      "Link collection",
      "Failed",
      e.at,
    );
  }
  events.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const count = (state: string, system?: Entry["system"]) =>
    rows.filter((r) => (!system || system === r.system) && r.state === state).length;
  const active = rows.filter((r) => activeStages.includes(r.state)).length + Number(status.running);
  const errors = status.errors.filter((e) => !sampleLinks.has(e.linkId));
  const daily = (date: string) => events.filter((e) => channelDay(e.at) === date);
  return { rows, events, daily, count, active, errors, pending: count("Waiting approval") };
}
export function csvReport(events: Entry[]) {
  const quote = (v: string) =>
    '"' + (/^[\s]*[=+@-]/.test(v) ? "'" : "") + v.replaceAll('"', '""') + '"';
  return (
    "\uFEFF" +
    [
      ["Time (PKT)", "Workspace", "Source", "Event", "Details"],
      ...events.map((e) => [
        channelDay(e.at) + " " + clock(e.at),
        e.system,
        e.source,
        e.action,
        e.title,
      ]),
    ]
      .map((row) => row.map(quote).join(","))
      .join("\r\n")
  );
}
export function clock(at: string) {
  return new Date(at).toLocaleTimeString("en-GB", { timeZone: "Asia/Karachi", hour12: false });
}
