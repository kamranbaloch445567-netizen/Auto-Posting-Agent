import type { PickedPost, LinkedAccount, CollectStatus } from "./App";
import type { Job } from "../server/cricket";

// IDs from the old prototype can still occur in browser storage and the pick archive.
export const sampleLinks = new Set([
  "lnk-work-lab",
  "lnk-studios",
  "lnk-growth-lab",
  "lnk-growth-studio",
  "lnk-community",
  "lnk-clips",
]);
const calendar = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Karachi" });
export const channelDay = (iso?: string) => (iso ? calendar.format(new Date(iso)) : "");
export const shiftDay = (day: string, delta: number) =>
  new Date(Date.parse(day + "T12:00:00Z") + delta * 86400000).toISOString().slice(0, 10);
export const channelImage = (p: PickedPost) =>
  p.categoryId === "cricket" && p.posterUrl
    ? "/api/cricket?original&id=" + encodeURIComponent(p.id)
    : p.posterUrl;
export function channelData(
  links: LinkedAccount[],
  archive: PickedPost[],
  jobs: Job[],
  status: CollectStatus,
  analyzed: string[],
  created: string[],
) {
  const posts = archive
    .filter((p) => !sampleLinks.has(p.linkId))
    .sort((a, b) => b.pickedAt.localeCompare(a.pickedAt));
  const byId = new Map(jobs.map((j) => [j.id, j]));
  const analyzedIds = new Set(analyzed),
    createdIds = new Set(created);
  const today = calendar.format(new Date());
  function count(list: PickedPost[], date?: string) {
    const matches = (iso?: string) => !!iso && (!date || channelDay(iso) === date);
    let picked = 0,
      analyzed = 0,
      posters = 0,
      approved = 0,
      waiting = 0,
      failed = 0;
    for (const p of list) {
      const job = byId.get(p.id);
      if (matches(p.pickedAt)) picked++;
      if (
        matches(job?.analyzedAt) ||
        (!date && p.categoryId !== "cricket" && analyzedIds.has(p.id))
      )
        analyzed++;
      if (matches(job?.createdAt) || (!date && p.categoryId !== "cricket" && createdIds.has(p.id)))
        posters++;
      if (job?.state === "Approved" && matches(job.decidedAt)) approved++;
      if (job?.state === "Waiting approval" && matches(job.createdAt)) waiting++;
      if (matches(job?.failedAt)) failed++;
    }
    return { picked, analyzed, posters, approved, waiting, failed };
  }
  function profile(link: LinkedAccount) {
    const detected = posts.filter((p) => p.linkId === link.id);
    return {
      ...count(detected),
      detected,
      error: status.errors.find((e) => e.linkId === link.id)?.message,
      checked: status.checkedAt?.[link.id],
      active: status.activeId === link.id,
    };
  }
  const linkFailures = (date: string, platform?: string) =>
    status.failures
      ? status.failures.filter(
          (e) =>
            !sampleLinks.has(e.linkId) &&
            (!platform || platform === e.platform) &&
            channelDay(e.at) === date,
        )
      : status.errors.filter(
          (e) =>
            links.some((l) => l.id === e.linkId && (!platform || l.platform === platform)) &&
            channelDay(status.checkedAt?.[e.linkId]) === date,
        );
  return { links, posts, byId, count, profile, linkFailures, today, status };
}
export type ChannelData = ReturnType<typeof channelData>;
