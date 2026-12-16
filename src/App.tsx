import linkedinLogo from "./icons/linkedin.svg";
import facebookLogo from "./icons/facebook.svg";
import instagramLogo from "./icons/instagram.svg";
import tiktokLogo from "./icons/tiktok.svg";
import Settings from "./Settings";
import newspaperIcon from "./icons/newspaper.svg";
import MainWorkspace from "./MainWorkspace";
import {draftTime} from "./mainActivity";
import PosterEditor from "./PosterEditor";
import "./channelWorkspace.css";
import {channelData,channelDay,shiftDay,channelImage,sampleLinks,type ChannelData} from "./channelData";
import Cricket, { MainReviews, useReviews } from "./Cricket";
import { useEffect, useRef, useState } from "react";

type Workspace = "main" | "topics" | "channels" | "category" | "channel-category";
type Page =
  | "topics" | "channels" | "dashboard" | "live" | "daily" | "approvals" | "settings" | "help"
  | "categories" | "channel-categories" | "topic-overview" | "new-topic" | "notes" | "posters" | "history"
  | "channel-overview" | "accounts" | "analysis";

const iconPaths: Record<string, string[]> = {
  grid: ["M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"],
  spark: ["m12 3 1.2 4.1L17 9l-3.8 1.4L12 15l-1.2-4.6L7 9l3.8-1.9z", "M5 14l.7 2.3L8 17l-2.3.7L5 20l-.7-2.3L2 17l2.3-.7z"],
  channel: ["M5 12h14M12 5v14", "M7 7h10v10H7z"],
  check: ["m5 12 4 4L19 6"],
  pulse: ["M3 12h4l2.5-6 4 12 2.5-6h5"],
  gear: ["M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z", "M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"],
  help: ["M9.3 9a3 3 0 1 1 4.5 2.6c-1.2.7-1.8 1.2-1.8 2.4", "M12 18h.01", "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z"],
  search: ["M21 21l-4.3-4.3", "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Z"],
  file: ["M6 3h8l4 4v14H6z", "M14 3v5h5M9 13h6M9 17h6"],
  image: ["M4 4h16v16H4z", "m4 16 5-5 4 4 2-2 5 5", "M15 9h.01"],
  clock: ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z", "M12 6v6l4 2"],
  arrow: ["M5 12h14", "m13 6 6 6-6 6"],
  back: ["M19 12H5", "m11 18-6-6 6-6"],
  bell: ["M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9", "M10 21h4"],
  user: ["M20 21a8 8 0 0 0-16 0", "M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z"],
  plus: ["M12 5v14M5 12h14"],
  link: ["M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1.1 1", "M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1.1-1"],
  dots: ["M5 12h.01M12 12h.01M19 12h.01"],
  play: ["m9 7 8 5-8 5z"],
  globe: ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z", "M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"],
  menu: ["M4 7h16M4 12h16M4 17h16"],
  x: ["m6 6 12 12M18 6 6 18"],
  sun: ["M12 4V2M12 22v-2M4 12H2M22 12h-2M5.6 5.6 4.2 4.2M19.8 19.8l-1.4-1.4M18.4 5.6l1.4-1.4M4.2 19.8l1.4-1.4", "M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z"],
  moon: ["M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z"],
  pause: ["M9 5v14M15 5v14"],
  eye: ["M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z", "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"]
};

function Icon({ name, size = 18 }: { name: string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {(iconPaths[name] || iconPaths.grid).map((d, i) => <path d={d} key={i} />)}
  </svg>;
}

const platforms = {
  linkedin: { name: "LinkedIn", logo: linkedinLogo, color: "#7bb6ff", watched: 8, posts: 24 },
  facebook: { name: "Facebook", logo: facebookLogo, color: "#7798ff", watched: 5, posts: 16 },
  instagram: { name: "Instagram", logo: instagramLogo, color: "#fa83b5", watched: 11, posts: 32 },
  tiktok: { name: "TikTok", logo: tiktokLogo, color: "#8ef0df", watched: 4, posts: 9 }
};

export type Category = { id: string; name: string; description: string; color: string; icon: string; createdAt: string };

export type PosterDraft = {
  id: string;
  categoryId: string;
  topic: string;
  instruction: string;
  tone: string;
  palette: string;
  ratio: string;
  createdAt: string;
};

const posterPalettes = [
  { id: "mint", name: "Mint", bg: "#dffbea", ink: "#10241d", accent: "#0c9b6e", ring: "#38d5a3", soft: "#264c3e", grid: "#19513b22", rule: "#2d5c4b" },
  { id: "lime", name: "Lime", bg: "#e5ff57", ink: "#111711", accent: "#386b4e", ring: "#101512", soft: "#2f3a22", grid: "#1c240f22", rule: "#3c4a2a" },
  { id: "sky", name: "Sky", bg: "#dceaff", ink: "#0e1a2c", accent: "#1f6bb5", ring: "#5fa9f5", soft: "#2b3d55", grid: "#14457a22", rule: "#2e4a6b" },
  { id: "rose", name: "Rose", bg: "#ffe0ec", ink: "#2a1018", accent: "#b52f63", ring: "#f586ac", soft: "#552b3b", grid: "#7a144022", rule: "#6b2e46" },
  { id: "amber", name: "Amber", bg: "#ffeccb", ink: "#241a08", accent: "#b5711a", ring: "#f2b85c", soft: "#54452b", grid: "#7a4f1422", rule: "#6b4f2a" },
  { id: "violet", name: "Violet", bg: "#ece1ff", ink: "#1a1030", accent: "#6d3fc9", ring: "#a78bfa", soft: "#3d2f55", grid: "#4a1f8a22", rule: "#4e3a6b" }
];

const posterTones = ["Bold", "Calm", "Playful", "Premium"];
const posterRatios = ["4:5", "1:1", "9:16"];

const categoryColors = ["#35c997", "#7bb6ff", "#fa83b5", "#f2b85c", "#8b5cf6", "#8ef0df"];
const categoryIcons = ["spark", "play", "channel", "image", "file", "globe", "grid", "pulse"];

type ChannelCategory = { id: string; name: string; description: string; color: string; icon: string; createdAt: string; platforms: (keyof typeof platforms)[] };

const channelCategoryColors = ["#7bb6ff", "#fa83b5", "#8ef0df", "#35c997", "#f2b85c", "#8b5cf6"];
const channelCategoryIcons = ["channel", "globe", "grid", "play", "spark", "pulse"];

function savedChannelLinks(): LinkedAccount[] {
  try {
    return (JSON.parse(localStorage.getItem("apa-links") || "[]") as LinkedAccount[]).filter(
      (a) => !sampleLinks.has(a.id),
    );
  } catch {
    return [];
  }
}
function savedChannelCategories(): ChannelCategory[] {
  const defaults: Record<string, string> = {
    growth: "Growth accounts",
    community: "Community pages",
    clips: "Short clips",
  };
  try {
    const links = savedChannelLinks();
    return (
      JSON.parse(localStorage.getItem("apa-channel-categories") || "[]") as ChannelCategory[]
    ).filter(
      (c) =>
        defaults[c.id] !== c.name ||
        !["Dec 10, 2026", "Dec 11, 2026", "Dec 12, 2026"].includes(c.createdAt) ||
        links.some((a) => a.categoryId === c.id),
    );
  } catch {
    return [];
  }
}

function channelCategoryProfile(cat: ChannelCategory) {
  const seed = [...cat.id].reduce((total, ch) => total + ch.charCodeAt(0), 0);
  const plats = cat.platforms.length ? cat.platforms : (["linkedin", "facebook", "instagram", "tiktok"] as (keyof typeof platforms)[]);
  const perPlatform = plats.map((id, i) => {
    const base = 3 + ((seed + i * 7) % 9);
    return [id, base, Math.max(1, base - 1), Math.max(1, base - 2), Math.max(0, base - 3)] as [keyof typeof platforms, number, number, number, number];
  });
  const picked = perPlatform.reduce((t, p) => t + p[1], 0);
  const analyzed = perPlatform.reduce((t, p) => t + p[2], 0);
  const posters = perPlatform.reduce((t, p) => t + p[3], 0);
  const uploaded = perPlatform.reduce((t, p) => t + p[4], 0);
  return {
    picked, analyzed, posters, uploaded,
    approved: Math.max(1, posters - 1),
    waiting: 1 + (seed % 3),
    failed: seed % 2,
    profiles: 2 + (seed % 4),
    perPlatform,
    accounts: perPlatform.map(([id], i) => [id, `${cat.name} ${["Studio", "Page", "Visuals", "Clips"][i % 4]}`, `${cat.name.slice(0, 1).toUpperCase()}${["S", "P", "V", "C"][i % 4]}`, Math.max(0, perPlatform[i][4])] as [keyof typeof platforms, string, string, number]),
    profileRows: perPlatform.flatMap(([id], i) => [
      [id, `${cat.name} ${["Lab", "Daily", "Feed", "Studio"][i % 4]}`, String(3 + ((seed + i) % 6)), String(2 + ((seed + i) % 5)), String(1 + ((seed + i) % 4)), String((seed + i) % 3)] as [keyof typeof platforms, string, string, string, string, string],
      [id, `${cat.name} ${["Forward", "Culture", "Pulse", "Notes"][i % 4]}`, String(2 + ((seed + i) % 5)), String(1 + ((seed + i) % 4)), String((seed + i) % 3), String((seed + i) % 2)] as [keyof typeof platforms, string, string, string, string, string]
    ])
  };
}

const seedCategories: Category[] = [
  { id: "podcast", name: "Podcast", description: "Episode clips, guest quotes and audience growth posters.", color: "#8b5cf6", icon: "play", createdAt: "Dec 10, 2026" },
  { id: "ai-tech", name: "AI & Tech", description: "Agent workflows, product launches and industry shifts.", color: "#35c997", icon: "spark", createdAt: "Dec 11, 2026" },
  { id: "design", name: "Design", description: "Visual systems, brand craft and creative culture.", color: "#f2b85c", icon: "image", createdAt: "Dec 12, 2026" }
];

function categoryProfile(category: Category) {
  const seed = [...category.id].reduce((total, ch) => total + ch.charCodeAt(0), 0);
  const posters = 4 + (seed % 9);
  const uploaded = Math.max(0, posters - 3);
  const approved = Math.max(1, posters - 2);
  const waiting = 1 + (seed % 4);
  const researched = 2 + (seed % 7);
  const name = category.name;
  return {
    written: 3 + (seed % 8),
    researched,
    posters,
    approved,
    uploaded,
    sources: 6 + (seed % 14),
    waiting,
    failed: seed % 2,
    sourceRows: [
      ["Google News", 6 + (seed % 9)],
      ["Industry publications", 4 + (seed % 7)],
      ["Wikipedia", 3 + (seed % 5)],
      ["Research journals", 2 + (seed % 4)]
    ] as [string, number][],
    accounts: [
      ["linkedin", `${name} Studio`, "LS", Math.max(1, uploaded - 1)],
      ["instagram", `${name} Visuals`, "LV", Math.max(0, uploaded - 2)],
      ["facebook", `${name} Page`, "LP", Math.max(0, uploaded - 3)],
      ["tiktok", `${name} Clips`, "LC", Math.max(0, uploaded - 4)]
    ] as [keyof typeof platforms, string, string, number][],
    topics: [
      [`${name} launch week`, `${6 + (seed % 10)}`, "2", "Researching"],
      [`${name} audience insights`, `${5 + (seed % 8)}`, "1", "Waiting approval"],
      [`${name} trend report`, `${8 + (seed % 12)}`, "2", "Uploaded"],
      [`${name} community stories`, `${4 + (seed % 7)}`, "1", "Approved"],
      [`${name} behind the scenes`, `${5 + (seed % 9)}`, "1", "At Buffer"],
      [`${name} weekly recap`, `${3 + (seed % 6)}`, "1", "Queued"],
      [`${name} visual series`, `${6 + (seed % 8)}`, "1", "Generating poster"],
      [`${name} long-form ideas`, `${4 + (seed % 6)}`, "1", "Paused"]
    ] as [string, string, string, string][]
  };
}

function PosterDraftArt({ draft, category }: { draft: PosterDraft; category: Category }) {
  const palette = posterPalettes.find(p => p.id === draft.palette) || posterPalettes[0];
  const headline = (draft.topic || "Your poster headline").trim();
  const words = headline.split(/\s+/).filter(Boolean);
  const line1 = words.slice(0, Math.ceil(words.length / 2)).join(" ");
  const line2 = words.slice(Math.ceil(words.length / 2)).join(" ");
  const kicker = (draft.instruction.split(/\s+/).slice(0, 3).join(" ") || category.name).toUpperCase();
  const tagline = draft.instruction.trim() || category.description || "Made inside this category only.";
  return <div className="poster-art draft-art" style={{ background: palette.bg, color: palette.ink }}>
    <div className="poster-grid" style={{ backgroundImage: `linear-gradient(90deg,transparent 49.7%,${palette.grid} 50%),linear-gradient(0deg,transparent 49.7%,${palette.grid} 50%)` }} />
    <span className="poster-kicker" style={{ color: palette.accent }}>{kicker}</span>
    <strong style={{ color: palette.ink }}>{line1}{line2 && <><br /><em style={{ color: palette.accent }}>{line2}</em></>}</strong>
    <p style={{ color: palette.soft }}>{tagline.length > 90 ? `${tagline.slice(0, 90)}…` : tagline}</p>
    <div className="poster-footer" style={{ borderTopColor: palette.rule }}><span>{category.name}</span><span>→</span></div>
    <span className="poster-ring" style={{ borderColor: palette.ring }} />
  </div>;
}

function NewTopic({ go, language, category, onBack, onCreate }: { go: (p: Page, w?: Workspace) => void; language: Language; category: Category; onBack: () => void; onCreate: (d: PosterDraft) => void }) {
  const [topic, setTopic] = useState("");
  const [instruction, setInstruction] = useState("");
  const [tone, setTone] = useState(posterTones[0]);
  const [palette, setPalette] = useState(posterPalettes[0].id);
  const [ratio, setRatio] = useState(posterRatios[0]);
  const [generated, setGenerated] = useState(false);
  const [busy, setBusy] = useState(false);
  const draft: PosterDraft = { id: "draft", categoryId: category.id, topic, instruction, tone, palette, ratio, createdAt: "" };
  const ready = topic.trim().length > 2;
  const generate = () => {
    if (!ready) return;
    setBusy(true);
    setTimeout(() => {
      onCreate({ ...draft, id: `${category.id}-${Date.now()}`, createdAt: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) });
      setBusy(false);
      setGenerated(true);
    }, 550);
  };
  const ideas = [`${category.name} weekly roundup`, `What changed in ${category.name} this week`, `${category.name} behind the scenes`];
  return <div className="topics-page new-topic-page">
    <CategoryBanner category={category} language={language} onBack={onBack} />
    <PageHeader eyebrow={`${category.name} · ${ttr(language, "New Topic")}`} title={ttr(language, "Create a new topic")} text={ttr(language, "Write the topic and tell the agent exactly how the poster should look. Everything stays inside this category.")} action={<Status tone={generated ? "green" : "gray"}>{ttr(language, generated ? "Poster generated" : "Draft")}</Status>} />
    <div className="new-topic-layout">
      <div className="new-topic-form">
        <Card className="topic-input-card">
          <div className="section-head"><div><h2>{ttr(language, "What is this poster about?")}</h2><p>{ttr(language, "One clear topic line. This becomes the poster headline.")}</p></div></div>
          <input className="topic-title-input" value={topic} onChange={e => { setTopic(e.target.value); setGenerated(false); }} placeholder={ttr(language, "e.g. How podcast clips grow an audience")} />
          <div className="recent-chips topic-idea-chips">{ideas.map(i => <button key={i} onClick={() => { setTopic(i); setGenerated(false); }}><Icon name="spark" size={12} />{i}</button>)}</div>
        </Card>
        <Card className="topic-instruction-card">
          <div className="section-head"><div><h2>{ttr(language, "Instructions for the agent")}</h2><p>{ttr(language, "Describe the layout, the message, the style and anything it must avoid.")}</p></div><span className="char-count">{instruction.length}/600</span></div>
          <textarea className="instruction-box" maxLength={600} value={instruction} onChange={e => { setInstruction(e.target.value); setGenerated(false); }} placeholder={ttr(language, "e.g. Big bold headline at the top, one short supporting line, mint background, rounded ring on the right, no people in the image, keep the bottom bar for the account name.")} />
          <div className="instruction-hints">
            {[["image", "Layout"], ["file", "Message"], ["spark", "Style"], ["x", "Avoid"]].map(([ic, label]) => <span key={label}><Icon name={ic} size={13} />{ttr(language, label)}</span>)}
          </div>
        </Card>
        <Card className="topic-style-card">
          <div className="section-head"><div><h2>{ttr(language, "Poster style")}</h2><p>{ttr(language, "Quick choices the agent will follow.")}</p></div></div>
          <div className="style-row"><span>{ttr(language, "Tone")}</span><div className="style-picks">{posterTones.map(t => <button key={t} className={tone === t ? "active" : ""} onClick={() => { setTone(t); setGenerated(false); }}>{ttr(language, t)}</button>)}</div></div>
          <div className="style-row"><span>{ttr(language, "Colour")}</span><div className="palette-picks">{posterPalettes.map(p => <button key={p.id} className={palette === p.id ? "active" : ""} onClick={() => { setPalette(p.id); setGenerated(false); }} title={p.name} style={{ background: p.bg, borderColor: p.ring }}><i style={{ background: p.accent }} /></button>)}</div></div>
          <div className="style-row"><span>{ttr(language, "Size")}</span><div className="style-picks">{posterRatios.map(r => <button key={r} className={ratio === r ? "active" : ""} onClick={() => { setRatio(r); setGenerated(false); }}>{r}</button>)}</div></div>
        </Card>
        <div className="new-topic-actions"><Button secondary onClick={onBack}>{ttr(language, "Cancel")}</Button><Button icon="spark" onClick={generate}>{ttr(language, busy ? "Generating…" : "Generate poster")}</Button></div>
      </div>
      <div className="new-topic-preview">
        <div className="poster-preview-wrap">
          <div className="preview-label"><span>{ttr(language, "Live preview")}</span><span>{ratio}</span></div>
          <PosterDraftArt draft={draft} category={category} />
        </div>
        {generated ? <Card className="generated-card"><div className="generated-head"><span><Icon name="check" size={18} /></span><div><h3>{ttr(language, "Poster generated")}</h3><p>{ttr(language, "It is saved in this category and waiting in Approvals.")}</p></div></div><div className="generated-actions"><Button secondary onClick={() => { setGenerated(false); setTopic(""); setInstruction(""); }}>{ttr(language, "Create another")}</Button><Button onClick={() => go("approvals")} icon="check">{ttr(language, "Open approvals")}</Button></div></Card> : <Card className="preview-note"><div className="preview-note-head"><Icon name="spark" size={16} /><b>{ttr(language, "How the agent uses your instructions")}</b></div><ul><li>{ttr(language, "Topic becomes the poster headline.")}</li><li>{ttr(language, "Your instructions drive layout, message and style.")}</li><li>{ttr(language, "Tone, colour and size are applied on top.")}</li><li>{ttr(language, "Nothing from other categories is used.")}</li></ul></Card>}
      </div>
    </div>
  </div>;
}

function CategoryBanner({ category, language, onBack }: { category: Category; language: Language; onBack: () => void }) {
  const p = categoryProfile(category);
  return <div className="category-banner">
    <span className="category-icon" style={{ color: category.color, background: `${category.color}1c`, borderColor: `${category.color}55` }}><Icon name={category.icon} size={20} /></span>
    <div><small>{ttr(language, "Category workspace")}</small><b>{category.name}</b><p>{category.description || ttr(language, "No description yet")}</p></div>
    <div className="category-banner-stats"><span><b>{p.posters}</b>{ttr(language, "posters")}</span><span><b>{p.waiting}</b>{ttr(language, "waiting")}</span><span><b>{p.uploaded}</b>{ttr(language, "uploaded")}</span></div>
    <button className="text-btn" onClick={onBack}><Icon name="back" size={14} />{ttr(language, "All categories")}</button>
  </div>;
}

function ChannelCategoryBanner({ category, language, onBack, counts }: { category: ChannelCategory; language: Language; onBack: () => void; counts?: { picked: number; posters: number; uploaded: number } }) {
  const c = counts || { picked: 0, posters: 0, uploaded: 0 };
  return <div className="category-banner">
    <span className="category-icon" style={{ color: category.color, background: `${category.color}1c`, borderColor: `${category.color}55` }}><Icon name={category.icon} size={20} /></span>
    <div><small>{ctr(language, "Channel category")}</small><b>{category.name}</b><p>{category.description || ctr(language, "No description yet")}</p></div>
    <div className="category-banner-stats"><span><b>{c.picked}</b>{ctr(language, "picked up")}</span><span><b>{c.posters}</b>{ctr(language, "posters")}</span><span><b>{c.uploaded}</b>{ctr(language, "uploaded")}</span></div>
    <button className="text-btn" onClick={onBack}><Icon name="back" size={14} />{ctr(language, "All channel categories")}</button>
  </div>;
}

function ChannelCategoryCard({
  category,
  language,
  onOpen,
  onDelete,
  data,
}: {
  category: ChannelCategory;
  language: Language;
  onOpen: () => void;
  onDelete: () => void;
  data: ChannelData;
}) {
  const own = data.posts.filter((p) => p.categoryId === category.id);
  const p = data.count(own);
  const icons = new Set([
    ...category.platforms,
    ...data.links.filter((l) => l.categoryId === category.id).map((l) => l.platform),
  ]);
  return (
    <Card className="category-card">
      <button className="category-card-main" onClick={onOpen}>
        <span
          className="category-icon"
          style={{
            color: category.color,
            background: `${category.color}1c`,
            borderColor: `${category.color}55`,
          }}
        >
          <Icon name={category.icon} size={20} />
        </span>
        <div>
          <h3>{category.name}</h3>
          <p>{category.description || ctr(language, "No description yet")}</p>
        </div>
      </button>
      <div className="category-card-platforms">
        {[...icons].map((id) => (
          <PlatformMark key={id} id={id} />
        ))}
      </div>
      <div className="category-card-stats">
        <span>
          <b>{p.picked}</b>
          {ctr(language, "picked up")}
        </span>
        <span>
          <b>{p.posters}</b>
          {ctr(language, "posters")}
        </span>
        <span>
          <b>{p.waiting}</b>
          {ctr(language, "waiting")}
        </span>
      </div>
      <div className="category-card-foot">
        <small>
          {ctr(language, "Created")} {category.createdAt}
        </small>
        <div>
          <button className="text-btn" onClick={onOpen}>
            {ctr(language, "Open workspace")} <Icon name="arrow" size={14} />
          </button>
          <button
            className="icon-button"
            aria-label={ctr(language, "Delete category")}
            onClick={onDelete}
          >
            <Icon name="x" size={16} />
          </button>
        </div>
      </div>
    </Card>
  );
}

function ChannelCategories({
  categories,
  language,
  onOpen,
  onCreate,
  onDelete,
  data,
}: {
  categories: ChannelCategory[];
  language: Language;
  onOpen: (c: ChannelCategory) => void;
  onCreate: (c: ChannelCategory) => void;
  onDelete: (id: string) => void;
  data: ChannelData;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState(channelCategoryColors[0]);
  const [icon, setIcon] = useState(channelCategoryIcons[0]);
  const [plats, setPlats] = useState<(keyof typeof platforms)[]>([]);
  const reset = () => {
    setName("");
    setDescription("");
    setColor(channelCategoryColors[0]);
    setIcon(channelCategoryIcons[0]);
    setPlats([]);
    setOpen(false);
  };
  const togglePlat = (id: keyof typeof platforms) =>
    setPlats((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));
  const create = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const base =
      trimmed
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "category";
    let id = base,
      n = 2;
    while (categories.some((c) => c.id === id)) {
      id = `${base}-${n}`;
      n += 1;
    }
    onCreate({
      id,
      name: trimmed,
      description: description.trim(),
      color,
      icon,
      createdAt: new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
      platforms: plats,
    });
    reset();
  };
  return (
    <div className="channels-page categories-page">
      <PageHeader
        eyebrow={ctr(language, "Channels workspace")}
        title={ctr(language, "Account categories")}
        text={ctr(
          language,
          "Keep every group of accounts in its own workspace so platforms and profiles never mix.",
        )}
        action={
          <Button icon="plus" onClick={() => setOpen(!open)}>
            {ctr(language, "New category")}
          </Button>
        }
      />
      {open && (
        <Card className="category-create">
          <div className="category-create-head">
            <span
              className="category-icon"
              style={{ color, background: `${color}1c`, borderColor: `${color}55` }}
            >
              <Icon name={icon} size={20} />
            </span>
            <div>
              <h3>{ctr(language, "New category")}</h3>
              <p>
                {ctr(
                  language,
                  "Name this group of accounts and pick which platforms belong to it.",
                )}
              </p>
            </div>
            <button className="icon-button" onClick={reset} aria-label={ctr(language, "Close")}>
              <Icon name="x" size={18} />
            </button>
          </div>
          <div className="category-create-fields">
            <label>
              <span>{ctr(language, "Category name")}</span>
              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && create()}
                placeholder={ctr(language, "e.g. Growth accounts")}
              />
            </label>
            <label>
              <span>{ctr(language, "What goes here?")}</span>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={ctr(language, "Optional short description")}
              />
            </label>
          </div>
          <div className="category-platform-picks">
            <span>{ctr(language, "Platforms")}</span>
            <div>
              {(Object.keys(platforms) as (keyof typeof platforms)[]).map((id) => (
                <button
                  key={id}
                  className={plats.includes(id) ? "active" : ""}
                  onClick={() => togglePlat(id)}
                  style={
                    plats.includes(id)
                      ? { color: platforms[id].color, borderColor: platforms[id].color }
                      : undefined
                  }
                >
                  <PlatformMark id={id} />
                  <span>{platforms[id].name}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="category-create-style">
            <div>
              <span>{ctr(language, "Colour")}</span>
              <div className="category-swatches">
                {channelCategoryColors.map((c) => (
                  <button
                    key={c}
                    className={color === c ? "active" : ""}
                    style={{ background: c }}
                    onClick={() => setColor(c)}
                    aria-label={c}
                  />
                ))}
              </div>
            </div>
            <div>
              <span>{ctr(language, "Icon")}</span>
              <div className="category-icon-picks">
                {channelCategoryIcons.map((i) => (
                  <button
                    key={i}
                    className={icon === i ? "active" : ""}
                    onClick={() => setIcon(i)}
                    aria-label={i}
                  >
                    <Icon name={i} size={16} />
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="category-create-actions">
            <Button secondary onClick={reset}>
              {ctr(language, "Cancel")}
            </Button>
            <Button onClick={create} icon="check">
              {ctr(language, "Create category")}
            </Button>
          </div>
        </Card>
      )}
      {categories.length ? (
        <div className="category-grid">
          {categories.map((c) => (
            <ChannelCategoryCard
              data={data}
              key={c.id}
              category={c}
              language={language}
              onOpen={() => onOpen(c)}
              onDelete={() => onDelete(c.id)}
            />
          ))}
        </div>
      ) : (
        <Card className="topics-empty">
          <span>
            <Icon name="channel" size={22} />
          </span>
          <h2>{ctr(language, "No categories yet")}</h2>
          <p>
            {ctr(
              language,
              "Create your first category, like Growth accounts, to keep its platforms separate.",
            )}
          </p>
          <Button icon="plus" onClick={() => setOpen(true)}>
            {ctr(language, "Create first category")}
          </Button>
        </Card>
      )}
      <div className="tip-row">
        <Icon name="spark" />
        <div>
          <b>{ctr(language, "Why categories?")}</b>
          <p>
            Each category groups its own sources and picks. Review finished posters in main
            Approvals.
          </p>
        </div>
      </div>
    </div>
  );
}

/** Real numbers for one category: only posts actually picked for its links. */
function categoryStats(posts: PickedPost[], links: LinkedAccount[], analyzed: string[], posters: string[]) {
  const mine = new Set(links.map(l => l.id));
  const own = posts.filter(p => mine.has(p.linkId));
  const today = new Date().toISOString().slice(0, 10);
  const pickedToday = own.filter(p => (p.pickedAt || "").slice(0, 10) === today).length;
  const analyzedCount = own.filter(p => analyzed.includes(p.id)).length;
  const posterCount = own.filter(p => posters.includes(p.id)).length;
  const perPlatform = (Object.keys(platforms) as (keyof typeof platforms)[]).map(id => {
    const list = own.filter(p => p.platform === id);
    return [id, list.length, list.filter(p => analyzed.includes(p.id)).length, list.filter(p => posters.includes(p.id)).length] as [keyof typeof platforms, number, number, number];
  });
  return {
    all: own,
    picked: own.length,
    pickedToday,
    analyzed: analyzedCount,
    posters: posterCount,
    waiting: Math.max(0, posterCount - 0),
    perPlatform,
    withPoster: own.filter(p => p.posterUrl).length
  };
}

function ChannelCategoryOverview({ category, go, language, onBack, links = [], posts = [], analyzed = [], posters = [], status }: { category: ChannelCategory; go: (p: Page, w?: Workspace) => void; language: Language; onBack: () => void; links?: LinkedAccount[]; posts?: PickedPost[]; analyzed?: string[]; posters?: string[]; status?: CollectStatus }) {
  const s = categoryStats(posts, links, analyzed, posters);
  const stats: [string, number, number, string][] = [["Posts picked up", s.picked, 0, "channel"], ["Analyzed", s.analyzed, 0, "search"], ["Posters created", s.posters, 0, "image"], ["Approved", s.posters, 0, "check"], ["Uploaded", 0, 0, "arrow"]];
  const newest = [...s.all].sort((a, b) => (b.pickedAt || "").localeCompare(a.pickedAt || "")).slice(0, 4);
  return <div className="channels-page channels-dashboard">
    <ChannelCategoryBanner category={category} language={language} onBack={onBack} counts={{ picked: s.picked, posters: s.posters, uploaded: 0 }} />
    <PageHeader eyebrow={`${category.name} · ${ctr(language, "Channel category")}`} title={ctr(language, "Dashboard")} text={ctr(language, "Only the accounts and profiles inside this category. Other categories stay separate.")} />
    <div className="topics-stat-grid channels-stat-grid">{stats.map(([label, value, , icon]) => <Card className="topics-stat" key={label}><span><Icon name={icon} size={18} /></span><small>{ctr(language, label)}</small><strong>{value}</strong><em>{label === "Posts picked up" ? `${s.pickedToday} ${ctr(language, "today")}` : label === "Uploaded" ? ctr(language, "Not sent yet") : `${s.withPoster} ${ctr(language, "with poster")}`}</em></Card>)}</div>
    {status && <Card className="pick-status-card"><div className="rule-row"><span><Icon name={status.running ? "pulse" : "clock"} size={16} /></span><p>{status.running ? `${ctr(language, "Reading links now")} · ${status.done}/${status.total}` : status.lastCheckedAt ? `${ctr(language, "Last check")} ${timeAgo(status.lastCheckedAt)}` : ctr(language, "No check has run yet. Add a link to start.")}</p></div></Card>}
    <Card className="category-links-card">
      <div className="report-card-head"><div><h2>{ctr(language, "Links in this category")}</h2><p>{links.length} {ctr(language, "links")} · {ctr(language, "this category only")}</p></div></div>
      {links.length ? <div className="category-link-list">{links.map(a => { const own = s.all.filter(p => p.linkId === a.id); const first = own[0]; return <div className="category-link-row" key={a.id}>
        {first?.posterUrl ? <img className="category-link-thumb" src={first.posterUrl} alt={first.caption || a.handle} loading="lazy" /> : <PlatformMark id={a.platform} />}
        <div><b>{a.handle}</b><small>{first?.caption || a.url}</small></div>
        <span><b>{first ? shortCount(first.stats.likes) : own.length}</b>{first ? ctr(language, "likes") : ctr(language, "picked up")}</span>
        <span><b>{first ? shortCount(first.stats.comments) : own.length}</b>{first ? ctr(language, "comments") : ctr(language, "posts")}</span>
        <span><b>{first ? shortCount(first.stats.plays) : 0}</b>{first ? ctr(language, "plays") : ctr(language, "waiting")}</span>
      </div>; })}</div> : <div className="category-link-empty"><Icon name="link" size={16} /><p>{ctr(language, "No links in this category yet. Add one from Channels → Accounts & links and turn this category on.")}</p></div>}
    </Card>
    <Card className="channels-profile-card">
      <div className="report-card-head"><div><h2>{ctr(language, "Latest picked posters")}</h2><p>{category.name} · {ctr(language, "every poster below came from a real link")}</p></div><button className="text-btn" onClick={() => go("live")}>{ctr(language, "Live Status")} <Icon name="arrow" size={14} /></button></div>
      {newest.length ? <div className="picked-list">{newest.map(p => <a className="picked-row" key={p.id} href={p.postUrl} target="_blank" rel="noreferrer">
        {p.posterUrl ? <img src={p.posterUrl} alt={p.caption || p.handle} loading="lazy" /> : <span className="picked-no-poster"><Icon name="image" size={16} /></span>}
        <div><b>{p.authorName || p.handle}</b><small>{p.caption || ctr(language, "This post has no caption.")}</small><em>{platforms[p.platform as keyof typeof platforms]?.name} · {timeAgo(p.postedAt || p.pickedAt)}</em></div>
        <dl><div><dt>{ctr(language, "Likes")}</dt><dd>{shortCount(p.stats.likes)}</dd></div><div><dt>{ctr(language, "Comments")}</dt><dd>{shortCount(p.stats.comments)}</dd></div><div><dt>{ctr(language, "Plays")}</dt><dd>{shortCount(p.stats.plays)}</dd></div></dl>
      </a>)}</div> : <div className="category-link-empty"><Icon name="image" size={16} /><p>{ctr(language, "No posters picked yet. Add a link above and the first real poster will appear here.")}</p></div>}
    </Card>
    <div className="channels-platform-grid">{s.perPlatform.filter(([, picked]) => picked > 0).map(([id, picked, an, po]) => <div className="channel-platform-block" key={id}><div><PlatformMark id={id} /><span><b>{platforms[id].name}</b><small>{links.filter(l => l.platform === id).length} {ctr(language, "Profiles")}</small></span></div><dl><div><dt>{ctr(language, "Picked up")}</dt><dd>{picked}</dd></div><div><dt>{ctr(language, "Analyzed")}</dt><dd>{an}</dd></div><div><dt>{ctr(language, "Posters")}</dt><dd>{po}</dd></div><div><dt>{ctr(language, "Uploaded")}</dt><dd>0</dd></div></dl></div>)}</div>
  </div>;
}

function CategoryCard({ category, language, onOpen, onDelete }: { category: Category; language: Language; onOpen: () => void; onDelete: () => void }) {
  const p = categoryProfile(category);
  return <Card className="category-card">
    <button className="category-card-main" onClick={onOpen}>
      <span className="category-icon" style={{ color: category.color, background: `${category.color}1c`, borderColor: `${category.color}55` }}><Icon name={category.icon} size={20} /></span>
      <div><h3>{category.name}</h3><p>{category.description || ttr(language, "No description yet")}</p></div>
    </button>
    <div className="category-card-stats"><span><b>{p.posters}</b>{ttr(language, "posters")}</span><span><b>{p.written}</b>{ttr(language, "topics")}</span><span><b>{p.waiting}</b>{ttr(language, "waiting")}</span></div>
    <div className="category-card-foot">
      <small>{ttr(language, "Created")} {category.createdAt}</small>
      <div><button className="text-btn" onClick={onOpen}>{ttr(language, "Open workspace")} <Icon name="arrow" size={14} /></button><button className="icon-button" aria-label={ttr(language, "Delete category")} onClick={onDelete}><Icon name="x" size={16} /></button></div>
    </div>
  </Card>;
}

function Categories({ categories, language, onOpen, onCreate, onDelete }: { categories: Category[]; language: Language; onOpen: (c: Category) => void; onCreate: (c: Category) => void; onDelete: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState(categoryColors[0]);
  const [icon, setIcon] = useState(categoryIcons[0]);
  const reset = () => { setName(""); setDescription(""); setColor(categoryColors[0]); setIcon(categoryIcons[0]); setOpen(false); };
  const create = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const base = trimmed.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "category";
    let id = base, n = 2;
    while (categories.some(c => c.id === id)) { id = `${base}-${n}`; n += 1; }
    onCreate({ id, name: trimmed, description: description.trim(), color, icon, createdAt: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) });
    reset();
  };
  return <div className="topics-page categories-page">
    <PageHeader eyebrow={ttr(language, "Topics workspace")} title={ttr(language, "Categories")} text={ttr(language, "Keep every type of content in its own workspace so nothing gets mixed together.")} action={<Button icon="plus" onClick={() => setOpen(!open)}>{ttr(language, "New category")}</Button>} />
    {open && <Card className="category-create">
      <div className="category-create-head"><span className="category-icon" style={{ color, background: `${color}1c`, borderColor: `${color}55` }}><Icon name={icon} size={20} /></span><div><h3>{ttr(language, "New category")}</h3><p>{ttr(language, "Give this category a clear name so you always know what belongs inside it.")}</p></div><button className="icon-button" onClick={reset} aria-label={ttr(language, "Close")}><Icon name="x" size={18} /></button></div>
      <div className="category-create-fields">
        <label><span>{ttr(language, "Category name")}</span><input autoFocus value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === "Enter" && create()} placeholder={ttr(language, "e.g. Podcast")} /></label>
        <label><span>{ttr(language, "What goes here?")}</span><input value={description} onChange={e => setDescription(e.target.value)} placeholder={ttr(language, "Optional short description")} /></label>
      </div>
      <div className="category-create-style">
        <div><span>{ttr(language, "Colour")}</span><div className="category-swatches">{categoryColors.map(c => <button key={c} className={color === c ? "active" : ""} style={{ background: c }} onClick={() => setColor(c)} aria-label={c} />)}</div></div>
        <div><span>{ttr(language, "Icon")}</span><div className="category-icon-picks">{categoryIcons.map(i => <button key={i} className={icon === i ? "active" : ""} onClick={() => setIcon(i)} aria-label={i}><Icon name={i} size={16} /></button>)}</div></div>
      </div>
      <div className="category-create-actions"><Button secondary onClick={reset}>{ttr(language, "Cancel")}</Button><Button onClick={create} icon="check">{ttr(language, "Create category")}</Button></div>
    </Card>}
    {categories.length ? <div className="category-grid">{categories.map(c => <CategoryCard key={c.id} category={c} language={language} onOpen={() => onOpen(c)} onDelete={() => onDelete(c.id)} />)}</div> : <Card className="topics-empty"><span><Icon name="grid" size={22} /></span><h2>{ttr(language, "No categories yet")}</h2><p>{ttr(language, "Create your first category, like Podcast or Design, to keep its posters separate.")}</p><Button icon="plus" onClick={() => setOpen(true)}>{ttr(language, "Create first category")}</Button></Card>}
    <div className="tip-row"><Icon name="spark" /><div><b>{ttr(language, "Why categories?")}</b><p>{ttr(language, "Each category gets its own dashboard, live status and daily report. Nothing mixes with another category.")}</p></div></div>
  </div>;
}

function CategoryOverview({ category, go, language, onBack }: { category: Category; go: (p: Page,w?:Workspace) => void; language: Language; onBack: () => void }) {
  const p = categoryProfile(category);
  const stats: [string, number, number, string][] = [["Topics written", p.written, p.written - 2, "file"], ["Researches done", p.researched, p.researched - 1, "search"], ["Posters created", p.posters, p.posters - 2, "image"], ["Approved", p.approved, p.approved - 2, "check"], ["Uploaded", p.uploaded, Math.max(0, p.uploaded - 1), "arrow"]];
  return <div className="topics-page topics-dashboard">
    <CategoryBanner category={category} language={language} onBack={onBack} />
    <PageHeader eyebrow={`${category.name} · ${ttr(language, "Category workspace")}`} title={ttr(language, "Dashboard")} text={ttr(language, "Everything inside this category only. Other categories stay separate.")} action={<Button icon="plus" onClick={() => go("new-topic")}>{ttr(language, "New Topic")}</Button>} />
    <div className="topics-stat-grid">{stats.map(([label, value, yesterday, icon]) => <Card className="topics-stat" key={label}><span><Icon name={icon} size={18} /></span><small>{ttr(language, label)}</small><strong>{value}</strong><em>+{value - yesterday} {ttr(language, "vs yesterday")}</em></Card>)}</div>
    <div className="topics-dashboard-grid"><TopicsWeekChart language={language} seed={p.posters} /><Card className="topics-source-card"><div className="report-card-head"><div><h2>{ttr(language, "Sources used today")}</h2><p>{p.sources} {ttr(language, "verified references")}</p></div></div><SourceBars language={language} rows={p.sourceRows.map(r=>[r[0],r[1]] as [string,number])} /></Card></div>
    <Card className="topics-table-card"><div className="report-card-head"><div><h2>{ttr(language, "Performance by topic")}</h2><p>{category.name} · {ttr(language, "this category only")}</p></div><button className="text-btn" onClick={() => go("history")}>{ttr(language, "History")} <Icon name="arrow" size={14} /></button></div><div className="topics-table category-scroll" role="region" aria-label={ttr(language, "Performance by topic")} tabIndex={0}><div className="topics-table-head"><span>{ttr(language, "Topic")}</span><span>{ttr(language, "Sources used")}</span><span>{ttr(language, "Posters")}</span><span>{ttr(language, "Status")}</span></div>{p.topics.map(r => <button onClick={() => go("history")} key={r[0]}><b>{r[0]}</b><span>{r[1]}</span><span>{r[2]}</span><Status tone={r[3] === "Waiting approval" ? "amber" : r[3] === "Researching" ? "blue" : "green"}>{ttr(language, r[3])}</Status></button>)}</div></Card>
  </div>;
}

function Toggle({ on, setOn, label }: { on: boolean; setOn?: (v: boolean) => void; label?: string }) {
  return <button onClick={() => setOn?.(!on)} className="toggle-row" aria-pressed={on}>
    {label && <span>{label}</span>}
    <span className={`toggle ${on ? "on" : ""}`}><span /></span>
  </button>;
}

function Status({ children, tone = "green" }: { children: React.ReactNode; tone?: "green" | "amber" | "blue" | "gray" | "red" }) {
  return <span className={`status ${tone}`}><i />{children}</span>;
}

function ServiceIcon({ src }: { src: string }) {
  return <span className="service-icon" aria-hidden="true" style={{ maskImage: `url("${src}")`, WebkitMaskImage: `url("${src}")` }} />;
}

function PlatformMark({ id }: { id: keyof typeof platforms }) {
  const p = platforms[id];
  return (
    <span className="platform-mark" data-platform={id} role="img" aria-label={p.name} title={p.name}
      style={{ background: `${p.color}18`, borderColor: `${p.color}32` }}>
      <ServiceIcon src={p.logo} />
    </span>
  );
}

function PageHeader({ eyebrow, title, text, action }: { eyebrow?: string; title: string; text: string; action?: React.ReactNode }) {
  return <div className="page-header">
    <div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h1>{title}</h1><p>{text}</p></div>{action}
  </div>;
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`card ${className}`}>{children}</section>;
}

const Button = ({ children, secondary = false, danger = false, onClick, icon }: { children: React.ReactNode; secondary?: boolean; danger?: boolean; onClick?: () => void; icon?: string }) =>
  <button onClick={onClick} className={`btn ${secondary ? "secondary" : ""} ${danger ? "danger" : ""}`}>{icon && <Icon name={icon} size={16} />}{children}</button>;

function MetricCard({ icon, label, today, yesterday, tone = "green" }: { icon: string; label: string; today: number; yesterday: number; tone?: string }) {
  return <Card className={`metric-card metric-${tone}`}><div className="metric-head"><span className="icon-box"><Icon name={icon} /></span><span>24H</span></div><h3>{label}</h3><div className="day-pair"><div><strong>{today}</strong><small>Today</small></div><i /><div><strong>{yesterday}</strong><small>Yesterday</small></div></div></Card>;
}

function SevenDayChart({ channel = false }: { channel?: boolean }) {
  const values = channel ? [42, 55, 48, 68, 61, 78, 72] : [34, 48, 42, 63, 56, 71, 66];
  return <Card className="chart-card"><div className="section-head"><div><h2>7-day activity</h2><p>{channel ? "Posts captured and posters created" : "Researches completed and posters created"}</p></div><div className="chart-legend"><span><i />Primary</span><span><i />Posters</span></div></div><div className="bar-chart">{values.map((value, i) => <div className="bar-day" key={i}><div className="bars"><i style={{height:`${value}%`}} /><i style={{height:`${Math.max(20,value-18)}%`}} /></div><span>{["Tue","Wed","Thu","Fri","Sat","Sun","Mon"][i]}</span></div>)}</div></Card>;
}

function MiniBreakdown({ title, subtitle, rows }: { title: string; subtitle: string; rows: [string,string,string][] }) {
  return <Card><div className="section-head"><div><h2>{title}</h2><p>{subtitle}</p></div></div><div className="breakdown-list">{rows.map(([name,today,yesterday])=><div key={name}><span>{name}</span><div><b>{today}</b><small>today</small><b>{yesterday}</b><small>yesterday</small></div></div>)}</div></Card>;
}

function PosterArt({ variant = 0 }: { variant?: number }) {
  return <div className={`poster-art variant-${variant}`}>
    <div className="poster-grid" />
    <span className="poster-kicker">THE INTELLIGENCE SHIFT</span>
    <strong>AI ISN'T<br />THE FUTURE.<br /><em>IT'S NOW.</em></strong>
    <p>5 shifts changing how modern teams work</p>
    <div className="poster-footer"><span>Auto Posting Agent</span><span>→</span></div>
  </div>;
}

type Language = "en" | "roman";
type Theme = "dark" | "light";

const translations: Record<Exclude<Language,"en">,Record<string,string>> = {
  roman: {
    "Dashboard":"Dashboard","Topics":"Topics","Channels":"Channels","Channels / Accounts":"Channels / Accounts","Approvals":"Approvals","Live Status":"Live Status","Daily Report":"Daily Report","Settings":"Settings","Help Center":"Madad ka markaz","Account settings":"Account settings","Main workspace":"Main workspace","SYSTEM":"SYSTEM","ON":"on","OFF":"band","Connect Buffer":"Buffer connect karein","Add your Buffer key to send approved posters to your accounts.":"Approved Posters accounts par bhejne ke liye Buffer key add karein.","Add the key":"Key add karein","Create content to see activity here.":"Activity dekhne ke liye content banayein.",
    "Monday, March 2, 2026":"Peer, 2 March 2026","Agent online":"Agent online hai","Good morning, Areeb":"Assalam-o-alaikum, Areeb","2 workflows running, 8 posters waiting for your approval.":"2 workflows chal rahe hain, 8 posters aapki manzoori ke muntazir hain.","Create content":"Naya content banayein",
    "Publishing control":"Publishing control","Auto-approve":"Auto-approve","Auto-approve is OFF":"Auto-approve band hai","Auto-approve is ON":"Auto-approve on hai","Every poster waits for your approval before it can be uploaded.":"Har poster aapki manzoori ke baad hi upload hoga.","Posters are approved and uploaded automatically to their selected accounts.":"Posters khud manzoor ho kar selected accounts par upload ho jayenge.",
    "Waiting approval":"Intezar mein","Needs attention":"Tawajjo chahiye","Errors":"Errors","Workflow error":"Workflow error","One Instagram account needs to be reconnected.":"Ek Instagram account dobara connect karna hai.","1 Instagram account needs reconnecting":"1 Instagram account dobara connect karein","Open approvals":"Approvals kholein","vs yesterday":"kal se",
    "Topic → live research → poster":"Topic → live research → poster","Watched profiles → analysis → poster":"Watched profiles → analysis → poster","Open workspace":"Workspace kholein",
    "Topics written":"Mozoo'at likhe","Researches done":"Research mukammal","Posters created":"Poster bane","In progress":"Kaam jari hai","Approved":"Manzoor hue","Uploaded":"Upload hue","Posts picked up":"Posts mile","Analyzed":"Analysis hua",
    "running":"jari","waiting":"intezar","Today":"Aaj","yesterday":"Kal","Where research came from":"Research kahan se aayi","38 sources used today":"Aaj 38 sources istemal hue","Industry publications":"Industry publications","Research journals":"Research journals",
    "Where posts came from":"Posts kahan se aaye","28 posts picked up today":"Aaj 28 posts mile","Platform":"Platform","Profiles / IDs":"Profiles / IDs","Top profiles / IDs":"Top profiles / IDs","Independent watched sources":"Alag watched sources","Posts":"Posts","9 connected accounts":"9 connected accounts","Uploads today:":"Aaj uploads:",
    "Workflows running now":"Abhi chalne wale workflows","View live status":"Live status dekhein","Researching “AI-native teams in 2026”":"“2026 mein AI-native teams” par research","Scanning Google News · 8 of 12 sources saved":"Google News scan ho raha hai · 12 mein se 8 sources save","Analyzing @designforward on Instagram":"Instagram par @designforward ka analysis","Post captured · extracting design and colors":"Post mil gayi · design aur colors nikale ja rahe hain","Running":"Jari",
    "Recent activity":"Haal ki activity","Across both systems, clearly labeled":"Dono systems, saaf labels ke saath","View all":"Sab dekhein","Poster uploaded":"Poster upload hua","Poster approved":"Poster manzoor hua","AI productivity trends":"AI productivity trends","Poster ready for approval":"Poster manzoori ke liye tayyar","Future of creative work":"Creative kaam ka mustaqbil","Research completed":"Research mukammal","Generative AI in education":"Taleem mein Generative AI","New post picked up":"Nayi post mili","min ago":"minute pehle","hr ago":"ghanta pehle","No data yet":"Abhi koi data nahi",
    "Quick actions":"Quick actions","Go directly to a task":"Seedha kaam par jayein","Research a topic":"Topic research karein","Start with a new idea":"Naye idea se shuru karein","Track channels":"Channels track karein","Manage watched profiles":"Watched profiles manage karein","Follow active workflows":"Active workflows dekhein","Manage automation":"Automation manage karein",
    "Nothing needs your attention":"Abhi tawajjo ki zaroorat nahi","Approval requests and workflow issues will appear here.":"Manzoori aur workflow ke maslay yahan nazar aayenge.","Research your first topic":"Apna pehla topic research karein","Enter a topic and the agent will research current sources, write a script, and create a poster.":"Topic likhein, agent current sources research karke script aur poster banayega.","Create first topic":"Pehla topic banayein","Connect your first channel":"Apna pehla channel connect karein","Add a profile to watch. New static posts will be analyzed and turned into original posters.":"Watch karne ke liye profile add karein. Nayi static posts ka analysis karke original posters banenge.","Add watched profile":"Watched profile add karein","No workflows running":"Koi workflow nahi chal raha","Active workflows will appear here with real-time progress.":"Active workflows real-time progress ke saath yahan nazar aayenge.","Your agent’s latest actions":"Aapke agent ke naye actions","No activity yet. Your completed actions will appear here.":"Abhi koi activity nahi. Mukammal actions yahan nazar aayenge.","Your workspace is ready. Create your first topic or connect a channel to begin.":"Aapka workspace tayyar hai. Shuru karne ke liye topic banayein ya channel connect karein.","No data":"Koi data nahi"
  }
};

const tr = (language:Language,text:string) => language==="en"?text:(translations[language][text]||text);

function MainMetric({ label, today, yesterday, status = "done", language }: { label: string; today: number; yesterday: number; status?: "done"|"running"|"waiting"; language:Language }) {
  const delta=today-yesterday;
  return <div className={`main-metric ${status}`}><div className="main-metric-label"><span>{tr(language,label)}</span>{status!=="done"&&<i>{tr(language,status)}</i>}</div><div className="main-metric-value"><strong>{today}</strong><span className={delta>=0?"up":"down"}>{delta>=0?"↑":"↓"} {Math.abs(delta)}</span></div><p><b>{yesterday}</b> {tr(language,"yesterday")}</p></div>;
}

function SourceBars({ rows, profiles = false, language }: { rows: [string,number,string?][]; profiles?: boolean; language:Language }) {
  const max=Math.max(...rows.map(r=>r[1]));
  return <div className={`source-bars ${profiles?"profile-bars":""}`}>{rows.map(([name,count,meta])=><div className="source-row" key={name}><div><span>{tr(language,name)}</span>{meta&&<small>{tr(language,meta)}</small>}<b>{count}</b></div><i><span style={{width:`${Math.max(12,(count/max)*100)}%`}}/></i></div>)}</div>;
}

function DashCardHeader({icon,title,action}:{icon:string;title:React.ReactNode;action?:React.ReactNode}){return <div className="dash-card-head"><div><span><Icon name={icon} size={20}/></span><h2>{title}</h2></div>{action}</div>}
function DashboardBars({rows,language}:{rows:[string,number,string?][];language:Language}){const max=Math.max(1,...rows.map(r=>r[1]));return <div className="dashboard-bars">{rows.map(r=><div key={r[0]}><div><span>{tr(language,r[0])}{r[2]&&<small>{r[2]}</small>}</span><b>{r[1]}</b></div><i><span style={{width:`${(r[1]/max)*100}%`}}/></i></div>)}</div>}
function MainStatCard({label,value,yesterday,language}:{label:string;value:number;yesterday:number;language:Language}){const delta=value-yesterday;return <Card className="compact-stat-card"><div><span>{tr(language,label)}</span><button aria-label="More options"><Icon name="dots" size={18}/></button></div><strong>{value}</strong><small className={delta>0?"up":delta<0?"down":"flat"}>{delta>0?"+":""}{delta} {tr(language,"vs yesterday")}</small></Card>}

function DashboardSection({title,system,running,language,onOpen,children}:{title:string;system:"A"|"B";running:number;language:Language;onOpen:()=>void;children:React.ReactNode}){return <section className="reference-section"><div className="section-row"><div><h2>{title} <small>{tr(language,"SYSTEM")} {system}</small></h2><span>{running} {tr(language,"running")}</span></div><Button secondary onClick={onOpen}>{tr(language,"Open workspace")} <Icon name="arrow" size={16}/></Button></div><div className="stats-row">{children}</div></section>}
function DashboardEmpty({language,onAction}:{language:Language;onAction:()=>void}){return <div className="reference-empty"><span><Icon name="spark" size={20}/></span><b>{tr(language,"No data yet")}</b><p>{tr(language,"Create content to see activity here.")}</p><Button secondary onClick={onAction}>{tr(language,"Create content")}</Button></div>}
function DashboardLoading(){return <div className="reference-loading"><div className="half"/><div className="half"/>{[1,2,3,4,5,6,7,8].map(x=><i key={x}/>) }<div className="half tall"/><div className="half tall"/><div className="full"/><div className="full tall"/></div>}

const topicTranslations:Record<Exclude<Language,"en">,Record<string,string>>={
  roman:{
    "Dashboard":"Dashboard","New Topic":"Naya Topic","Research Notes":"Research Notes","Posters":"Posters","Approvals":"Approvals","Live Status":"Live Status","Daily Report":"Daily Report","History":"History","Back to Main Dashboard":"Main Dashboard par wapas",
    "Topics dashboard":"Topics dashboard","Deep performance detail for topic research and poster publishing.":"Topic research aur poster publishing ki tafseeli performance.","Topics written":"Topics likhe","Researches done":"Research mukammal","Posters created":"Posters bane","Approved":"Manzoor hue","Uploaded":"Upload hue","vs yesterday":"kal se",
    "7-day activity":"7 din ki activity","Researches and posters completed":"Research aur mukammal Posters","Performance by topic":"Topic ke hisaab se performance","Topic":"Topic","Sources used":"Sources istemal hue","Status":"Status","Sources used today":"Aaj istemal hue sources","No topic activity yet":"Abhi koi Topic activity nahi","Start a topic to see research and publishing detail here.":"Research aur publishing detail dekhne ke liye Topic shuru karein.","Create first topic":"Pehla Topic banayein",
    "Where every Topics poster is right now, from research to publishing.":"Har Topics Poster abhi kahan hai, research se publishing tak.","Pipeline":"Pipeline","Queued":"Queue mein","Researching":"Research ho rahi hai","Writing script":"Script likh raha hai","Generating poster":"Poster ban raha hai","Review":"Review","Waiting approval":"Approval ka intezar","To Buffer":"Buffer ko","At Buffer":"Buffer par","Published today":"Aaj publish hue","Running now":"Abhi chal rahe","Failed today":"Aaj fail","Updated 2 seconds ago":"2 seconds pehle update",
    "Waiting for approval":"Approval ka intezar","Sending to Buffer":"Buffer ko bhej raha hai","At Buffer waiting for its time":"Buffer par waqt ka intezar","Paused":"Paused","Failed":"Fail","Nothing is waiting to start.":"Kuch shuru hone ka intezar nahi.","Nothing is being researched right now.":"Abhi koi research nahi ho rahi.","No scripts are being written.":"Koi script nahi likhi ja rahi.","No posters are being generated.":"Koi Poster nahi ban raha.","Nothing is waiting for approval.":"Kuch approval ke intezar mein nahi.","Nothing is being sent to Buffer.":"Kuch Buffer ko nahi ja raha.","Nothing is waiting at Buffer.":"Buffer par kuch intezar mein nahi.","Nothing is paused.":"Kuch paused nahi.","Nothing failed today.":"Aaj kuch fail nahi hua.","Pause":"Pause","Resume":"Resume","Stop":"Stop","Retry":"Dobara koshish","in this stage":"is stage mein","Target":"Target",
    "Topics Daily Report":"Topics Daily Report","A complete System B summary for the selected reporting period.":"Selected reporting period ki mukammal System B report.","Export report":"Report export karein","Reporting period":"Reporting period","Today":"Aaj","Yesterday":"Kal","Pick a date":"Date chunein","Topics researched":"Topics research hue","Failed":"Fail","Today's upload pace":"Aaj ki upload raftaar","Successful Topics uploads by hour":"Har ghante successful Topics uploads","By topic":"Topic ke hisaab se","Posters made":"Posters bane","By research source":"Research source ke hisaab se","Uploaded to":"Kahan upload hue","Target accounts grouped by platform":"Target accounts platform ke hisaab se","Account":"Account","Platform":"Platform","Uploads":"Uploads","No Topics report data":"Koi Topics report data nahi","Completed Topics activity will appear here.":"Mukammal Topics activity yahan nazar aayegi.",
    "Topics approvals":"Topics approvals","Posters created from topic research and waiting for your review.":"Topic research se bane Posters jo review ke muntazir hain.","Research notes":"Research notes","Script":"Script","Target account":"Target account","Reject":"Reject","Edit":"Edit","Approve":"Approve","No Topics posters waiting":"Koi Topics Poster intezar mein nahi","The Topics approval queue is clear.":"Topics approval queue khali hai.",
    "Research":"Research","What should we explore?":"Hum kis Topic ko explore karein?","Give your agent a topic. We’ll find the latest signals and organize them into useful notes.":"Agent ko Topic dein. Hum naye signals dhoond kar useful notes mein jama karein ge.","Start with a topic":"Topic se shuru karein","Be specific for better research results.":"Behtar research ke liye wazeh Topic dein.","Search / Start":"Search / Shuru","Searching…":"Talash jari hai…","Recent:":"Haal ke:","Research tip":"Research tip","Include an industry, audience, or timeframe to surface sharper insights.":"Behtar insights ke liye industry, audience ya timeframe shamil karein.",
    "Topic: AI agents in 2026":"Topic: 2026 mein AI agents","12 sources found across today and yesterday.":"Aaj aur kal mein 12 sources mile.","Create script & poster":"Script aur Poster banayein","Search notes":"Notes search karein","All sources":"Sab sources","News":"News","Industry":"Industry","notes":"notes",
    "Your content is ready":"Aap ka content tayyar hai","Review the script and poster before choosing where it should go.":"Account chunne se pehle script aur Poster review karein.","Sent for approval":"Approval ke liye bhej diya","Draft":"Draft","Poster preview":"Poster preview","Post script":"Post script","Generated from 12 research notes":"12 research notes se bana","Choose account to post to":"Post ke liye account chunein","Regenerate":"Dobara banayein","Approval sent":"Approval bhej di","Send for approval":"Approval ke liye bhejein",
    "Topic history":"Topic history","Every research run, draft and publishing outcome in one place.":"Har research, draft aur publishing result aik jagah.","Search topics":"Topics search karein","All statuses":"Sab status",
    "Categories":"Categories","Category":"Category","Category workspace":"Category workspace","All categories":"Sab categories","New category":"Nayi category","Category name":"Category ka naam","What goes here?":"Isme kya aayega?","e.g. Podcast":"misal: Podcast","Optional short description":"Chhota sa description (optional)","Colour":"Rang","Icon":"Icon","Create category":"Category banayein","Cancel":"Cancel","Close":"Band karein","Created":"Bani","Delete category":"Category delete karein","Open workspace":"Workspace kholein","No categories yet":"Abhi koi category nahi","Create first category":"Pehli category banayein","No description yet":"Abhi description nahi","Why categories?":"Categories kyun?","Topics workspace":"Topics workspace","posters":"posters","topics":"topics","waiting":"intezar","uploaded":"uploaded","verified references":"verified references","this category only":"sirf is category mein",
    "Keep every type of content in its own workspace so nothing gets mixed together.":"Har tarah ka content apne alag workspace mein rakhein taake kuch mix na ho.",
    "Give this category a clear name so you always know what belongs inside it.":"Category ko saaf naam dein taake hamesha pata rahe isme kya aata hai.",
    "Create your first category, like Podcast or Design, to keep its posters separate.":"Apni pehli category banayein, jaise Podcast ya Design, taake uske posters alag rahein.",
    "Each category gets its own dashboard, live status and daily report. Nothing mixes with another category.":"Har category ka apna dashboard, live status, approvals aur daily report hota hai. Kisi doosri category se kuch mix nahi hota.",
    "Everything inside this category only. Other categories stay separate.":"Sab kuch sirf isi category ka hai. Doosri categories alag rehti hain.",
    "View posters":"Posters dekhein","Only what is happening inside":"Sirf andar kya ho raha hai:","Other categories stay separate.":"Doosri categories alag rehti hain.","today":"aaj","items moving through":"items chal rahe hain","Research source timed out for":"Research source ka waqt khatam ho gaya:",
    "Every number below belongs to":"Neeche ka har number sirf","only.":"ka hai.","successful uploads by hour":"har ghante successful uploads","references used":"references use hue","target accounts grouped by platform":"target accounts platform ke hisaab se","total":"kul",
    "Create a category first, then its research and publishing detail appears here.":"Pehle category banayein, phir uska research aur publishing detail yahan nazar aayega.",
    "Category posters":"Category ke posters","Generated from":"Bana hua","only":"sirf","research notes in this category":"research notes is category ke","Posters you just created":"Abhi banaye gaye posters","generated inside this category":"isi category mein bane","Your instruction":"Aapki instruction","No instruction added.":"Koi instruction nahi likhi.",
    "Create a new topic":"Naya topic banayein","What is this poster about?":"Yeh poster kis baare mein hai?","One clear topic line. This becomes the poster headline.":"Aik saaf topic line. Yeh poster ka headline banta hai.","e.g. How podcast clips grow an audience":"misal: Podcast clips se audience kaise barhti hai",
    "Instructions for the agent":"Agent ke liye instructions","Describe the layout, the message, the style and anything it must avoid.":"Layout, message, style aur jo cheez bilkul nahi honi chahiye — sab likhein.","e.g. Big bold headline at the top, one short supporting line, mint background, rounded ring on the right, no people in the image, keep the bottom bar for the account name.":"misal: Upar bara bold headline, neeche aik chhoti line, mint background, daayen taraf gol ring, image mein koi insaan nahi, neeche account name ke liye bar.",
    "Layout":"Layout","Message":"Message","Style":"Style","Avoid":"Avoid","Poster style":"Poster style","Quick choices the agent will follow.":"Chand aasan choices jo agent follow karega.","Tone":"Tone","Size":"Size","Bold":"Bold","Calm":"Calm","Playful":"Playful","Premium":"Premium",
    "Live preview":"Live preview","Generate poster":"Poster banayein","Generating…":"Ban raha hai…","Poster generated":"Poster ban gaya","Create another":"Aik aur banayein","Open approvals":"Approvals kholein","It is saved in this category and waiting in Approvals.":"Yeh is category mein save ho gaya aur Approvals mein intezar kar raha hai.",
    "How the agent uses your instructions":"Agent aapki instructions kaise use karta hai","Topic becomes the poster headline.":"Topic poster ka headline banta hai.","Your instructions drive layout, message and style.":"Aapki instructions layout, message aur style chalati hain.","Tone, colour and size are applied on top.":"Tone, rang aur size uske upar apply hote hain.","Nothing from other categories is used.":"Doosri categories se kuch use nahi hota.",
    "Write the topic and tell the agent exactly how the poster should look. Everything stays inside this category.":"Topic likhein aur agent ko batayein poster kaisa dikhna chahiye. Sab kuch isi category ke andar rahega.",
    "Every poster below belongs to":"Neeche ka har poster sirf","Nothing from other categories appears here.":"Doosri categories ka kuch yahan nazar nahi aata.","Every research run, draft and publishing outcome of":"Har research, draft aur publishing result is category ka:","in one place.":"aik hi jagah.","Only posters made inside":"Sirf woh posters jo bane hain","appear here.":"yahan nazar aate hain.","approvals":"approvals","research notes":"research notes","sources found for this category only.":"sources sirf isi category ke mile.","topic history":"topic history"
  }
};
const ttr=(language:Language,text:string)=>language==="en"?text:(topicTranslations[language][text]||text);

function TopicOverview({ go,language }: { go: (p: Page,w?:Workspace) => void;language:Language }) {
  const empty=typeof window!=="undefined"&&new URLSearchParams(window.location.search).get("state")==="empty";
  const stats:[string,number,number,string][]=[["Topics written",12,9,"file"],["Researches done",10,8,"search"],["Posters created",8,6,"image"],["Approved",6,4,"check"],["Uploaded",4,3,"arrow"]];
  const topics=[["AI agents in 2026","12","2","Researching"],["Sustainable cities in 2026","9","1","Waiting approval"],["Workplace learning trends","15","2","Uploaded"],["Creator economy outlook","7","1","Approved"]];
  return <div className="topics-page topics-dashboard">
    <PageHeader eyebrow="System B · Topics only" title={ttr(language,"Topics dashboard")} text={ttr(language,"Deep performance detail for topic research and poster publishing.")} action={<Button icon="plus" onClick={() => go("categories","topics")}>{ttr(language,"New category")}</Button>} />
    {empty?<TopicEmpty language={language} onAction={()=>go("categories","topics")}/>:<>
      <div className="topics-stat-grid">{stats.map(([label,value,yesterday,icon])=><Card className="topics-stat" key={label}><span><Icon name={icon} size={18}/></span><small>{ttr(language,label)}</small><strong>{value}</strong><em>+{Number(value)-Number(yesterday)} {ttr(language,"vs yesterday")}</em></Card>)}</div>
      <div className="topics-dashboard-grid"><TopicsWeekChart language={language}/><Card className="topics-source-card"><div className="report-card-head"><div><h2>{ttr(language,"Sources used today")}</h2><p>38 verified references</p></div></div><SourceBars language={language} rows={[["Google News",14],["Industry publications",10],["Wikipedia",8],["Research journals",6]]}/></Card></div>
      <Card className="topics-table-card"><div className="report-card-head"><div><h2>{ttr(language,"Performance by topic")}</h2><p>Monday, March 2, 2026 · System B only</p></div><button className="text-btn" onClick={()=>go("history")}>{ttr(language,"History")} <Icon name="arrow" size={14}/></button></div><div className="topics-table"><div className="topics-table-head"><span>{ttr(language,"Topic")}</span><span>{ttr(language,"Sources used")}</span><span>{ttr(language,"Posters")}</span><span>{ttr(language,"Status")}</span></div>{topics.map(r=><button onClick={()=>go("history")} key={r[0]}><b>{r[0]}</b><span>{r[1]}</span><span>{r[2]}</span><Status tone={r[3]==="Waiting approval"?"amber":r[3]==="Researching"?"blue":"green"}>{ttr(language,r[3])}</Status></button>)}</div></Card>
    </>}
  </div>;
}
function TopicEmpty({language,onAction}:{language:Language;onAction:()=>void}){return <Card className="topics-empty"><span><Icon name="spark" size={22}/></span><h2>{ttr(language,"No topic activity yet")}</h2><p>{ttr(language,"Create a category first, then its research and publishing detail appears here.")}</p><Button icon="plus" onClick={onAction}>{ttr(language,"Create first category")}</Button></Card>}
function TopicsWeekChart({language,seed=0}:{language:Language;seed?:number}){const research=[4,6,5,8,7,10,9].map((v,i)=>Math.max(0,v+((seed+i)%4)-1)),posters=[3,4,4,6,5,8,7].map((v,i)=>Math.max(0,v+((seed+i*2)%3)-1));return <Card className="topics-week-card"><div className="report-card-head"><div><h2>{ttr(language,"7-day activity")}</h2><p>{ttr(language,"Researches and posters completed")}</p></div><div className="topics-chart-legend"><span><i/>Research</span><span><i/>Posters</span></div></div><div className="topics-week-chart">{research.map((v,i)=><div key={i}><div><i style={{height:`${v*9}%`}}/><i style={{height:`${posters[i]*9}%`}}/></div><span>{["Tue","Wed","Thu","Fri","Sat","Sun","Mon"][i]}</span></div>)}</div></Card>}

const notes=[
  { day: "Today", source: "TechCrunch", title: "AI agents move into everyday team operations", date: "May 26 · 09:40", text: "Companies are beginning to delegate multi-step knowledge work to agents, with human checkpoints becoming the dominant operational pattern.", tag: "Industry" },
  { day: "Today", source: "MIT Technology Review", title: "The quiet infrastructure behind reliable AI agents", date: "May 26 · 08:12", text: "Reliability now depends less on model size and more on the systems that verify, retry and constrain agent behaviour.", tag: "Research" },
  { day: "Yesterday", source: "Harvard Business Review", title: "The new rules for human–AI collaboration", date: "May 25 · 17:30", text: "Teams seeing the strongest gains treat AI as a collaborator and redesign roles instead of automating single tasks.", tag: "Research" },
  { day: "Yesterday", source: "The Verge", title: "Creative software enters its agentic era", date: "May 25 · 16:05", text: "A new generation of creative tools can now plan, draft and revise entire projects while keeping creators in the loop.", tag: "News" },
];

function ResearchNotes({ go,language,category,onBack }: { go: (p: Page,w?:Workspace) => void;language:Language;category?:Category|null;onBack:()=>void }) {
  const [query, setQuery] = useState("");
  return <>
    {category&&<CategoryBanner category={category} language={language} onBack={onBack}/>}
    <PageHeader eyebrow={category?`${category.name} · ${ttr(language,"Research notes")}`:ttr(language,"Topic: AI agents in 2026")} title={category?`${category.name} ${ttr(language,"research notes")}`:ttr(language,"Research notes")} text={category?`${categoryProfile(category).sources} ${ttr(language,"sources found for this category only.")}`:ttr(language,"12 sources found across today and yesterday.")} action={<Button onClick={() => go("posters")}>{ttr(language,"Create script & poster")}</Button>} />
    <div className="filterbar"><div className="searchbox"><Icon name="search" size={16} /><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={ttr(language,"Search notes")} /></div><button className="filter active">{ttr(language,"All sources")}</button><button className="filter">{ttr(language,"Research")}</button><button className="filter">{ttr(language,"News")}</button><button className="filter">{ttr(language,"Industry")}</button></div>
    {["Today", "Yesterday"].map(day => <div className="notes-group" key={day}><div className="group-title"><h2>{ttr(language,day)}</h2><span>{day === "Today" ? "8" : "4"} {ttr(language,"notes")}</span></div>
      <div className="note-grid">{notes.filter(n => n.day === day && `${n.title} ${n.text}`.toLowerCase().includes(query.toLowerCase())).map(n => <Card key={n.title} className="note-card"><div className="note-meta"><Status tone="blue">{n.tag}</Status><button><Icon name="dots" /></button></div><h3>{n.title}</h3><p>{n.text}</p><div className="note-source"><span className="source-logo"><ServiceIcon src={newspaperIcon}/></span><div><b>{n.source}</b><small>{n.date}</small></div><button title="Open source"><Icon name="link" size={16} /></button></div></Card>)}</div>
    </div>)}
  </>;
}

function Posters({language,category,onBack}:{language:Language;category?:Category|null;onBack:()=>void}) {
  const [variant, setVariant] = useState(0);
  const [sent, setSent] = useState(false);
  return <>
    {category&&<CategoryBanner category={category} language={language} onBack={onBack}/>}
    <PageHeader eyebrow={category?`${category.name} · ${ttr(language,"Posters")}`:ttr(language,"Topic: AI agents in 2026")} title={category?`${category.name} ${ttr(language,"posters")}`:ttr(language,"Your content is ready")} text={category?`${ttr(language,"Every poster below belongs to")} ${category.name}. ${ttr(language,"Nothing from other categories appears here.")}`:ttr(language,"Review the script and poster before choosing where it should go.")} action={<Status tone={sent ? "green" : "amber"}>{ttr(language,sent ? "Sent for approval" : "Draft")}</Status>} />
    <div className="poster-layout">
      <div className="poster-preview-wrap"><div className="preview-label"><span>{ttr(language,"Poster preview")}</span><span>1080 × 1350</span></div><PosterArt variant={variant} /><div className="poster-dots"><i className="active" /><i /><i /></div></div>
      <div className="poster-side">
        <Card><div className="section-head"><div><h2>{ttr(language,"Post script")}</h2><p>{category?`${ttr(language,"Generated from")} ${categoryProfile(category).researched} ${ttr(language,"research notes in this category")}`:ttr(language,"Generated from 12 research notes")}</p></div><button className="icon-button"><Icon name="dots" /></button></div>
          <div className="script-box">{category?<><p><b>{category.name} is moving faster than most teams can follow — and this is where it matters.</b></p><p>Everything in this poster comes from research kept inside the {category.name} category.</p><p>Here are the shifts worth watching next — and why they change the way {category.name} gets talked about.</p><p className="hashtags">#{category.name.replace(/[^a-zA-Z0-9]/g,"")} #AutoPosting #Content</p></>:<><p><b>AI isn’t waiting for the future. It’s already changing the way teams work.</b></p><p>The biggest shift? We’re moving from tools we operate to collaborators we direct.</p><p>Here are 5 changes every modern team should be ready for — and why human judgment matters more than ever.</p><p className="hashtags">#AIAgents #FutureOfWork #Innovation</p></>}</div>
        </Card>
        <Card><h3>{ttr(language,"Choose account to post to")}</h3><div className="account-select"><PlatformMark id="linkedin" /><div><b>{category?categoryProfile(category).accounts[0][1]:"Northstar Studio"}</b><small>LinkedIn · {category?`${ttr(language,"only")} ${category.name}`:"18.4K followers"}</small></div><span>⌄</span></div></Card>
        <div className="action-stack"><Button secondary onClick={() => setVariant((variant + 1) % 2)} icon="spark">{ttr(language,"Regenerate")}</Button><Button onClick={() => setSent(true)} icon="check">{ttr(language,sent ? "Approval sent" : "Send for approval")}</Button></div>
      </div>
    </div>
  </>;
}

function History({go,language,category,onBack}:{go:(p:Page,w?:Workspace)=>void;language:Language;category?:Category|null;onBack:()=>void}) {
  const rows = [
    ["AI agents in 2026", "12 sources", "LinkedIn", "Awaiting approval", "May 26"],
    ["Future of remote work", "9 sources", "Instagram", "Posted", "May 25"],
    ["Sustainable technology", "15 sources", "Facebook", "Posted", "May 24"],
    ["Creator economy trends", "7 sources", "TikTok", "Rejected", "May 22"],
  ];
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const scoped = category
    ? categoryProfile(category).topics.map(([title, sources, , state], i) => [
        title,
        `${sources} sources`,
        ["LinkedIn", "Instagram", "Facebook", "TikTok", "LinkedIn", "Instagram"][i % 6],
        state === "Waiting approval" ? "Awaiting approval" : state === "Uploaded" ? "Posted" : state,
        "May 26",
      ])
    : rows;
  const statuses = [...new Set(scoped.map(row => row[3]))];
  const needle = query.trim().toLowerCase();
  const results = scoped.filter(([title, , platform, state]) =>
    (!filter || state === filter) && [title, platform].some(value => value.toLowerCase().includes(needle))
  );
  const tones: Record<string, "green" | "red" | "amber" | "gray" | "blue"> = {
    Posted: "green", Approved: "green", Rejected: "red", "Awaiting approval": "amber",
    Paused: "gray", Queued: "gray",
  };
  const translate = (text: string) => ttr(language, text);
  return <>
    {category && <CategoryBanner category={category} language={language} onBack={onBack} />}
    <div className="topic-history">
      <PageHeader
        eyebrow={category ? `${category.name} · ${translate("History")}` : undefined}
        title={category ? `${category.name} ${translate("topic history")}` : translate("Topic history")}
        text={category ? `${translate("Every research run, draft and publishing outcome of")} ${category.name} ${translate("in one place.")}` : translate("Every research run, draft and publishing outcome in one place.")}
        action={<Button icon="plus" onClick={() => go("categories", "topics")}>{translate("New category")}</Button>}
      />
      <Card className="history-card">
        <div className="history-controls">
          <label className="history-search">
            <Icon name="search" size={17} />
            <input type="search" aria-label={translate("Search topics")} placeholder={translate("Search topics")}
              value={query} onChange={event => setQuery(event.target.value)} />
          </label>
          <select aria-label={translate("Status")} value={filter} onChange={event => setFilter(event.target.value)}>
            <option value="">{translate("All statuses")}</option>
            {statuses.map(state => <option value={state} key={state}>{translate(state)}</option>)}
          </select>
        </div>
        <div className={category ? "history-results category-scroll" : "history-results"}
          tabIndex={category ? 0 : undefined} role={category ? "region" : undefined}
          aria-label={category ? `${category.name} ${translate("topic history")}` : undefined}>
          <div className="history-columns" aria-hidden="true">
            <span>{translate("Topic")}</span><span>{translate("Platform")}</span>
            <span>{translate("Status")}</span><span>{translate("Date")}</span>
          </div>
          <ul aria-label={translate("Topic history")}>
            {results.map(([title, sources, platform, state, date]) => (
              <li className="history-entry" key={title}>
                <div className="history-topic"><strong>{title}</strong><small>{sources}</small></div>
                <span className="history-platform">
                  <PlatformMark id={platform.toLowerCase() as keyof typeof platforms} />{platform}
                </span>
                <Status tone={tones[state] ?? "blue"}>{translate(state)}</Status>
                <span className="history-date">{date}</span>
              </li>
            ))}
          </ul>
        </div>
        {!results.length && <div className="history-empty" role="status">
          <p>{language === "roman" ? "Koi topic nahi mila." : "No matching topics."}</p>
          <button onClick={() => {setFilter(""); setQuery("")}}>
            {language === "roman" ? "Filters hatayein" : "Clear filters"}
          </button>
        </div>}
      </Card>
    </div>
  </>;
}

const channelTranslations:Record<Exclude<Language,"en">,Record<string,string>>={
  roman:{
    "Dashboard":"Dashboard","Analysis":"Analysis","Approvals":"Approvals","Live Status":"Live Status","Daily Report":"Daily Report","Back to Main Dashboard":"Main Dashboard par wapas",
    "Channels dashboard":"Channels dashboard","Deep performance detail for watched profiles, analysis, and poster publishing.":"Watched profiles, analysis aur Poster publishing ki tafseeli performance.","Posts picked up":"Posts mile","Analyzed":"Analysis hua","Posters created":"Posters bane","Approved":"Manzoor hue","Uploaded":"Upload hue","vs yesterday":"kal se","7-day activity":"7 din ki activity","Picked-up posts and posters created":"Mile hue posts aur bane hue Posters",
    "Platform performance":"Platform performance","Profiles":"Profiles","Picked up":"Mile","Posters":"Posters","Open":"Kholein","Performance by profile / ID":"Profile / ID ke hisaab se performance","Platform-specific records for March 2, 2026":"2 March 2026 ke platform-specific records","Platform":"Platform","Profile / ID":"Profile / ID","No Channel activity yet":"Abhi koi Channel activity nahi","Add a watched profile to begin collecting Channel activity.":"Channel activity shuru karne ke liye watched profile add karein.","Open LinkedIn":"LinkedIn kholein",
    "Where every Channel poster is right now, with platforms kept separate.":"Har Channel Poster abhi kahan hai, tamam platforms alag hain.","All":"Sab","Pipeline":"Pipeline","Watching":"Watching","New post found":"Nayi post mili","Saving details":"Details save ho rahi hain","Creating poster":"Poster ban raha hai","Waiting approval":"Approval ka intezar","To Buffer":"Buffer ko","At Buffer":"Buffer par","Published today":"Aaj publish hue","Watching profiles":"Profiles watch ho rahe hain","Waiting for approval":"Approval ka intezar","Sending to Buffer":"Buffer ko bhej raha hai","At Buffer waiting for its time":"Buffer par waqt ka intezar","Paused":"Paused","Failed":"Fail","Retry":"Dobara koshish","Updated 2 seconds ago":"2 seconds pehle update","Running now":"Abhi chal rahe","Failed today":"Aaj fail",
    "Channels Daily Report":"Channels Daily Report","A complete System A summary with every platform kept separate.":"Mukammal System A report jahan har platform alag hai.","Reporting period":"Reporting period","Today":"Aaj","Yesterday":"Kal","Pick a date":"Date chunein","Export report":"Report export karein","Today's upload pace":"Aaj ki upload raftaar","Successful Channel uploads by hour":"Har ghante successful Channel uploads","By platform":"Platform ke hisaab se","By source profile / ID":"Source profile / ID ke hisaab se","Uploaded to":"Kahan upload hue","Target accounts grouped by platform":"Target accounts platform ke hisaab se","Failed":"Fail","No Channels report data":"Koi Channels report data nahi","Completed Channel activity will appear here.":"Mukammal Channel activity yahan nazar aayegi.",
    "Channels approvals":"Channels approvals","Picked-up posts and their new posters waiting for review.":"Mile hue posts aur un ke naye Posters jo review ke muntazir hain.","Original picked-up post":"Asal mila hua post","New poster":"Naya Poster","Source profile":"Source profile","Target account":"Target account","Reject":"Reject","Edit":"Edit","Approve":"Approve","No Channel posters waiting":"Koi Channel Poster intezar mein nahi","The Channels approval queue is clear.":"Channels approval queue khali hai.","Manage accounts in Buffer settings":"Accounts Buffer settings mein manage karein",
    "monitoring":"monitoring","Scanning live":"Live scan jari","Add a competitor profile":"Competitor profile add karein","Paste a public profile URL. This profile stays in this platform workspace.":"Public profile URL paste karein. Yeh profile isi platform workspace mein rahe gi.","Add profile":"Profile add karein","Watched profiles":"Watched profiles","Platform only":"Sirf yeh platform","New posts captured":"Naye posts mile","since your last visit":"aap ke aakhri visit ke baad","View all":"Sab dekhein",
    "Post analysis":"Post analysis","Captured today at 10:42 AM. Analysis and generated content are saved together.":"Aaj 10:42 AM par mila. Analysis aur bana hua content saath save hain.","Analysis complete":"Analysis mukammal","Original post":"Asal post","Extracted intelligence":"Nikala hua analysis","Saved analysis details":"Save ki hui analysis details","AI analysis":"AI analysis","Extracted text":"Nikala hua text","Tagline":"Tagline","Main subject":"Asal subject","Design & layout":"Design aur layout","Colors":"Colors","Generated poster":"Bana hua Poster","Original concept based on analysis":"Analysis par mabni naya concept","Regenerate":"Dobara banayein","Send for approval":"Approval ke liye bhejein",
    "Account categories":"Account categories","Channels workspace":"Channels workspace","Channel category":"Channel category","New category":"Nayi category","Category name":"Category ka naam","What goes here?":"Isme kya aayega?","e.g. Growth accounts":"misal: Growth accounts","Optional short description":"Chhota sa description (optional)","Platforms":"Platforms","Colour":"Rang","Icon":"Icon","Create category":"Category banayein","Cancel":"Cancel","Close":"Band karein","Created":"Bani","Delete category":"Category delete karein","Open workspace":"Workspace kholein","All channel categories":"Sab channel categories","No categories yet":"Abhi koi category nahi","Create first category":"Pehli category banayein","No description yet":"Abhi description nahi","Why categories?":"Categories kyun?","picked up":"picked up","posters":"posters","waiting":"intezar","uploaded":"uploaded","total":"kul","Uploads":"Uploads","approvals":"approvals","only.":"ka hai.","appear here.":"yahan nazar aate hain.","this category only":"sirf isi category mein",
    "Keep every group of accounts in its own workspace so platforms and profiles never mix.":"Har accounts ke group ko apne alag workspace mein rakhein taake platforms aur profiles kabhi mix na hon.",
    "Name this group of accounts and pick which platforms belong to it.":"Is accounts ke group ka naam dein aur batayein kaun se platforms isme aate hain.",
    "Create your first category, like Growth accounts, to keep its platforms separate.":"Apni pehli category banayein, jaise Growth accounts, taake uske platforms alag rahein.",
    "Each category gets its own dashboard, live status and daily report. Profiles from one category never appear in another.":"Har category ka apna dashboard, live status, approvals aur daily report hota hai. Aik category ke profiles doosri mein kabhi nazar nahi aate.",
    "Only the accounts and profiles inside this category. Other categories stay separate.":"Sirf isi category ke accounts aur profiles. Doosri categories alag rehti hain.",
    "Profiles and posts for this category only, on":"Profiles aur posts sirf isi category ke, platform:",
    "Analysis and generated poster for this category only.":"Analysis aur bana hua poster sirf isi category ka.",
    "Only Channel posters made inside":"Sirf woh Channel posters jo bane hain","Accounts & links":"Accounts aur links","Paste any LinkedIn, Facebook, Instagram or TikTok link. We read the ID from it and pick up every new poster uploaded on that ID.":"Koi bhi LinkedIn, Facebook, Instagram ya TikTok link paste karein. Hum us se ID parh lete hain aur us ID par upload hone wala har naya poster utha lete hain.","Add a link":"Link add karein","A profile, a page, a channel or a single post link — all four platforms work here.":"Profile, page, channel ya kisi aik post ka link — chaaron platforms yahan chalte hain.","The ID is read from the link automatically, so nobody has to choose a platform by hand.":"ID khud link se parh li jati hai, kisi ko platform haath se chunna nahi parta.","Linked IDs":"Linked IDs","accounts linked here":"accounts yahan linked hain","No links yet":"Abhi koi link nahi","Paste a link above to start watching it.":"Watch karne ke liye upar link paste karein.","Paste a link first.":"Pehle link paste karein.","Only LinkedIn, Facebook, Instagram and TikTok links work here.":"Yahan sirf LinkedIn, Facebook, Instagram aur TikTok links chalte hain.","is already linked.":"pehle se linked hai.","Poster category":"Poster ki category","Select category":"Category chunein","Choose one category":"Ek category chunein","Turn on a category first, so this link knows where its posters go.":"Pehle kisi category ka toggle on karein taake is link ko pata ho ke uske posters kahan jayenge.","Posters from this link will go into":"Is link ke posters yahan jayenge:","No categories yet. Create one in Channels → Categories first.":"Abhi koi category nahi. Pehle Channels → Categories mein aik banayein.","Links in this category":"Is category ke links","links":"links","No links in this category yet. Add one from Channels → Accounts & links and turn this category on.":"Is category mein abhi koi link nahi. Channels → Accounts & links se aik add karein aur yeh category on karein.","Reading the post…":"Post parha ja raha hai…","Poster picked up from this link":"Is link se poster utha liya gaya","This post has no caption.":"Is post par koi caption nahi.","Likes":"Likes","Comments":"Comments","Plays":"Plays","Open the original post":"Asal post kholein","The post was added, but this platform needs a connection before its poster can be read.":"Post add ho gayi, lekin is platform ka poster parhne se pehle connection chahiye.","Could not read this link.":"Yeh link parha nahi ja saka.","Could not reach the server. Try again.":"Server tak nahi pohanch sake. Dobara koshish karein.","likes":"likes","comments":"comments","plays":"plays","Remove link":"Link hataayein","Linked ID":"Linked ID","Analyze latest post":"Nayi post analyze karein","Followers":"Followers","Added":"Add hui","Checks":"Check","every 15 minutes":"har 15 minute","New posters detected from this ID":"Is ID se mile naye posters","Every new poster uploaded on this ID is picked up automatically and lands here.":"Is ID par upload hone wala har naya poster khud uth liya jata hai aur yahan aa jata hai.","Analyze":"Analyze","This link stays inside this workspace. New posters from its ID are picked up without asking again.":"Yeh link isi workspace mein rehta hai. Iski ID ke naye posters dobara poochhe baghair uth liye jate hain.","Select a linked ID":"Koi linked ID chunein","Open any linked account to see its ID, its full data, and every new poster picked up from it.":"Kisi bhi linked account ko kholein: uski ID, uska poora data aur us se mile har naye poster nazar aayenge.","Waiting":"Intezar","Only what is happening inside":"Sirf andar kya ho raha hai:","Every number below belongs to":"Neeche ka har number sirf"
  }
};
const ctr=(language:Language,text:string)=>language==="en"?text:(channelTranslations[language][text]||text);

function ChannelOverview({
  data,
  language,
  onOpenAccounts,
}: {
  data: ChannelData;
  language: Language;
  onOpenAccounts: (f: keyof typeof platforms | "All", id?: string) => void;
}) {
  const empty = !data.links.length && !data.posts.length;
  const totals = data.count(data.posts);
  const today = data.count(data.posts, data.today);
  const stats = [
    ["Posts picked up", totals.picked, today.picked, "channel"],
    ["Analyzed", totals.analyzed, today.analyzed, "search"],
    ["Posters created", totals.posters, today.posters, "image"],
    ["Approved", totals.approved, today.approved, "check"],
    ["Uploaded", "—", null, "arrow"],
  ] as const;
  return (
    <div className="channels-page channels-dashboard">
      <PageHeader
        eyebrow="System A · Channels only"
        title={ctr(language, "Channels dashboard")}
        text={ctr(
          language,
          "Deep performance detail for watched profiles, analysis, and poster publishing.",
        )}
        action={
          <Button
            icon="plus"
            onClick={() => {
              onOpenAccounts("All");
            }}
          >
            {ctr(language, "Add a link")}
          </Button>
        }
      />
      {empty ? (
        <ChannelsEmpty
          language={language}
          onAction={() => {
            onOpenAccounts("All");
          }}
        />
      ) : (
        <>
          <div className="topics-stat-grid channels-stat-grid">
            {stats.map(([label, value, n, icon]) => (
              <Card className="topics-stat" key={label}>
                <span>
                  <Icon name={icon} size={18} />
                </span>
                <small>{ctr(language, label)}</small>
                <strong>{value}</strong>
                <em>{n === null ? "No publishing data" : n + " today"}</em>
              </Card>
            ))}
          </div>
          <ChannelWeekChart language={language} data={data} />
          <div className="channels-platform-grid">
            {(Object.keys(platforms) as (keyof typeof platforms)[]).map((id) => {
              const m = data.count(data.posts.filter((p) => p.platform === id));
              const d = [m.picked, m.analyzed, m.posters, "\u2014"];
              return (
                <button
                  className="channel-platform-block"
                  key={id}
                  onClick={() => {
                    onOpenAccounts(id);
                  }}
                >
                  <div>
                    <PlatformMark id={id} />
                    <span>
                      <b>{platforms[id].name}</b>
                      <small>
                        {data.links.filter((l) => l.platform === id).length}{" "}
                        {ctr(language, "Profiles")}
                      </small>
                    </span>
                  </div>
                  <dl>
                    <div>
                      <dt>{ctr(language, "Picked up")}</dt>
                      <dd>{d[0]}</dd>
                    </div>
                    <div>
                      <dt>{ctr(language, "Analyzed")}</dt>
                      <dd>{d[1]}</dd>
                    </div>
                    <div>
                      <dt>{ctr(language, "Posters")}</dt>
                      <dd>{d[2]}</dd>
                    </div>
                    <div>
                      <dt>{ctr(language, "Uploaded")}</dt>
                      <dd>{d[3]}</dd>
                    </div>
                  </dl>
                  <span className="open-link">
                    {ctr(language, "Open")} {platforms[id].name} <Icon name="arrow" size={15} />
                  </span>
                </button>
              );
            })}
          </div>
          <Card className="channels-profile-card">
            <div className="report-card-head">
              <div>
                <h2>{ctr(language, "Performance by profile / ID")}</h2>
                <p>All recorded picks for currently linked sources</p>
              </div>
            </div>
            <div className="channels-profile-table">
              <div>
                {[
                  "Platform",
                  "Profile / ID",
                  "Picked up",
                  "Analyzed",
                  "Posters created",
                  "Approved",
                ].map((label) => (
                  <span key={label}>{ctr(language, label)}</span>
                ))}
              </div>
              {data.links.map((l) => {
                const p = data.profile(l);
                return (
                  <button key={l.id} onClick={() => onOpenAccounts(l.platform, l.id)}>
                    <span>{platforms[l.platform].name}</span>
                    <b>{l.handle}</b>
                    {[p.picked, p.analyzed, p.posters, p.approved].map((x, i) => (
                      <span key={i}>{x}</span>
                    ))}
                  </button>
                );
              })}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
function ChannelsEmpty({ language, onAction }: { language: Language; onAction: () => void }) {
  return (
    <Card className="topics-empty">
      <span>
        <Icon name="channel" size={22} />
      </span>
      <h2>{ctr(language, "No Channel activity yet")}</h2>
      <p>{ctr(language, "Add a watched profile to begin collecting Channel activity.")}</p>
      <Button icon="plus" onClick={onAction}>
        {ctr(language, "Add a link")}
      </Button>
    </Card>
  );
}
function ChannelWeekChart({ language, data }: { language: Language; data: ChannelData }) {
  const days = Array.from({ length: 7 }, (_, i) => shiftDay(data.today, i - 6));
  const points = days.map((d) => data.count(data.posts, d));
  const max = Math.max(1, ...points.flatMap((x) => [x.picked, x.posters]));
  return (
    <Card className="channels-week-card">
      <div className="report-card-head">
        <div>
          <h2>{ctr(language, "7-day activity")}</h2>
          <p>{ctr(language, "Picked-up posts and posters created")} · PKT</p>
        </div>
        <div className="topics-chart-legend">
          <span>
            <i />
            {ctr(language, "Picked up")}
          </span>
          <span>
            <i />
            {ctr(language, "Posters")}
          </span>
        </div>
      </div>
      <div className="topics-week-chart">
        {points.map((v, i) => (
          <div
            key={days[i]}
            title={days[i] + " · " + v.picked + " picked · " + v.posters + " created"}
          >
            <div>
              {[v.picked, v.posters].map((n, j) => (
                <i key={j} style={{ height: (90 * n) / max + "%", minHeight: 0 }} />
              ))}
            </div>
            <span>
              {new Date(days[i] + "T12:00Z").toLocaleDateString("en-US", {
                weekday: "short",
                timeZone: "Asia/Karachi",
              })}
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}

/* ---------- Accounts & links: one page that replaces four platform pages ---------- */

type PostPreview = {
  url: string;
  handle: string;
  authorName: string;
  authorAvatar: string;
  caption: string;
  posterUrl: string;
  postedAt: string;
  durationSeconds: number;
  stats: { likes: number; comments: number; shares: number; plays: number };
  source: string;
  fetchedAt: string;
};

export type LinkedAccount = {
  id: string;
  url: string;
  platform: keyof typeof platforms;
  handle: string;
  categoryId: string | null;
  addedAt: string;
  preview?: PostPreview | null;
};

function normalizeChannelUrl(value: string) {
  try {
    const url = new URL(
      /^https?:\/\//i.test(value.trim()) ? value.trim() : "https://" + value.trim(),
    );
    if (url.username || url.password || url.port || url.pathname === "/") return "";
    url.protocol = "https:";
    url.hash = "";
    return url.href;
  } catch {
    return "";
  }
}
function detectLinkPlatform(value: string): keyof typeof platforms | null {
  const url = normalizeChannelUrl(value);
  if (!url) return null;
  const host = new URL(url).hostname;
  const domains = {
    linkedin: ["linkedin.com"],
    facebook: ["facebook.com", "fb.com", "fb.me"],
    instagram: ["instagram.com", "instagr.am"],
    tiktok: ["tiktok.com"],
  };
  return (
    (Object.keys(domains) as (keyof typeof platforms)[]).find((id) =>
      domains[id].some((d) => host === d || host.endsWith("." + d)),
    ) || null
  );
}

function readLink(url: string): { platform: keyof typeof platforms; handle: string } | null {
  const platform = detectLinkPlatform(url);
  if (!platform) return null;
  const clean = url.trim().replace(/^https?:\/\//i, "").replace(/^www\./i, "").split(/[?#]/)[0].replace(/\/+$/, "");
  const segs = clean.split("/").filter(Boolean).slice(1);
  const skip = ["p", "reel", "reels", "posts", "post", "videos", "video", "watch", "photos", "share", "tv"];
  let handle = "";
  if (platform === "linkedin") {
    const at = segs.findIndex(s => ["in", "company", "school", "showcase"].includes(s.toLowerCase()));
    if (at >= 0 && segs[at + 1]) handle = segs[at + 1];
    else if (segs[0] === "posts" && segs[1]) handle = segs[1].split("_")[0];
  }
  if (!handle) {
    const rest = segs.filter(s => !skip.includes(s.toLowerCase()) && !/^\d+$/.test(s));
    handle = rest.length ? rest[rest.length - 1] : (segs[segs.length - 1] || "");
  }
  if (!handle) handle = platforms[platform].name.toLowerCase();
  if ((platform === "instagram" || platform === "tiktok") && !handle.startsWith("@")) handle = `@${handle}`;
  return { platform, handle };
}



/* ---------------------------------------------------------------- */
/* Real picked-up posts (server-backed)                              */
/* ---------------------------------------------------------------- */

export type PickedPost = {
  id: string; linkId: string; categoryId: string | null; platform: string; handle: string;
  authorName: string; caption: string; posterUrl: string; postUrl: string;
  postedAt: string; pickedAt: string;
  stats: { likes: number; comments: number; shares: number; plays: number };
  source: string;
};

export type CollectStatus = {
  failures?:{linkId:string;platform:string;at:string}[];
  checkedAt?:Record<string,string>;
  activeId?:string; checkedIds?:string[];
  running: boolean; lastCheckedAt: string; nextCheckAt: string;
  done: number; total: number; errors: { linkId: string; message: string }[];
};

export type { EditRule } from "../server/editRules";

const emptyStatus: CollectStatus = { running: false, lastCheckedAt: "", nextCheckAt: "", done: 0, total: 0, errors: [] };

/**
 * Registers the saved links with the server and returns every post it has
 * actually picked, so the category pages show real numbers.
 */
function usePickedPosts(links: LinkedAccount[], cricketLive=false,workspaceLive=false) {
  const [posts, setPosts] = useState<PickedPost[]>([]);
  const [status, setStatus] = useState<CollectStatus>(emptyStatus);
  const [picksReady,markPicksReady]=useState(false);
  const [pickError,setPickError]=useState(false);
  const [checking, setChecking] = useState(false);
  const signature = links.map(l => `${l.id}:${l.url}:${l.categoryId}`).sort().join("|");

  useEffect(() => {
    let alive = true;
    const body = JSON.stringify({ links: links.map(l => ({ id: l.id, url: l.url, platform: l.platform, categoryId: l.categoryId, handle: l.handle })) });
    setChecking(true);
    fetch("/api/picked", { method: "POST", headers: { "content-type": "application/json" }, body })
      .then(r => r.json())
      .then(d => { if (!alive)return; if(!d.ok)throw Error(); markPicksReady(true);setPickError(false); setStatus(d.status || emptyStatus); setPosts(d.posts || []); })
      .catch(() => {if(alive)setPickError(true)})
      .finally(() => { if (alive) setChecking(false); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  // While a pass is running, refresh so picked posts appear as they arrive.
  useEffect(() => {
    let alive=true;
    let timer:number;
    const poll=async()=>{
      try{
        let d=await (await fetch("/api/picked")).json();
        if(!d.ok)throw Error();
        // A Vite restart clears the server's in-memory watch list.
        if(alive && links.length && !d.status?.total && !d.status?.running){
          const watched=links.map(({id,url,platform,categoryId,handle})=>({id,url,platform,categoryId,handle}))
          d=await (await fetch("/api/picked",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({links:watched})})).json()
          if(!d.ok)throw Error()
        }
        if(alive){markPicksReady(true);setPickError(false);setStatus(d.status||emptyStatus);setPosts(d.posts||[])}
      }catch{if(alive)setPickError(true)}
      if(alive)timer=window.setTimeout(poll,(cricketLive||workspaceLive)?2000:status.running?3000:12000);
    };
    timer=window.setTimeout(poll,(cricketLive||workspaceLive)?2000:status.running?3000:12000);
    return ()=>{alive=false;clearTimeout(timer)};
  },[status.running,signature,cricketLive,workspaceLive]);

  const checkNow = () => {
    setChecking(true);
    fetch("/api/picked", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: cricketLive?"check-cricket":"check" }) })
      .then(r => r.json())
      .then(d => { if (!d.ok) throw Error(); markPicksReady(true);setPickError(false); setStatus(d.status || emptyStatus); setPosts(d.posts || []); })
      .catch(() => setPickError(true))
      .finally(() => setChecking(false));
  };

  return { picksReady,posts, status, checking, checkNow,pickError };
}

/** Counts the work the user has actually done on the picked posts. */
function useWorkCounts() {
  const read = (key: string): string[] => { try { const raw = localStorage.getItem(key); return raw ? (JSON.parse(raw) as string[]) : []; } catch { return []; } };
  const [analyzed, setAnalyzed] = useState<string[]>(() => read("apa-analyzed"));
  const [posters, setPosters] = useState<string[]>(() => read("apa-posters"));
  useEffect(() => { try { localStorage.setItem("apa-analyzed", JSON.stringify(analyzed)); } catch { /* storage may be blocked */ } }, [analyzed]);
  useEffect(() => { try { localStorage.setItem("apa-posters", JSON.stringify(posters)); } catch { /* storage may be blocked */ } }, [posters]);
  return { analyzed, posters, setAnalyzed, setPosters };
}

function shortCount(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return String(value);
}

function timeAgo(iso: string): string {
  if (!iso) return "";
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const mins = Math.max(0, Math.round((Date.now() - then) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hr ago`;
  return `${Math.round(hours / 24)} d ago`;
}

function ChannelAccounts({
  language,
  category,
  accounts,
  categories,
  focus,
  onBack,
  onAdd,
  onRemove,
  data,
  initialId,
}: {
  data: ChannelData;
  initialId: string | null;
  language: Language;
  category?: ChannelCategory | null;
  accounts: LinkedAccount[];
  categories: ChannelCategory[];
  focus: keyof typeof platforms | "All";
  onBack: () => void;
  onAdd: (a: LinkedAccount) => void;
  onRemove: (id: string) => void;
}) {
  const mine = category ? accounts.filter((a) => a.categoryId === category.id) : accounts;
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<keyof typeof platforms | "All">(focus);
  const [selectedId, setSelectedId] = useState<string | null>(initialId);
  const [pickedCategory, setPickedCategory] = useState<string | null>(null);
  const [catOpen, setCatOpen] = useState(false);
  const categoryButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    setFilter(focus);
  }, [focus]);

  const parsed = url.trim() ? readLink(url) : null;
  const visible = filter === "All" ? mine : mine.filter((a) => a.platform === filter);
  const selected = visible.find((a) => a.id === selectedId) || null;
  const lp = selected ? data.profile(selected) : null;
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{
    handle: string;
    platform: keyof typeof platforms;
    categoryName: string;
    preview: PostPreview | null;
    url: string;
  } | null>(null);
  const picked = categories.find((c) => c.id === pickedCategory) || null;
  const add = async () => {
    if (busy) return;
    const trimmed = normalizeChannelUrl(url);
    if (!trimmed) {
      setError("Enter a valid profile or post URL.");
      return;
    }
    const read = readLink(trimmed);
    if (!read) {
      setError(ctr(language, "Only LinkedIn, Facebook, Instagram and TikTok links work here."));
      return;
    }
    if (!picked) {
      setError(language === "roman" ? "Pehle poster ki category chunein." : "Choose a poster category first.");
      categoryButton.current?.focus();
      setCatOpen(true);
      return;
    }
    if (
      mine.some(
        (a) =>
          a.categoryId === picked.id &&
          normalizeChannelUrl(a.url).replace(/\/$/, "") === trimmed.replace(/\/$/, ""),
      )
    ) {
      setError("This link is already in this category.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice(null);
    try {
      const res = await fetch("/api/preview", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: trimmed }),
      });
      const data = await res.json();
      if (!data.ok) {
        setError(data.message || ctr(language, "Could not read this link."));
        return;
      }
      const preview: PostPreview = {
        url: data.url,
        handle: data.handle,
        authorName: data.authorName,
        authorAvatar: data.authorAvatar,
        caption: data.caption,
        posterUrl: data.posterUrl,
        postedAt: data.postedAt,
        durationSeconds: data.durationSeconds,
        stats: data.stats,
        source: data.source,
        fetchedAt: data.fetchedAt,
      };
      if (data.platform !== read.platform) {
        setError("This link returned a different platform.");
        return;
      }
      const platform: keyof typeof platforms = data.platform;
      const handle = preview.handle || read.handle;
      const id = "link-" + Date.now();
      onAdd({
        id,
        url: trimmed,
        platform,
        handle,
        categoryId: picked.id,
        addedAt: new Date().toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
          timeZone: "Asia/Karachi",
        }),
        preview,
      });
      setSelectedId(id);
      setFilter("All");
      setNotice({
        handle,
        platform,
        categoryName: picked.name,
        preview,
        url: preview.url || trimmed,
      });
      setUrl("");
      setCatOpen(false);
    } catch {
      setError(ctr(language, "Could not reach the server. Try again."));
    } finally {
      setBusy(false);
    }
  };
  const filters: (keyof typeof platforms | "All")[] = [
    "All",
    "linkedin",
    "facebook",
    "instagram",
    "tiktok",
  ];
  return (
    <div className="channels-page accounts-page">
      {category && (
        <ChannelCategoryBanner category={category} language={language} onBack={onBack} />
      )}
      <PageHeader
        eyebrow={ctr(language, "Channels workspace")}
        title={ctr(language, "Accounts & links")}
        text="Add a public profile or post and select the category that should receive its picks."
        action={
          <Status>{busy ? "Reading link" : data.status.running ? "Checking links" : "Idle"}</Status>
        }
      />
      <Card className="link-paste">
        <div className="link-paste-head">
          <span className="link-paste-icon"><Icon name="link" size={21} /></span>
          <div>
            <h3>{ctr(language, "Add a link")}</h3>
            <p>{language === "roman" ? "Link se platform aur account ID khud pehchaan li jayegi." : "We’ll detect the platform and account ID from your link."}</p>
          </div>
          <div className="link-platform-row">
            {(Object.keys(platforms) as (keyof typeof platforms)[]).map((id) => (
              <span key={id} className={parsed?.platform === id ? "detected" : ""}>
                <PlatformMark id={id} />
                {platforms[id].name}
              </span>
            ))}
          </div>
        </div>
        <form className="link-form" aria-busy={busy} onSubmit={(e) => {
          e.preventDefault();
          void add();
        }}>
          <div className="link-url-field">
            <div className="link-field-caption">
              <label htmlFor="source-url">{language === "roman" ? "Profile ya post ka URL" : "Profile or post URL"}</label>
              {parsed && <span role="status" title={parsed.handle}>{platforms[parsed.platform].name} · {parsed.handle}</span>}
            </div>
            <div className="link-entry">
              {parsed ? <PlatformMark id={parsed.platform} /> : <Icon name="globe" size={18} />}
              <input
                id="source-url"
                inputMode="url"
                autoCapitalize="none"
                spellCheck={false}
                value={url}
                disabled={busy}
                onChange={(e) => {
                  setUrl(e.target.value);
                  setError("");
                  setNotice(null);
                }}
                placeholder={language === "roman" ? "Public link yahan paste karein" : "Paste a public profile or post link"}
              />
            </div>
          </div>
          <div className="link-category-row"
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) setCatOpen(false);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape" && catOpen) {
                setCatOpen(false);
                categoryButton.current?.focus();
              }
            }}
          >
            <label className="link-field-caption" htmlFor="category-choice">{ctr(language, "Poster category")}</label>
            <button
              id="category-choice"
              ref={categoryButton}
              type="button"
              disabled={busy}
              className={`link-category-trigger ${picked ? "set" : ""}`}
              onClick={() => setCatOpen(!catOpen)}
              aria-expanded={catOpen}
              aria-controls={catOpen ? "source-categories" : undefined}
            >
              {picked ? (
                <span
                  className="category-icon mini"
                  style={{
                    color: picked.color,
                    background: `${picked.color}1c`,
                    borderColor: `${picked.color}55`,
                  }}
                >
                  <Icon name={picked.icon} size={15} />
                </span>
              ) : (
                <span className="link-category-empty-icon">
                  <Icon name="grid" size={15} />
                </span>
              )}
              <span className="link-category-label">{picked ? picked.name : ctr(language, "Select category")}</span>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
            {catOpen && (
              <div className="link-category-menu" id="source-categories" role="group" aria-label={ctr(language,"Poster category")}>
                <div className="link-category-menu-head">
                  <b>{ctr(language, "Choose one category")}</b>
                  <button
                    type="button"
                    className="icon-button"
                    onClick={() => { setCatOpen(false); categoryButton.current?.focus(); }}
                    aria-label={ctr(language, "Close")}
                  >
                    <Icon name="x" size={15} />
                  </button>
                </div>
                {categories.length ? (
                  categories.map((c) => (
                    <button
                      type="button"
                      className={`link-category-option ${picked && picked.id === c.id ? "active" : ""}`}
                      key={c.id}
                      aria-pressed={picked?.id === c.id}
                      onClick={() => {
                        setPickedCategory(picked?.id === c.id ? null : c.id);
                        setError("");
                        setCatOpen(false);
                        categoryButton.current?.focus();
                      }}
                    >
                      <span
                        className="category-icon mini"
                        style={{
                          color: c.color,
                          background: `${c.color}1c`,
                          borderColor: `${c.color}55`,
                        }}
                      >
                        <Icon name={c.icon} size={15} />
                      </span>
                      <span className="link-option-copy">
                        <b>{c.name}</b>
                        <small>{c.description || ctr(language, "No description yet")}</small>
                      </span>
                      {picked?.id === c.id && <Icon name="check" size={17} />}
                    </button>
                  ))
                ) : (
                  <div className="link-category-none">
                    <Icon name="grid" size={18} />
                    <p>
                      {ctr(language, "No categories yet. Create one in Channels → Categories first.")}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
          <button className="btn link-submit" type="submit" disabled={busy}>
            <Icon name={busy ? "pulse" : "plus"} size={17} />
            {busy ? ctr(language, "Reading the post…") : (language === "roman" ? "Link add karein" : "Add link")}
          </button>
        </form>
        {error && (
          <p className="link-error" role="alert">
            <Icon name="x" size={14} />
            {error}
          </p>
        )}
        {notice && (
          <div className="link-picked" role="status">
            <div className="link-picked-head">
              <Icon name="check" size={15} />
              <b>{"Link added"}</b>
              <span>
                {notice.handle} → {notice.categoryName}
              </span>
              <button
                className="icon-button"
                onClick={() => setNotice(null)}
                aria-label={ctr(language, "Close")}
              >
                <Icon name="x" size={14} />
              </button>
            </div>
            {notice.preview ? (
              <div className="link-picked-body">
                {notice.preview.posterUrl && (
                  <img
                    src={notice.preview.posterUrl}
                    alt={notice.preview.caption || notice.handle}
                    loading="lazy"
                  />
                )}
                <div>
                  <b>{notice.preview.authorName}</b>
                  <p>{notice.preview.caption || ctr(language, "This post has no caption.")}</p>

                  <a href={notice.url} target="_blank" rel="noreferrer">
                    {ctr(language, "Open the original post")} <Icon name="arrow" size={13} />
                  </a>
                </div>
              </div>
            ) : (
              <p className="link-picked-fallback">
                {ctr(
                  language,
                  "The post was added, but this platform needs a connection before its poster can be read.",
                )}
              </p>
            )}
          </div>
        )}
      </Card>
      <div className="accounts-layout">
        <Card className="accounts-list-card">
          <div className="section-head">
            <div>
              <h2>{ctr(language, "Linked IDs")}</h2>
              <p>
                {mine.length} {ctr(language, "accounts linked here")}
              </p>
            </div>
          </div>
          <div className="account-filter">
            {filters.map((id) => (
              <button
                key={id}
                className={filter === id ? "active" : ""}
                onClick={() => {
                  setFilter(id);
                  setSelectedId(null);
                }}
              >
                {id === "All" ? ctr(language, "All") : platforms[id].name}
                <span>
                  {id === "All" ? mine.length : mine.filter((a) => a.platform === id).length}
                </span>
              </button>
            ))}
          </div>
          {visible.length ? (
            <div className="account-rows">
              {visible.map((a) => {
                const d = data.profile(a);
                return (
                  <button
                    key={a.id}
                    className={selectedId === a.id ? "account-row active" : "account-row"}
                    onClick={() => setSelectedId(a.id)}
                  >
                    <PlatformMark id={a.platform} />
                    <div>
                      <b>{a.handle}</b>
                      <small>
                        {categories.find((c) => c.id === a.categoryId)?.name || "Unassigned"} /{" "}
                        {a.url}
                      </small>
                    </div>
                    <span className="account-row-count">
                      <b>{d.picked}</b>
                      {ctr(language, "picked up")}
                    </span>
                    <Icon name="arrow" size={15} />
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="approval-empty">
              <span>
                <Icon name="link" size={20} />
              </span>
              <b>{ctr(language, "No links yet")}</b>
              <p>{ctr(language, "Paste a link above to start watching it.")}</p>
            </div>
          )}
        </Card>
        <div className="accounts-detail">
          {selected && lp ? (
            <Card className="account-detail-card">
              <div className="account-detail-head">
                <PlatformMark id={selected.platform} />
                <div>
                  <small>
                    {platforms[selected.platform].name} · {ctr(language, "Linked ID")}
                  </small>
                  <h2>{selected.handle}</h2>
                  <a href={selected.url} target="_blank" rel="noreferrer">
                    {selected.url}
                  </a>
                </div>
                <div className="account-detail-actions">
                  <button
                    className="icon-button"
                    aria-label={ctr(language, "Remove link")}
                    onClick={() => {
                      onRemove(selected.id);
                      setSelectedId(null);
                    }}
                  >
                    <Icon name="x" size={16} />
                  </button>
                </div>
              </div>
              <div className="account-stat-row">
                {(
                  [
                    ["Posts picked up", lp.picked, "channel"],
                    ["Analyzed", lp.analyzed, "search"],
                    ["Posters created", lp.posters, "image"],
                    ["Approved", lp.approved, "check"],
                    ["Waiting", lp.waiting, "clock"],
                  ] as const
                ).map(([label, n, icon]) => (
                  <div key={label}>
                    <span>
                      <Icon name={icon} size={15} />
                    </span>
                    <small>{ctr(language, label)}</small>
                    <b>{n}</b>
                  </div>
                ))}
              </div>
              <div className="account-detail-meta">
                <span>
                  Category
                  <b>
                    {categories.find((c) => c.id === selected.categoryId)?.name || "Unassigned"}
                  </b>
                </span>
                <span>
                  Added<b>{selected.addedAt}</b>
                </span>
                <span>
                  Last check<b>{lp.checked ? timeAgo(lp.checked) : "—"}</b>
                </span>
              </div>
              <div className="section-head">
                <h2>Picked posts</h2>
                <Status tone={lp.error ? "red" : "blue"}>
                  {lp.active
                    ? "Checking"
                    : lp.error
                      ? "Failed"
                      : lp.checked
                        ? "Checked"
                        : "Waiting"}
                </Status>
              </div>
              {lp.error && (
                <p role="alert" className="link-error">
                  {lp.error}
                </p>
              )}
              <div className="detected-list">
                {lp.detected.length ? (
                  lp.detected.map((p) => (
                    <a
                      className="detected-row"
                      key={p.id}
                      target="_blank"
                      rel="noreferrer"
                      href={p.postUrl}
                    >
                      {p.posterUrl ? (
                        <img
                          width="54"
                          style={{ height: 64, objectFit: "contain" }}
                          loading="lazy"
                          src={channelImage(p)}
                          alt={p.handle}
                        />
                      ) : (
                        <Icon name="file" />
                      )}
                      <div>
                        <b>{p.caption || p.authorName || p.handle}</b>
                        <small>
                          {timeAgo(p.pickedAt)} · {data.byId.get(p.id)?.state || "Picked"}
                        </small>
                      </div>
                      <Icon name="arrow" />
                    </a>
                  ))
                ) : (
                  <p>No posts collected yet.</p>
                )}
              </div>
            </Card>
          ) : (
            <Card className="account-detail-empty">
              <span>
                <Icon name="channel" size={22} />
              </span>
              <h3>{ctr(language, "Select a linked ID")}</h3>
              <p>
                {ctr(
                  language,
                  "Open any linked account to see its ID, its full data, and every new poster picked up from it.",
                )}
              </p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

const liveTranslations: Record<Exclude<Language,"en">,Record<string,string>> = {
  roman:{
    "Live Status":"Live Status","SYSTEM":"SYSTEM","No data":"Koi data nahi","See everything the bot is doing across Topics and Channels—kept completely separate.":"Topics aur Channels mein bot ka sara kaam dekhein—dono bilkul alag hain.","Live · updated 2 seconds ago":"Live · 2 seconds pehle update","Pause all":"Sab pause karein","Resume all":"Sab resume karein",
    "Running now":"Abhi chal rahe","Waiting approval":"Manzoori ka intezar","Completed today":"Aaj mukammal","Failed today":"Aaj fail","Next scheduled check":"Agli scheduled check","RUNNING":"JARI","WAITING":"INTEZAR","DONE":"MUKAMMAL","ERROR":"ERROR","SCHEDULED":"SCHEDULED","QUEUED":"QUEUE MEIN","PAUSED":"PAUSED","minutes":"minute",
    "Topics":"Mozoo'at","Topic → research → poster":"Topic → research → poster","Active workflow":"Active workflow","AI agents in 2026":"2026 mein AI agents","Started 10:38 AM":"10:38 AM par shuru","Target: Northstar Studio · LinkedIn":"Target: Northstar Studio · LinkedIn","Overall progress":"Kul progress","12m elapsed":"12m guzar gaye","~4m remaining":"~4m baqi","Pause":"Pause","Resume":"Resume","Stop":"Stop",
    "Searching":"Talash","Research":"Research","Notes saved":"Notes save hue","Writing script":"Script likh raha hai","Generating poster":"Poster ban raha hai","Uploading":"Upload","8 sources searched, 12 items found":"8 sources search, 12 items mile","12 research notes stored":"12 research notes save hue","412-character draft completed":"412-character draft mukammal","Creating the first poster composition":"Pehla poster composition ban raha hai","Will send to approval inbox next":"Agla step approval inbox hai","Starts after approval":"Manzoori ke baad shuru hoga","Queue":"Queue","Global health news":"Global health news","Sustainable cities in 2026":"2026 mein sustainable shehr","Position":"Number",
    "Channels":"Channels","Watched profiles → analysis → poster":"Watched profiles → analysis → poster","Platform status":"Platform status","Checking":"Check ho raha hai","Idle":"Idle","Error":"Error","profiles":"profiles","Last check":"Aakhri check","new today":"aaj naye",
    "Checking Future of Work Lab":"Future of Work Lab check ho raha hai","LinkedIn · @futureofworklab":"LinkedIn · @futureofworklab","Analyzing: “How AI agents are reshaping team operations”":"Analysis: “AI agents team operations ko kaise badal rahe hain”","7m elapsed":"7m guzar gaye","Checking profiles":"Profiles check ho rahe hain","New post found":"Nayi post mili","Analyzing":"Analysis ho raha hai","Saving details":"Details save ho rahi hain","Creating poster":"Poster ban raha hai","2 profiles checked":"2 profiles check hue","1 new LinkedIn post captured":"1 nayi LinkedIn post mili","Extracting text, subject, layout and colors":"Text, subject, layout aur colors nikale ja rahe hain","Waiting for analysis to finish":"Analysis khatam hone ka intezar","Starts after details are saved":"Details save hone ke baad shuru","Will enter Channels approvals":"Channels approvals mein jayega","@designforward · Instagram":"@designforward · Instagram","Areeb’s Page · Facebook":"Areeb’s Page · Facebook",
    "Instagram account needs to be reconnected":"Instagram account dobara connect karein","The access token for Creative Supply expired at 10:12 AM. Instagram checks and uploads are paused until the account is reconnected.":"Creative Supply ka access token 10:12 AM par expire ho gaya. Account dobara connect hone tak Instagram checks aur uploads paused hain.","Retry":"Dobara koshish","Open settings":"Settings kholein",
    "Live activity":"Live activity","Events from both systems remain clearly labeled.":"Dono systems ke events saaf labels ke saath alag hain.","All":"Sab","Warnings":"Warnings","Errors":"Errors","Auto-scroll on":"Auto-scroll on","Auto-scroll off":"Auto-scroll off","Poster generation reached 64%":"Poster generation 64% tak pohanch gayi","Research notes saved for AI agents in 2026":"2026 mein AI agents ke research notes save hue","New LinkedIn post found from @futureofworklab":"@futureofworklab se nayi LinkedIn post mili","Instagram connection failed for Creative Supply":"Creative Supply ka Instagram connection fail hua","Global health news added to topic queue":"Global health news topic queue mein add hui","Nothing running right now":"Abhi kuch nahi chal raha","New workflows will appear here as soon as a topic starts or a watched profile finds a new post.":"Topic shuru hone ya watched profile par nayi post milne par workflow yahan nazar aayega.","Create a topic":"Topic banayein",
    "Where every poster is right now: waiting, being made, waiting for approval, or going to Buffer.":"Har Poster abhi kahan hai: intezar mein, ban raha hai, approval mein, ya Buffer ja raha hai.","Pause holds one where it is; Stop cancels it. Updates every few seconds.":"Pause usay wahin rokta hai; Stop cancel karta hai. Har chand seconds mein update hota hai.","Nothing in progress":"Kuch jari nahi","3 in progress":"3 jari hain","Updated 2 seconds ago":"2 seconds pehle update","In progress now":"Abhi jari","Published today":"Aaj publish hue","No posters yet today":"Aaj abhi koi Poster nahi","8 posters need your review":"8 Posters review ke liye hain","17 posters published":"17 Posters publish hue","1 channel needs attention":"1 Channel ko tawajjo chahiye","Pipeline":"Pipeline","Nothing on the way right now":"Abhi kuch raste mein nahi","2 on the way":"2 raste mein","3 on the way":"3 raste mein",
    "Queued":"Queue mein","Researching":"Research ho rahi hai","Review":"Review","To Buffer":"Buffer ko","At Buffer":"Buffer par","Watching":"Watching","Saving details":"Details save ho rahi hain","Creating poster":"Poster ban raha hai","Watching profiles":"Profiles watch ho rahe hain","Waiting for approval":"Approval ka intezar","Sending to Buffer":"Buffer ko bhej raha hai","At Buffer, waiting for its time":"Buffer par waqt ka intezar","At Buffer waiting for its time":"Buffer par waqt ka intezar","Paused":"Paused","Failed":"Fail",
    "Nothing is waiting to start.":"Kuch shuru hone ka intezar nahi.","Nothing is being researched right now.":"Abhi koi research nahi ho rahi.","No scripts are being written.":"Koi script nahi likhi ja rahi.","No posters are being generated.":"Koi Poster nahi ban raha.","Nothing is waiting for approval.":"Kuch approval ke intezar mein nahi.","Nothing is being sent to Buffer.":"Kuch Buffer ko nahi ja raha.","Nothing is waiting at Buffer.":"Buffer par kuch intezar mein nahi.","Nothing is paused. Pause an item above to hold it where it is.":"Kuch paused nahi. Item ko wahin rakhne ke liye Pause karein.","No profiles are being checked.":"Koi profile check nahi ho rahi.","No new posts are waiting.":"Koi nayi post intezar mein nahi.","Nothing is being analyzed.":"Koi analysis nahi ho raha.","No details are being saved.":"Koi details save nahi ho rahi.","No Channel posters are being created.":"Koi Channel Poster nahi ban raha.","Nothing is here right now.":"Abhi yahan kuch nahi.",
    "Northstar Studio · 12 sources found":"Northstar Studio · 12 sources mile","Areeb’s Page":"Areeb’s Page","Product leadership signals":"Product leadership signals","in this stage":"is stage mein","Resume":"Resume","Pause":"Pause","Stop":"Stop","Reject":"Reject","Approve":"Approve","A research source stopped responding":"Ek research source jawab nahi de raha","Instagram channel needs to be reconnected":"Instagram Channel dobara connect karein","Open Buffer settings":"Buffer Settings kholein","Nothing failed today":"Aaj kuch fail nahi hua","Open full Live Status":"Full Live Status kholein","Nothing is paused and nothing failed.":"Kuch paused ya fail nahi."
  }
};
const ltr=(language:Language,text:string)=>language==="en"?text:(liveTranslations[language][text]||text);

function WorkspaceLiveStatus({system}:{system:"topics"|"channels"}) {
  const [activeSystem,setActiveSystem]=useState<"topics"|"channels">("topics");
  const channel=system==="channels"||(system==="topics"&&activeSystem==="channels");
  const steps=channel?[["Checking profile","Complete","green"],["New posts found","Complete","green"],["Analyzing post","In progress","blue"],["Creating poster","Queued","gray"],["Waiting approval","Queued","gray"],["Uploading","Queued","gray"]]:[["Searching","Complete","green"],["Notes saved","Complete","green"],["Writing script","Complete","green"],["Generating poster","In progress","blue"],["Waiting approval","Queued","gray"],["Uploading","Queued","gray"]];
  const logs=channel?[["10:44:12","Analyzing layout and color palette"],["10:43:56","1 new post found from Future of Work Lab"],["10:43:41","Profile scan completed"],["10:42:28","Checking LinkedIn profile activity"],["10:41:02","Channel workflow started"]]:[["10:44:12","Poster composition started"],["10:43:56","Script generated · 412 characters"],["10:43:41","12 research notes summarized"],["10:42:28","Source relevance scoring complete"],["10:41:02","Searching 8 trusted sources"]];
  return <><PageHeader eyebrow={channel?"System A · Channels only":system==="topics"?"System B · Topics only":"Both systems · separate workflows"} title="Live status" text={channel?"Profile checking, analysis, poster creation, and upload progress.":system==="topics"?"Topic research and poster creation progress.":"Independent live workflows from Topics and Channels."} action={<Status tone="blue">Workflow running</Status>}/>
    <Card className="live-hero"><div><span className="eyebrow">ACTIVE WORKFLOW · {channel?"SYSTEM A":"SYSTEM B"}</span><h2>{channel?"Future of Work Lab · LinkedIn":"AI agents in 2026"}</h2><p>{channel?"Checking @futureofworklab · 1 new post found":"Started 4 minutes ago · Target: Northstar Studio on LinkedIn"}</p></div><div className="progress-ring"><span>{channel?"48%":"64%"}</span></div></Card>
    <div className="live-grid"><Card><div className="section-head"><div><h2>Workflow progress</h2><p>Estimated time remaining: 2 min</p></div></div><div className="timeline">{steps.map(([name,status,tone],i)=><div className={`timeline-step ${tone}`} key={name}><span>{tone==="green"?<Icon name="check" size={14}/>:i+1}</span><div><b>{name}</b><small>{i===3?"Creating 3 poster variations…":status}</small></div><Status tone={tone as "green"}>{status}</Status></div>)}</div></Card>
      <Card><div className="section-head"><div><h2>Live activity</h2><p>Updates appear automatically</p></div><span className="live-dot">LIVE</span></div><div className="log">{logs.map((x,i)=><div key={x[0]}><span>{x[0]}</span><p>{x[1]}</p>{i===0&&<i/>}</div>)}</div></Card></div>
  </>;
}

function LiveBadge({status,language,label}:{status:"RUNNING"|"WAITING"|"DONE"|"ERROR"|"QUEUED"|"PAUSED"|"SCHEDULED";language:Language;label?:string}) {
  const icon=status==="DONE"?"check":status==="ERROR"?"x":status==="RUNNING"?"pulse":status==="WAITING"?"clock":"dots";
  return <span className={`live-badge ${status.toLowerCase()}`}><Icon name={icon} size={14}/>{ltr(language,label||status)}</span>;
}

function MainLiveStatus({language,go}:{language:Language;go:(p:Page,w?:Workspace)=>void}) {
  const [loading,setLoading]=useState(true);
  const empty=typeof window!=="undefined"&&new URLSearchParams(window.location.search).get("live")==="empty";
  useEffect(()=>{const id=setTimeout(()=>setLoading(false),500);return()=>clearTimeout(id)},[]);
  const topicStages:[string,number,string][]=[["Queued",0,"clock"],["Researching",empty?0:1,"search"],["Writing script",0,"file"],["Generating poster",empty?0:1,"image"],["Review",0,"check"],["Waiting approval",empty?0:3,"clock"],["To Buffer",0,"arrow"],["At Buffer",0,"clock"],["Published today",empty?0:4,"check"]];
  const channelStages:[string,number,string][]=[["Watching",empty?0:1,"search"],["New post found",0,"plus"],["Analyzing",empty?0:1,"spark"],["Saving details",0,"file"],["Creating poster",empty?0:1,"image"],["Waiting approval",empty?0:5,"clock"],["To Buffer",0,"arrow"],["At Buffer",empty?0:1,"clock"],["Published today",empty?0:13,"check"]];
  if(loading)return <LiveOverviewLoading/>;
  return <div className="pipeline-page">
    <div className="pipeline-header"><div><h1>{ltr(language,"Live Status")}</h1><p>{ltr(language,"Where every poster is right now: waiting, being made, waiting for approval, or going to Buffer.")}<br/>{ltr(language,"Pause holds one where it is; Stop cancels it. Updates every few seconds.")}</p></div><div><LiveBadge status={empty?"PAUSED":"RUNNING"} label={empty?"Nothing in progress":"3 in progress"} language={language}/><span>{ltr(language,"Updated 2 seconds ago")}</span></div></div>
    <div className="pipeline-summary">{[["In progress now",empty?"0 / 12":"5 / 12",empty?0:42,"No posters yet today"],["Waiting approval",empty?"0 / 8":"8 / 8",empty?0:100,"8 posters need your review"],["Published today",empty?"0 / 24":"17 / 24",empty?0:71,"17 posters published"],["Failed today",empty?"0":"1",empty?0:8,empty?"Nothing failed today":"1 channel needs attention"]].map((x,i)=><Card className="pipeline-stat" key={x[0]}><span>{ltr(language,x[0])}</span><strong>{x[1]}</strong><i><span className={i===3?"error":""} style={{width:`${x[2]}%`}}/></i><small>{ltr(language,x[3])}</small></Card>)}</div>
    <div className="overview-pipelines"><OverviewPipeline system="B" title={ltr(language,"Topics")} subtitle={ltr(language,empty?"Nothing on the way right now":"2 on the way")} stages={topicStages} language={language} alert={empty?ltr(language,"Nothing is paused and nothing failed."):ltr(language,"Nothing is paused and nothing failed.")} onOpen={()=>go("live","topics")}/><OverviewPipeline system="A" title={ltr(language,"Channels")} subtitle={ltr(language,empty?"Nothing on the way right now":"3 on the way")} stages={channelStages} language={language} alert={empty?ltr(language,"Nothing is paused and nothing failed."):ltr(language,"Instagram channel needs to be reconnected")} error={!empty} onOpen={()=>go("live","channels")}/></div>
  </div>;
}

function OverviewPipeline({system,title,subtitle,stages,language,alert,error=false,onOpen}:{system:"A"|"B";title:string;subtitle:string;stages:[string,number,string][];language:Language;alert:string;error?:boolean;onOpen:()=>void}){return <section className="overview-pipeline"><div className="overview-pipeline-head"><PipelineSectionHead system={system} title={title} subtitle={subtitle}/><Button secondary onClick={onOpen}>{ltr(language,"Open full Live Status")} <Icon name="arrow" size={16}/></Button></div><PipelineCard stages={stages} subtitle={subtitle} language={language}/><div className={`overview-alert ${error?"error":""}`}><Icon name={error?"x":"pause"} size={16}/><span>{alert}</span></div></section>}
function LiveOverviewLoading(){return <div className="pipeline-page pipeline-loading overview-loading"><i className="header"/><div className="summary">{[1,2,3,4].map(x=><i key={x}/>)}</div><i className="pipeline"/><i className="pipeline"/></div>}

function PipelineSectionHead({system,title,subtitle}:{system:"A"|"B";title:string;subtitle:string}){return <div className="pipeline-section-head"><span><Icon name={system==="B"?"spark":"channel"} size={20}/></span><div><small>SYSTEM {system}</small><h2>{title}</h2><p>{subtitle}</p></div></div>}
function PipelineCard({stages,subtitle,language}:{stages:[string,number|null,string][];subtitle:string;language:Language}){return <Card className="pipeline-card"><div className="pipeline-card-head"><h3>{ltr(language,"Pipeline")}</h3><span>{subtitle}</span></div><div className="pipeline-track">{stages.map((s,i)=><div className={`pipeline-tile ${(s[1]??0)>0?"active":""}`} key={s[0]}><span><Icon name={s[2]} size={18}/></span><strong>{s[1]??"\u2014"}</strong><small>{ltr(language,s[0])}</small>{i<stages.length-1&&<i/>}</div>)}</div></Card>}
function StageCard({icon,title,count,empty,children}:{icon:string;title:string;count:number|string;empty:string;children?:React.ReactNode}){return <Card className="pipeline-stage-card"><div className="stage-card-head"><span><Icon name={icon} size={18}/></span><h3>{title}</h3><b>{count}</b></div><div className="stage-card-body">{children||<p>{empty}</p>}</div></Card>}
function PipelineItem({title,meta,time,platform,progress,poster,approval,language}:{title:string;meta:string;time:string;platform?:string;progress?:number;poster?:boolean;approval?:boolean;language:Language}){const [paused,setPaused]=useState(false);const [visible,setVisible]=useState(true);if(!visible)return <p>{ltr(language,"Nothing is here right now.")}</p>;return <div className="pipeline-item">{poster&&<span className={`poster-loader ${approval?"ready":""}`}><Icon name="image" size={18}/></span>}<div className="pipeline-item-main"><div>{platform&&<span className="item-platform">{platform}</span>}<b>{title}</b><small>{meta}</small></div>{progress!==undefined&&<i><span style={{width:`${progress}%`}}/></i>}<div className="item-meta"><span>{time} {ltr(language,"in this stage")}</span><div><button onClick={()=>setPaused(!paused)}>{ltr(language,paused?"Resume":"Pause")}</button><button onClick={()=>setVisible(false)}>{ltr(language,"Stop")}</button></div></div>{approval&&<div className="approval-mini-actions"><button onClick={()=>setVisible(false)}>{ltr(language,"Reject")}</button><button onClick={()=>setVisible(false)}>{ltr(language,"Approve")}</button></div>}</div></div>}
function WatchingItem({language,platform}:{language:Language;platform:string}){return <div className="watching-item"><strong>{platform==="All"?"28":platform==="LinkedIn"?"8":platform==="Facebook"?"5":platform==="Instagram"?"11":"4"} {ltr(language,"profiles")}</strong><span>{ltr(language,"Last check")}: 10:50 AM</span><i><span style={{width:"72%"}}/></i></div>}
function FailedStage({filled,language,message,onRetry,onSettings}:{filled:boolean;language:Language;message:string;onRetry:()=>void;onSettings:()=>void}){return <Card className={`failed-stage ${filled?"has-error":""}`}><div className="stage-card-head"><span><Icon name="x" size={18}/></span><h3>{ltr(language,"Failed")}</h3><b>{filled?1:0}</b></div>{filled?<div className="failed-content"><div><LiveBadge status="ERROR" language={language}/><p>{ltr(language,message)}</p></div><div><Button secondary onClick={onRetry}>{ltr(language,"Retry")}</Button><button onClick={onSettings}>{ltr(language,"Open Buffer settings")}</button></div></div>:<p>{ltr(language,"Nothing failed today")}</p>}</Card>}
function LivePipelineLoading(){return <div className="pipeline-page pipeline-loading"><i className="header"/><div className="summary">{[1,2,3,4].map(x=><i key={x}/>)}</div><i className="pipeline"/><div className="grid">{[1,2,3,4].map(x=><i key={x}/>)}</div></div>}

function TopicsLiveStatus({language,category,onBack}:{language:Language;category?:Category|null;onBack:()=>void}) {
  const empty=typeof window!=="undefined"&&new URLSearchParams(window.location.search).get("live")==="empty";
  const [loading,setLoading]=useState(true);
  const [failed,setFailed]=useState(true);
  useEffect(()=>{const id=setTimeout(()=>setLoading(false),450);return()=>clearTimeout(id)},[]);
  useEffect(()=>{setFailed(!empty)},[empty]);
  if(loading)return <LivePipelineLoading/>;
  const p=category?categoryProfile(category):null;
  const hasFailed=!empty&&failed&&!!(p?p.failed:1);
  const topics=p?p.topics:[["AI governance for small teams","8","2","Queued"],["AI agents in 2026","6","1","Researching"],["Future of hybrid work","7","2","Generating poster"],["Sustainable cities in 2026","9","2","Waiting approval"],["Workplace learning trends","5","1","At Buffer"],["Creator economy outlook","4","1","Paused"]];
  const topicOf=(status:string,fallback:string)=>topics.find(t=>t[3]===status)?.[0]||fallback;
  const countOf=(status:string)=>empty?0:topics.filter(t=>t[3]===status).length;
  const queued=countOf("Queued");
  const researching=countOf("Researching");
  const generating=countOf("Generating poster");
  const waiting=empty?0:(p?Math.max(countOf("Waiting approval"),p.waiting):countOf("Waiting approval"));
  const atBuffer=countOf("At Buffer");
  const paused=countOf("Paused");
  const published=empty?0:(p?p.uploaded:4);
  const stages:[string,number,string][]=[["Queued",queued,"clock"],["Researching",researching,"search"],["Writing script",0,"file"],["Generating poster",generating,"image"],["Review",0,"check"],["Waiting approval",waiting,"clock"],["To Buffer",0,"arrow"],["At Buffer",atBuffer,"clock"],["Published today",published,"check"]];
  const running=queued+researching+generating+atBuffer;
  const item=(title:string,account:string,time:string,progress?:number,poster?:boolean)=><PipelineItem title={title} meta={`${ttr(language,"Target")}: ${account}`} time={time} progress={progress} poster={poster} language={language}/>;
  const account=p?p.accounts[0][1]:`Northstar Studio`;
  return <div className="pipeline-page topics-live-page">
    {category&&<CategoryBanner category={category} language={language} onBack={onBack}/>}
    <div className="pipeline-header"><div><span className="eyebrow">{category?`${category.name} · ${ttr(language,"Live Status")}`:"System B · Topics only"}</span><h1>{ttr(language,"Live Status")}</h1><p>{category?`${ttr(language,"Only what is happening inside")} ${category.name}. ${ttr(language,"Other categories stay separate.")}`:ttr(language,"Where every Topics poster is right now, from research to publishing.")}</p></div><div><LiveBadge status={empty?"PAUSED":"RUNNING"} label={empty?"Nothing in progress":"Running now"} language={language}/><span>{ttr(language,"Updated 2 seconds ago")}</span></div></div>
    <div className="pipeline-summary">{[["Running now",running,Math.min(100,running*22)],["Waiting approval",waiting,waiting*20],["Published today",published,Math.min(100,published*18)],["Failed today",hasFailed?1:0,hasFailed?12:0]].map((x,i)=><Card className="pipeline-stat" key={x[0]}><span>{ttr(language,String(x[0]))}</span><strong>{x[1]}</strong><i><span className={i===3&&hasFailed?"error":""} style={{width:`${x[2]}%`}}/></i><small>{i===3?(hasFailed?"1 source needs retry":ttr(language,"Nothing failed today.")):(category?`${category.name} · ${ttr(language,"today")}`:"System B · today")}</small></Card>)}</div>
    <PipelineCard stages={stages} subtitle={empty?"Nothing in progress":`${running+waiting} ${ttr(language,"items moving through")} ${category?category.name:"System B"}`} language={language}/>
    <div className="stage-grid">
      <StageCard icon="clock" title={ttr(language,"Queued")} count={queued} empty={ttr(language,"Nothing is waiting to start.")}>{queued>0&&item(topicOf("Queued","New topic draft"),account,"3 min")}</StageCard>
      <StageCard icon="search" title={ttr(language,"Researching")} count={researching} empty={ttr(language,"Nothing is being researched right now.")}>{researching>0&&item(topicOf("Researching",p?`${p.topics[0][0]}`:"AI agents in 2026"),account,"7 min",62)}</StageCard>
      <StageCard icon="file" title={ttr(language,"Writing script")} count={0} empty={ttr(language,"No scripts are being written.")}/>
      <StageCard icon="image" title={ttr(language,"Generating poster")} count={generating} empty={ttr(language,"No posters are being generated.")}>{generating>0&&item(topicOf("Generating poster","Future of hybrid work"),account,"5 min",74,true)}</StageCard>
      <StageCard icon="clock" title={ttr(language,"Waiting for approval")} count={waiting} empty={ttr(language,"Nothing is waiting for approval.")}>{waiting>0&&item(topicOf("Waiting approval","Sustainable cities in 2026"),account,"18 min",undefined,true)}</StageCard>
      <StageCard icon="arrow" title={ttr(language,"Sending to Buffer")} count={0} empty={ttr(language,"Nothing is being sent to Buffer.")}/>
      <StageCard icon="clock" title={ttr(language,"At Buffer waiting for its time")} count={atBuffer} empty={ttr(language,"Nothing is waiting at Buffer.")}>{atBuffer>0&&item(topicOf("At Buffer","Workplace learning trends"),account,"24 min",undefined,true)}</StageCard>
      <StageCard icon="pause" title={ttr(language,"Paused")} count={paused} empty={ttr(language,"Nothing is paused.")}>{paused>0&&item(topicOf("Paused","Creator economy outlook"),account,"11 min")}</StageCard>
    </div>
    <Card className={`failed-stage topics-failed ${hasFailed?"has-error":""}`}><div className="stage-card-head"><span><Icon name="x" size={18}/></span><h3>{ttr(language,"Failed")}</h3><b>{hasFailed?1:0}</b></div>{hasFailed?<div className="failed-content"><div><LiveBadge status="ERROR" language={language}/><p>{ttr(language,"Research source timed out for")} “{topics[0][0]}”</p></div><Button secondary onClick={()=>setFailed(false)}>{ttr(language,"Retry")}</Button></div>:<p>{ttr(language,"Nothing failed today.")}</p>}</Card>
  </div>;
}

function ChannelPipelineItem({platform,profile,meta,time,language,progress}:{platform:keyof typeof platforms;profile:string;meta:string;time:string;language:Language;progress?:number}){
  const [paused,setPaused]=useState(false);const [visible,setVisible]=useState(true);
  if(!visible)return <p>{ltr(language,"Nothing is here right now.")}</p>;
  return <div className="pipeline-item channel-pipeline-item"><PlatformMark id={platform}/><div className="pipeline-item-main"><div><span className="item-platform">{platforms[platform].name}</span><b>{profile}</b><small>{meta}</small></div>{progress!==undefined&&<i><span style={{width:`${progress}%`}}/></i>}<div className="item-meta"><span>{time} {ltr(language,"in this stage")}</span><div><button onClick={()=>setPaused(!paused)}>{ltr(language,paused?"Resume":"Pause")}</button><button onClick={()=>setVisible(false)}>{ltr(language,"Stop")}</button></div></div></div></div>;
}
function ChannelProcessingStatus({
  workspaceView=false,language,
  links,
  posts,
  status,
  reviews,
  checking,
  onCheck,
  offline,
}: {
  workspaceView?:boolean;language: Language;
  links: LinkedAccount[];
  posts: PickedPost[];
  status: CollectStatus;
  reviews: ReturnType<typeof useReviews>;
  checking: boolean;
  onCheck: () => void;
  offline: boolean;
}) {
  const [filter, setFilter] = useState("All");
  const visible = (platform: string) => filter === "All" || platform === filter;
  const watched=links.filter(l=>(workspaceView||l.categoryId==="cricket")&&visible(l.platform))
  const activeLinks=new Set(links.map(l=>l.id))
  const all=workspaceView?posts.filter(p=>activeLinks.has(p.linkId)):posts.filter(p=>p.categoryId==="cricket")
  const picks = all
    .filter((p) => visible(p.platform))
    .sort((a, b) => b.pickedAt.localeCompare(a.pickedAt));
  const jobs = new Map(reviews.jobs.map((j) => [j.id, j]));
  const waiting = picks.filter((p) => !jobs.has(p.id) || jobs.get(p.id)?.state === "Queued");
  const matching = (state: string) => picks.filter((p) => jobs.get(p.id)?.state === state);
  const analyzing = matching("Analyzing"),
    saving = matching("Saving details"),
    editing = matching("Editing"),
    pending = matching("Waiting approval");
  const active = watched.some((l) => l.id === status.activeId);
  const running = active || analyzing.length + saving.length + editing.length > 0;
  const last = watched
    .map((l) => status.checkedAt?.[l.id] || "")
    .sort()
    .pop();
  const errors = status.errors.filter((e) => watched.some((l) => l.id === e.linkId));
  const date = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Karachi" });
  const today = date.format(new Date());
  const isToday = (time?: string) => !!time && date.format(new Date(time)) === today;
  const failedLinks = workspaceView && status.failures ?
    status.failures.filter(e=>isToday(e.at)&&watched.some(l=>l.id===e.linkId)).map(e=>({linkId:e.linkId,message:"Check failed "+timeAgo(e.at)})) :
    errors.filter((e) => isToday(status.checkedAt?.[e.linkId]));
  const failedPosts = matching("Failed").filter((p) => isToday(jobs.get(p.id)?.failedAt));
  const failures = failedLinks.length + failedPosts.length;
  const images = picks.filter((p) => p.posterUrl).length;
  const checked = watched.filter((l) => status.checkedAt?.[l.id]).length;
  const summary: [string, number, number, number, string][] = [
    ["Watched links", watched.length, checked, watched.length, checked + " checked"],
    [
      "Posters picked",
      picks.length,
      picks.length,
      all.length,
      picks.filter((p) => isToday(p.pickedAt)).length + " picked today",
    ],
    [
      "With a real poster",
      images,
      images,
      picks.length,
      picks.length - images + " without an image",
    ],
    [
      "Failed today",
      failures,
      failures,
      watched.length + picks.length,
      failedLinks.length + " link checks · " + failedPosts.length + " edits",
    ],
  ];
  const stages: [string, number | null, string][] = [
    ["Watching", watched.length, "search"],
    ["New post found", waiting.length, "plus"],
    ["Analyzing", analyzing.length, "spark"],
    ["Saving details", saving.length, "file"],
    ["Creating poster", editing.length, "image"],
    ["Waiting approval", pending.length, "clock"],
    ["To Buffer", null, "arrow"],
    ["At Buffer", null, "clock"],
    ["Published today", null, "check"],
  ];
  const rows = (items: PickedPost[]) =>
    items.length > 0 && (
      <div className="cricket-live-list">
        {items.map((p) => {
          const job = jobs.get(p.id);
          return (
            <div className="pipeline-item" key={p.id}>
              {p.posterUrl ? (
                <img
                  loading="lazy"
                  src={channelImage(p)}
                  alt=""
                />
              ) : (
                <Icon name="file" />
              )}
              <div className="pipeline-item-main">
                <div>
                  <span className="item-platform">
                    {platforms[p.platform as keyof typeof platforms]?.name || p.platform}
                  </span>
                  <b>{p.handle}</b>
                </div>
                <p>{p.caption || p.authorName}</p>
                <small>
                  {job?.error ||
                    job?.state ||
                    (!p.posterUrl
                      ? "No image"
                      : p.categoryId!=="cricket"||reviews.rule
                        ? "Picked"
                        : "Waiting for editing rule")}{" "}
                  · Picked {timeAgo(p.pickedAt)}
                </small>
              </div>
            </div>
          );
        })}
      </div>
    );
  return (
    <div className="pipeline-page channels-live-page cricket-live">
      <div className="pipeline-header">
        <div>
          <span className="eyebrow">{workspaceView?"System A · Channels only":"Cricket · Channel category"}</span>
          <h1>{ctr(language, "Live Status")}</h1>
          <p>{workspaceView?"Live activity across linked channels and categories.":"Only what is happening inside Cricket."}</p>
        </div>
        <div>
          <LiveBadge
            status={offline || reviews.error ? "ERROR" : running ? "RUNNING" : "PAUSED"}
            language={language}
            label={
              offline || reviews.error
                ? "Update failed"
                : checking
                  ? "Checking…"
                  : active
                    ? "Reading links now"
                    : running
                      ? "Processing"
                      : "Idle"
            }
          />
          <span>{last ? "Last check " + timeAgo(last) : "No check has run yet"}</span>
          <button
            className="text-btn"
            disabled={checking || status.running || !links.length}
            onClick={onCheck}
          >
            {checking || active
              ? "Checking…"
              : status.running
                ? "Collector busy"
                : "Check now"}{" "}
            <Icon name="pulse" size={13} />
          </button>
        </div>
      </div>
      {reviews.error && <p role="alert">{reviews.error}</p>}
      <div className="pipeline-summary">
        {summary.map(([label, count, n, total, detail], i) => (
          <Card className="pipeline-stat" key={label}>
            <span>{ctr(language, label)}</span>
            <strong>{count}</strong>
            <i>
              <span
                className={i === 3 ? "error" : ""}
                style={{ width: (total ? Math.min(100,(100 * n) / total) : 0) + "%" }}
              />
            </i>
            <small>{detail}</small>
          </Card>
        ))}
      </div>
      <div className="channel-platform-filter">
        {["All", ...Object.keys(platforms)].map((id) => (
          <button
            key={id}
            aria-pressed={id === filter}
            className={id === filter ? "active" : ""}
            onClick={() => setFilter(id)}
          >
            {id === "All" ? "All" : platforms[id as keyof typeof platforms].name}
            <span>{all.filter((p) => id === "All" || p.platform === id).length}</span>
          </button>
        ))}
      </div>
      <PipelineCard
        language={language}
        stages={stages}
        subtitle={picks.length + " real posts picked"}
      />
      <div className="stage-grid">
        <StageCard
          icon="search"
          title={ctr(language, "Watching profiles")}
          count={watched.length}
          empty="No links are being watched yet."
        >
          {watched.length > 0 && (
            <div className="cricket-live-list">
              {watched.map((l) => {
                const error = errors.find((e) => e.linkId === l.id);
                const at = status.checkedAt?.[l.id];
                return (
                  <div key={l.id} className="pipeline-item">
                    <PlatformMark id={l.platform} />
                    <div className="pipeline-item-main">
                      <div>
                        <b>{l.handle}</b>
                        <small>{platforms[l.platform].name}</small>
                      </div>
                      <small>
                        {l.id === status.activeId
                          ? "Checking now"
                          : error?.message || (at ? "Checked " + timeAgo(at) : "Waiting for check")}
                      </small>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </StageCard>
        <StageCard
          icon="plus"
          title="New post found"
          count={waiting.length}
          empty="No new posts are waiting."
        >
          {rows(waiting)}
        </StageCard>
        <StageCard
          icon="spark"
          title="Analyzing"
          count={analyzing.length}
          empty="Nothing is being analyzed."
        >
          {rows(analyzing)}
        </StageCard>
        <StageCard
          icon="file"
          title="Saving details"
          count={saving.length}
          empty="No details are being saved."
        >
          {rows(saving)}
        </StageCard>
        <StageCard
          icon="image"
          title="Creating poster"
          count={editing.length}
          empty="No posters are being created."
        >
          {rows(editing)}
        </StageCard>
        <StageCard
          icon="clock"
          title="Waiting for approval"
          count={pending.length}
          empty="Nothing is waiting for approval."
        >
          {rows(pending)}
        </StageCard>
        <StageCard
          icon="arrow"
          title="Sending to Buffer"
          count="—"
          empty="No Buffer delivery data available."
        />
        <StageCard
          icon="clock"
          title="At Buffer"
          count="—"
          empty="No Buffer scheduling data available."
        />
        <StageCard
          icon="check"
          title="Published today"
          count="—"
          empty="No publishing data available."
        />
        <StageCard icon="x" title="Failed today" count={failures} empty="Nothing failed today.">
          {failures > 0 && (
            <div className="cricket-live-list">
              {failedLinks.map((e,i) => (
                <p key={e.linkId+i}>
                  {watched.find((l) => l.id === e.linkId)?.handle} · {e.message}
                </p>
              ))}
              {rows(failedPosts)}
            </div>
          )}
        </StageCard>
      </div>
    </div>
  );
}

function ChannelsLiveStatus({language,channelCategory,onBack,posts=[],links=[],status,analyzed=[],posters=[],checking=false,onCheck}:{language:Language;channelCategory?:ChannelCategory|null;onBack?:()=>void;posts?:PickedPost[];links?:LinkedAccount[];status?:CollectStatus;analyzed?:string[];posters?:string[];checking?:boolean;onCheck?:()=>void}){
  const s=categoryStats(posts,links,analyzed,posters);
  const [filter,setFilter]=useState<"All"|keyof typeof platforms>("All");
  const [showFailed,setShowFailed]=useState(true);
  const visiblePosts=(filter==="All"?s.all:s.all.filter(p=>p.platform===filter)).slice().sort((a,b)=>(b.pickedAt||"").localeCompare(a.pickedAt||""));
  const errors=status?.errors||[];
  const newest=visiblePosts[0]||null;
  const analyzedHere=visiblePosts.filter(p=>analyzed.includes(p.id));
  const withPoster=visiblePosts.filter(p=>p.posterUrl);
  const stages:[string,number,string][]=[["Watching",links.length,"search"],["New post found",visiblePosts.length,"plus"],["Analyzing",analyzedHere.length,"spark"],["Saving details",analyzedHere.length,"file"],["Creating poster",posters.length,"image"],["Waiting approval",posters.length,"clock"],["To Buffer",0,"arrow"],["At Buffer",0,"clock"],["Published today",0,"check"]];
  const item=(meta:string,time:string,progress?:number)=><ChannelPipelineItem platform={(newest?.platform||"linkedin") as keyof typeof platforms} profile={newest?.handle||(links[0]?.handle||"")} meta={meta} time={time} progress={progress} language={language}/>;
  const filters:[string,number][]=[["All",s.all.length],...s.perPlatform.map(([id,v])=>[platforms[id].name,v] as [string,number])];
  return <div className="pipeline-page channels-live-page">{channelCategory&&<ChannelCategoryBanner category={channelCategory} language={language} onBack={onBack||(()=>{})} counts={{picked:s.picked,posters:s.posters,uploaded:0}}/>}<div className="pipeline-header"><div><span className="eyebrow">{channelCategory?`${channelCategory.name} · ${ctr(language,"Live Status")}`:"System A · Channels only"}</span><h1>{ctr(language,"Live Status")}</h1><p>{channelCategory?`${ctr(language,"Only what is happening inside")} ${channelCategory.name}.`:ctr(language,"Where every Channel poster is right now, with platforms kept separate.")}</p></div><div><LiveBadge status={status?.running?"RUNNING":"PAUSED"} label={status?.running?ctr(language,"Reading links now"):ctr(language,"Idle")} language={language}/><span>{status?.lastCheckedAt?`${ctr(language,"Last check")} ${timeAgo(status.lastCheckedAt)}`:ctr(language,"No check has run yet")}</span>{onCheck&&<button className="text-btn" onClick={onCheck}>{checking?ctr(language,"Checking…"):ctr(language,"Check now")} <Icon name="pulse" size={13}/></button>}</div></div>
    <div className="pipeline-summary">{[["Watched links",links.length,100],["Posters picked",s.picked,Math.min(100,s.picked*10)],["With a real poster",s.withPoster,Math.min(100,(s.withPoster/Math.max(1,s.picked))*100)],["Failed today",errors.length,errors.length?20:0]].map((x,i)=><Card className="pipeline-stat" key={x[0]}><span>{ctr(language,String(x[0]))}</span><strong>{x[1]}</strong><i><span className={i===3&&errors.length?"error":""} style={{width:`${x[2]}%`}}/></i><small>{i===3?(errors.length?`${errors.length} ${ctr(language,"links could not be read")}`:ctr(language,"Nothing failed today")):`${channelCategory?channelCategory.name:"System A"} · ${ctr(language,"real data")}`}</small></Card>)}</div>
    <div className="channel-platform-filter">{filters.map(([name,count])=><button className={(filter==="All"?name==="All":platforms[filter as keyof typeof platforms].name===name)?"active":""} onClick={()=>setFilter(name==="All"?"All":name.toLowerCase() as keyof typeof platforms)} key={name}>{name}<span>{count}</span></button>)}</div>
    <PipelineCard stages={stages} subtitle={`${visiblePosts.length} ${ctr(language,"real posts picked")}`} language={language}/>
    <div className="stage-grid">
      <StageCard icon="search" title={ctr(language,"Watching profiles")} count={links.length} empty={ctr(language,"No links are being watched yet.")}>{links.length>0&&<div className="watching-item"><strong>{links.length} {ctr(language,"links")}</strong><span>{status?.lastCheckedAt?`${ctr(language,"Last check")} ${timeAgo(status.lastCheckedAt)}`:`${links.length} ${ctr(language,"links ready")}`}</span><i><span style={{width:`${status?.total?Math.round((status.done/Math.max(1,status.total))*100):100}%`}}/></i></div>}</StageCard>
      <StageCard icon="plus" title={ctr(language,"New post found")} count={withPoster.length} empty={ctr(language,"No new posts are waiting.")}>{newest&&item(`${newest.authorName||newest.handle} · ${platforms[newest.platform as keyof typeof platforms]?.name}`,timeAgo(newest.pickedAt))}</StageCard>
      <StageCard icon="spark" title={ctr(language,"Analyzing")} count={analyzedHere.length} empty={ctr(language,"Nothing is being analyzed.")}>{analyzedHere[0]&&item((analyzedHere[0].caption||ctr(language,"No caption")).slice(0,50),timeAgo(analyzedHere[0].pickedAt),65)}</StageCard>
      <StageCard icon="file" title={ctr(language,"Saving details")} count={analyzedHere.length} empty={ctr(language,"No details are being saved.")}>{analyzedHere[0]&&item(ctr(language,"Analysis saved with the edit rule"),timeAgo(analyzedHere[0].pickedAt),80)}</StageCard>
      <StageCard icon="image" title={ctr(language,"Creating poster")} count={posters.length} empty={ctr(language,"No Channel posters are being created.")}>{posters.length>0&&item(ctr(language,"Poster created from the picked post"),"")}</StageCard>
      <StageCard icon="clock" title={ctr(language,"Waiting for approval")} count={posters.length} empty={ctr(language,"Nothing is waiting for approval.")}>{posters.length>0&&item(ctr(language,"Poster ready for review"),"")}</StageCard>
      <StageCard icon="arrow" title={ctr(language,"Sending to Buffer")} count={0} empty={ctr(language,"Nothing is being sent to Buffer.")}/>
      <StageCard icon="clock" title={ctr(language,"At Buffer waiting for its time")} count={0} empty={ctr(language,"Nothing is waiting at Buffer.")}/>
      <StageCard icon="pause" title={ctr(language,"Paused")} count={0} empty={ctr(language,"Nothing is paused. Pause an item above to hold it where it is.")}/>
    </div>
    <Card className="picked-live-card">
      <div className="report-card-head"><div><h2>{ctr(language,"Every poster picked so far")}</h2><p>{visiblePosts.length} {ctr(language,"posts · newest first · all of this came from your links")}</p></div>{onCheck&&<Button secondary icon="pulse" onClick={onCheck}>{checking?ctr(language,"Checking…"):ctr(language,"Check now")}</Button>}</div>
      {visiblePosts.length?<div className="picked-list">{visiblePosts.slice(0,24).map(p=><a className="picked-row" key={p.id} href={p.postUrl} target="_blank" rel="noreferrer">
        {p.posterUrl?<img src={p.posterUrl} alt={p.caption||p.handle} loading="lazy"/>:<span className="picked-no-poster"><Icon name="image" size={16}/></span>}
        <div><b>{p.authorName||p.handle}</b><small>{p.caption||ctr(language,"This post has no caption.")}</small><em>{platforms[p.platform as keyof typeof platforms]?.name} · {timeAgo(p.postedAt||p.pickedAt)} · {analyzed.includes(p.id)?ctr(language,"analyzed"):ctr(language,"waiting")}</em></div>
        <dl><div><dt>{ctr(language,"Likes")}</dt><dd>{shortCount(p.stats.likes)}</dd></div><div><dt>{ctr(language,"Comments")}</dt><dd>{shortCount(p.stats.comments)}</dd></div><div><dt>{ctr(language,"Plays")}</dt><dd>{shortCount(p.stats.plays)}</dd></div></dl>
      </a>)}</div>:<div className="category-link-empty"><Icon name="search" size={18}/><p>{ctr(language,"Nothing picked yet. Add a link in this category and the first real post appears here.")}</p></div>}
    </Card>
    <Card className={`failed-stage channels-failed ${errors.length?"has-error":""}`}><div className="stage-card-head"><span><Icon name="x" size={18}/></span><h3>{ctr(language,"Failed")}</h3><b>{errors.length}</b></div>{errors.length?<div className="failed-content"><div><LiveBadge status="ERROR" language={language}/><p>{errors[0].message}</p></div><Button secondary onClick={()=>setShowFailed(false)}>{ctr(language,"Hide")}</Button></div>:<p>{ctr(language,"Nothing failed today")}</p>}</Card>
  </div>;
}

function LiveStatus({system="all",language,go,category,onBack,channelCategory,onChannelBack,posts=[],links=[],status,analyzed=[],posters=[],checking=false,onCheck}:{system?:"topics"|"channels"|"all";language:Language;go:(p:Page,w?:Workspace)=>void;category?:Category|null;onBack:()=>void;channelCategory?:ChannelCategory|null;onChannelBack?:()=>void;posts?:PickedPost[];links?:LinkedAccount[];status?:CollectStatus;analyzed?:string[];posters?:string[];checking?:boolean;onCheck?:()=>void}) {
  return system==="all"?<MainLiveStatus language={language} go={go}/>:system==="topics"?<TopicsLiveStatus language={language} category={category} onBack={onBack}/>:<ChannelsLiveStatus language={language} channelCategory={channelCategory} onBack={onChannelBack} posts={posts} links={links} status={status} analyzed={analyzed} posters={posters} checking={checking} onCheck={onCheck}/>;
}

const reportTranslations:Record<Exclude<Language,"en">,Record<string,string>>={
  roman:{
    "Daily Report":"Daily Report","A complete account-by-account summary of today's publishing activity.":"Aaj ki publishing activity ki mukammal account-by-account report.","Export report":"Report export karein","Reporting period":"Reporting period","Today, Dec 13, 2026, 00:00–23:59 Asia/Karachi":"Aaj, 13 Dec 2026, 00:00–23:59 Asia/Karachi","Yesterday, Dec 12, 2026, 00:00–23:59 Asia/Karachi":"Kal, 12 Dec 2026, 00:00–23:59 Asia/Karachi","Today":"Aaj","Yesterday":"Kal","Pick a date":"Date chunein","Live report":"Live report",
    "Posters uploaded today":"Aaj Poster upload hue","Across 7 connected accounts":"7 connected accounts par","Active accounts":"Active accounts","2 accounts are switched off":"2 accounts band hain","Lifetime uploads":"Kul uploads","All currently connected accounts":"Sab connected accounts","Waiting for approval":"Approval ka intezar","Not sent yet":"Abhi nahi bheje","Failed today":"Aaj fail","Nothing failed today":"Aaj kuch fail nahi hua","Retry available":"Retry available",
    "By system":"System ke hisaab se","Topics":"Topics","Channels":"Channels","Posters created":"Poster bane","Approved":"Approved","Uploaded":"Upload hue","Failed":"Fail","Combined total":"Combined total","vs yesterday":"kal se",
    "Today's upload pace":"Aaj ki upload raftaar","Successful uploads by hour":"Har ghante successful uploads","Published":"Published","All":"Sab","No uploads yet today":"Aaj abhi koi upload nahi","Uploads will appear here after Buffer publishes a poster.":"Buffer Poster publish karega to uploads yahan nazar aayenge.",
    "Uploads by account":"Account ke hisaab se uploads","Every connected account is included, even when no poster was uploaded today.":"Har connected account shamil hai, chahe aaj koi Poster upload na hua ho.","Updated 10:01 AM":"10:01 AM par update","Updating…":"Update ho raha hai…","Account":"Account","Status":"Status","Uploaded today":"Aaj upload","Share of today":"Aaj ka hissa","Total uploaded":"Kul upload","Connected":"Connected","Needs reconnect":"Dobara connect karein","Switched off":"Band","accounts":"accounts","No accounts connected":"Koi account connected nahi","Add your Buffer key under Buffer Settings.":"Buffer Settings mein apni Buffer key add karein.","Open Buffer Settings":"Buffer Settings kholein"
  }
};
const rtr=(language:Language,text:string)=>language==="en"?text:(reportTranslations[language][text]||text);
type ReportAccount={name:string;handle:string;status:"Connected"|"Needs reconnect"|"Switched off";today:number;failed:number;total:number;initials:string};

function DailyReport({language,go}:{language:Language;go:(p:Page,w?:Workspace)=>void}){
  const empty=typeof window!=="undefined"&&new URLSearchParams(window.location.search).get("report")==="empty";
  const [loading,setLoading]=useState(true);
  const [period,setPeriod]=useState<"Today"|"Yesterday"|"Pick a date">("Today");
  const [chart,setChart]=useState<"All"|"Topics"|"Channels">("All");
  const [exportOpen,setExportOpen]=useState(false);
  const [refreshing,setRefreshing]=useState(false);
  const [groups,setGroups]=useState<Record<string,boolean>>({linkedin:true,facebook:true,instagram:true,tiktok:true});
  useEffect(()=>{const id=setTimeout(()=>setLoading(false),500);return()=>clearTimeout(id)},[]);
  const accounts:Record<keyof typeof platforms,ReportAccount[]>={
    linkedin:[{name:"Northstar Studio",handle:"Northstar Studio Company",status:"Connected",today:5,failed:0,total:128,initials:"NS"},{name:"Areeb’s Profile",handle:"Areeb Khan",status:"Connected",today:2,failed:0,total:84,initials:"AK"},{name:"Future Lab",handle:"Future Lab Page",status:"Connected",today:1,failed:0,total:46,initials:"FL"}],
    facebook:[{name:"Areeb’s Page",handle:"Areeb Khan Digital",status:"Connected",today:2,failed:0,total:71,initials:"AP"},{name:"Product Community",handle:"Product Builders PK",status:"Switched off",today:0,failed:0,total:29,initials:"PB"}],
    instagram:[{name:"Northstar Visuals",handle:"@northstar.visuals",status:"Connected",today:4,failed:0,total:96,initials:"NV"},{name:"Design Notes",handle:"@designnotes.pk",status:"Connected",today:1,failed:0,total:52,initials:"DN"},{name:"Creative Supply",handle:"@creativesupply",status:"Needs reconnect",today:0,failed:1,total:63,initials:"CS"}],
    tiktok:[{name:"Product Pulse",handle:"@productpulse",status:"Connected",today:2,failed:0,total:38,initials:"PP"},{name:"Areeb Creates",handle:"@areebcreates",status:"Switched off",today:0,failed:0,total:21,initials:"AC"}]
  };
  const chartData={All:[0,1,0,2,1,2,1,3,2,2,2,1],Topics:[0,0,0,1,0,1,0,1,0,1,0,0],Channels:[0,1,0,1,1,1,1,2,2,1,2,1]}[chart];
  const dateText=period==="Today"?"Today, Dec 13, 2026, 00:00–23:59 Asia/Karachi":period==="Yesterday"?"Yesterday, Dec 12, 2026, 00:00–23:59 Asia/Karachi":"Dec 10, 2026, 00:00–23:59 Asia/Karachi";
  if(loading)return <ReportLoading/>;
  return <div className="report-page">
    <div className="report-header"><div><h1>{rtr(language,"Daily Report")}</h1><p>{rtr(language,"A complete account-by-account summary of today's publishing activity.")}</p></div><div className="export-wrap"><Button secondary icon="file" onClick={()=>setExportOpen(!exportOpen)}>{rtr(language,"Export report")}</Button>{exportOpen&&<div className="export-menu"><button onClick={()=>setExportOpen(false)}>PDF</button><button onClick={()=>setExportOpen(false)}>CSV</button></div>}</div></div>
    <Card className="period-bar"><span><Icon name="clock"/></span><div><small>{rtr(language,"Reporting period")}</small><b>{rtr(language,dateText)}</b></div><div className="day-arrows"><button onClick={()=>setPeriod("Yesterday")}><Icon name="back" size={18}/></button><button onClick={()=>setPeriod("Today")}><Icon name="arrow" size={18}/></button></div><div className="period-tabs">{(["Today","Yesterday","Pick a date"] as const).map(x=><button className={period===x?"active":""} onClick={()=>setPeriod(x)} key={x}>{rtr(language,x)}</button>)}</div>{period==="Today"&&<span className="live-report-chip"><i/>{rtr(language,"Live report")}</span>}</Card>
    <div className="report-summary">{[["Posters uploaded today",empty?0:17,"Across 7 connected accounts"],["Active accounts",empty?0:7,"2 accounts are switched off"],["Lifetime uploads",empty?0:628,"All currently connected accounts"],["Waiting for approval",empty?0:8,"Not sent yet"],["Failed today",empty?0:1,empty?"Nothing failed today":"Retry available"]].map(x=><Card className="report-stat" key={x[0]}><span>{rtr(language,x[0])}</span><strong>{x[1]}</strong><small>{rtr(language,x[2])}</small></Card>)}</div>
    <Card className="by-system-card"><div className="report-card-head"><div><h2>{rtr(language,"By system")}</h2></div><span>{rtr(language,"Combined total")}: {empty?0:17}</span></div><div className="system-report-columns"><SystemReport title="Topics" system="B" values={empty?[0,0,0,0]:[8,5,4,0]} language={language}/><SystemReport title="Channels" system="A" values={empty?[0,0,0,0]:[18,13,13,1]} language={language}/></div></Card>
    <Card className="pace-card"><div className="report-card-head"><div><h2>{rtr(language,"Today's upload pace")}</h2><p>{rtr(language,"Successful uploads by hour")}</p></div><div className="chart-actions"><div className="chart-legend"><span><i/>{rtr(language,"Published")}</span><span><i/>{rtr(language,"Failed")}</span></div><div className="report-segment">{(["All","Topics","Channels"] as const).map(x=><button className={chart===x?"active":""} onClick={()=>setChart(x)} key={x}>{rtr(language,x)}</button>)}</div></div></div>{empty?<ReportEmpty icon="pulse" title={rtr(language,"No uploads yet today")} text={rtr(language,"Uploads will appear here after Buffer publishes a poster.")}/>:<HourlyChart data={chartData}/>}</Card>
    <Card className="accounts-report-card"><div className="report-card-head"><div><h2>{rtr(language,"Uploads by account")}</h2><p>{rtr(language,"Every connected account is included, even when no poster was uploaded today.")}</p></div><button className="refresh-label" onClick={()=>{setRefreshing(true);setTimeout(()=>setRefreshing(false),700)}}><Icon name="pulse" size={16}/>{rtr(language,refreshing?"Updating…":"Updated 10:01 AM")}</button></div>{empty?<ReportEmpty icon="channel" title={rtr(language,"No accounts connected")} text={rtr(language,"Add your Buffer key under Buffer Settings.")} action={<Button onClick={()=>go("settings")}>{rtr(language,"Open Buffer Settings")}</Button>}/>:<div className="account-groups"><div className="account-table-head"><span>{rtr(language,"Account")}</span><span>{rtr(language,"Status")}</span><span>{rtr(language,"Uploaded today")}</span><span>{rtr(language,"Share of today")}</span><span>{rtr(language,"Failed")}</span><span>{rtr(language,"Total uploaded")}</span></div>{(Object.keys(platforms) as (keyof typeof platforms)[]).map(id=><ReportPlatform key={id} id={id} rows={accounts[id]} open={groups[id]} setOpen={()=>setGroups({...groups,[id]:!groups[id]})} language={language}/>)}</div>}</Card>
  </div>;
}
function SystemReport({title,system,values,language}:{title:string;system:"A"|"B";values:number[];language:Language}){return <div className="system-report"><div><span><Icon name={system==="B"?"spark":"channel"} size={18}/></span><h3>{rtr(language,title)} <small>SYSTEM {system}</small></h3></div><div>{[["Posters created",values[0]],["Approved",values[1]],["Uploaded",values[2]],["Failed",values[3]]].map((x,i)=><div key={x[0]}><span>{rtr(language,x[0])}</span><strong>{x[1]}</strong><small>{i===3?(values[i]?" +1 ":" 0 "):`+${Math.max(0,values[i]-(system==="B"?[6,4,3,0][i]:[14,10,10,0][i]))}`} {rtr(language,"vs yesterday")}</small></div>)}</div></div>}
function HourlyChart({data}:{data:number[]}){const max=Math.max(...data,1);return <div className="hourly-chart"><div className="chart-grid">{data.map((v,i)=><div className="hour-column" key={i}><div><i className="published" style={{height:`${Math.max(v?8:2,(v/max)*100)}%`}}/><i className="failed" style={{height:i===5?"18%":"2%"}}/></div><span>{i*2}:00</span></div>)}</div></div>}
function ReportPlatform({id,rows,open,setOpen,language}:{id:keyof typeof platforms;rows:ReportAccount[];open:boolean;setOpen:()=>void;language:Language}){return <section className="report-platform"><button className="report-platform-head" onClick={setOpen}><PlatformMark id={id}/><b>{platforms[id].name}</b><span>{rows.length} {rtr(language,"accounts")}</span><Icon name={open?"x":"plus"} size={18}/></button>{open&&<div className="report-account-rows">{[...rows].sort((a,b)=>b.today-a.today).map(r=><div className="report-account-row" key={r.name}><div className="report-account"><span>{r.initials}</span><div><b>{r.name}</b><small>{r.handle}</small></div></div><ReportStatus status={r.status} language={language}/><strong>{r.today}</strong><div className="share-cell"><i><span style={{width:`${Math.round((r.today/17)*100)}%`}}/></i><small>{Math.round((r.today/17)*100)}%</small></div><strong className={r.failed?"failed":""}>{r.failed}</strong><strong>{r.total}</strong></div>)}</div>}</section>}
function ReportStatus({status,language}:{status:ReportAccount["status"];language:Language}){return <span className={`report-status ${status==="Connected"?"connected":status==="Needs reconnect"?"warning":"off"}`}><i/>{rtr(language,status)}</span>}
function ReportEmpty({icon,title,text,action}:{icon:string;title:string;text:string;action?:React.ReactNode}){return <div className="report-empty"><span><Icon name={icon} size={20}/></span><b>{title}</b><p>{text}</p>{action}</div>}
function ReportLoading(){return <div className="report-page report-loading"><i className="head"/><i className="period"/><div>{[1,2,3,4,5].map(x=><i key={x}/>)}</div><i className="system"/><i className="chart"/><i className="table"/></div>}

function TopicsDailyReport({language,category,onBack}:{language:Language;category?:Category|null;onBack:()=>void}){
  const empty=typeof window!=="undefined"&&new URLSearchParams(window.location.search).get("report")==="empty";
  const [loading,setLoading]=useState(true);
  const [period,setPeriod]=useState<"Today"|"Yesterday"|"Pick a date">("Today");
  const [exportOpen,setExportOpen]=useState(false);
  useEffect(()=>{const id=setTimeout(()=>setLoading(false),450);return()=>clearTimeout(id)},[]);
  if(loading)return <ReportLoading/>;
  const p=category?categoryProfile(category):null;
  const stats:[string,number,string][]=p
    ?[["Topics researched",p.researched,"+2 vs yesterday"],["Posters created",p.posters,"+2 vs yesterday"],["Approved",p.approved,"+2 vs yesterday"],["Uploaded",p.uploaded,"+1 vs yesterday"],["Failed",p.failed,"1 retry available"]]
    :[["Topics researched",10,"+2 vs yesterday"],["Posters created",8,"+2 vs yesterday"],["Approved",6,"+2 vs yesterday"],["Uploaded",4,"+1 vs yesterday"],["Failed",1,"1 retry available"]];
  const rows=p?p.topics.slice(0,4):[["AI agents in 2026",2,1,0],["Sustainable cities in 2026",2,1,0],["Workplace learning trends",2,1,0],["Creator economy outlook",2,1,1]];
  const topicRows=rows.map(r=>[r[0],Number(r[1]),Number(r[2])||1,0] as [string,number,number,number]);
  const accounts:[keyof typeof platforms,string,string,number][]=p?p.accounts:[["linkedin","Northstar Studio","NS",2],["facebook","Areeb’s Page","AP",1],["instagram","Northstar Visuals","NV",1],["tiktok","Product Pulse","PP",0]];
  const sourceRows=p?p.sourceRows.map(r=>[r[0],r[1]] as [string,number]):[["Google News",14],["Wikipedia",8],["Industry publications",10],["Research journals",6]] as [string,number][];
  const references=p?sourceRows.reduce((t,r)=>t+r[1],0):38;
  const totalUploads=accounts.reduce((t,a)=>t+a[3],0);
  const pace=p?[0,0,0,Math.min(1,p.uploaded),0,1,0,1,0,Math.max(0,p.uploaded-2),0,0]:[0,0,0,1,0,1,0,1,0,1,0,0];
  const dateText=period==="Today"?"Today, March 2, 2026, 00:00–23:59 Asia/Karachi":period==="Yesterday"?"Yesterday, March 1, 2026, 00:00–23:59 Asia/Karachi":"February 26, 2026, 00:00–23:59 Asia/Karachi";
  const scope=category?category.name:"System B";
  return <div className="report-page topics-report">
    {category&&<CategoryBanner category={category} language={language} onBack={onBack}/>}
    <div className="report-header"><div><span className="eyebrow">{category?`${category.name} · ${ttr(language,"Daily Report")}`:"System B · Topics only"}</span><h1>{category?`${category.name} ${ttr(language,"Daily Report")}`:ttr(language,"Topics Daily Report")}</h1><p>{category?`${ttr(language,"Every number below belongs to")} ${category.name} ${ttr(language,"only.")}`:ttr(language,"A complete System B summary for the selected reporting period.")}</p></div><div className="export-wrap"><Button secondary icon="file" onClick={()=>setExportOpen(!exportOpen)}>{ttr(language,"Export report")}</Button>{exportOpen&&<div className="export-menu"><button onClick={()=>setExportOpen(false)}>PDF</button><button onClick={()=>setExportOpen(false)}>CSV</button></div>}</div></div>
    <Card className="period-bar"><span><Icon name="clock"/></span><div><small>{ttr(language,"Reporting period")}</small><b>{dateText}</b></div><div className="day-arrows"><button onClick={()=>setPeriod("Yesterday")}><Icon name="back" size={18}/></button><button onClick={()=>setPeriod("Today")}><Icon name="arrow" size={18}/></button></div><div className="period-tabs">{(["Today","Yesterday","Pick a date"] as const).map(x=><button className={period===x?"active":""} onClick={()=>setPeriod(x)} key={x}>{ttr(language,x)}</button>)}</div><span className="live-report-chip"><i/>{scope}</span></Card>
    {empty?<Card><ReportEmpty icon="file" title={ttr(language,"No Topics report data")} text={ttr(language,"Completed Topics activity will appear here.")}/></Card>:<>
      <div className="report-summary">{stats.map(x=><Card className="report-stat" key={x[0]}><span>{ttr(language,x[0])}</span><strong>{x[1]}</strong><small>{x[2].replace("vs yesterday",ttr(language,"vs yesterday"))}</small></Card>)}</div>
      <Card className="pace-card"><div className="report-card-head"><div><h2>{ttr(language,"Today's upload pace")}</h2><p>{scope} · {ttr(language,"successful uploads by hour")}</p></div><div className="chart-legend"><span><i/>{ttr(language,"Uploaded")}</span><span><i/>{ttr(language,"Failed")}</span></div></div><HourlyChart data={pace}/></Card>
      <div className="topics-report-grid"><Card className="topics-by-topic"><div className="report-card-head"><div><h2>{ttr(language,"By topic")}</h2><p>{scope} · March 2, 2026</p></div></div><div className="topics-report-table"><div><span>{ttr(language,"Topic")}</span><span>{ttr(language,"Posters made")}</span><span>{ttr(language,"Uploaded")}</span><span>{ttr(language,"Failed")}</span></div>{topicRows.map(r=><div key={r[0]}><b>{r[0]}</b><span>{r[1]}</span><span>{r[2]}</span><span className={r[3]?"failed":""}>{r[3]}</span></div>)}</div></Card><Card className="topics-source-report"><div className="report-card-head"><div><h2>{ttr(language,"By research source")}</h2><p>{references} {ttr(language,"references used")}</p></div></div><SourceBars language={language} rows={sourceRows}/></Card></div>
      <Card className="topics-uploaded-card"><div className="report-card-head"><div><h2>{ttr(language,"Uploaded to")}</h2><p>{scope} · {ttr(language,"target accounts grouped by platform")}</p></div><span>{totalUploads} {ttr(language,"total")}</span></div><div className="topics-upload-groups">{accounts.map(([id,name,initials,count])=><section key={id}><div className="topics-upload-platform"><PlatformMark id={id}/><b>{platforms[id].name}</b></div><div className="topics-upload-account"><span>{initials}</span><div><b>{name}</b><small>{ttr(language,"Target account")}</small></div><strong>{count} {ttr(language,"Uploads")}</strong></div></section>)}</div></Card>
    </>}
  </div>;
}

function WorkspaceReport({ data, language }: { data: ChannelData; language: Language }) {
  const [chosen, choose] = useState("");
  const [menu, setMenu] = useState(false);
  const date = chosen || data.today;
  const yesterday = shiftDay(date, -1);
  const ids = Object.keys(platforms) as (keyof typeof platforms)[];
  const metrics = (posts: PickedPost[], day: string, platform?: string) => {
    const m = data.count(posts, day);
    return [
      m.picked,
      m.analyzed,
      m.posters,
      m.approved,
      m.failed + data.linkFailures(day, platform).length,
    ];
  };
  const labels = ["Posts picked up", "Analyzed", "Posters created", "Approved", "Failed"];
  const totals = metrics(data.posts, date),
    previous = metrics(data.posts, yesterday);
  const groups = ids.map((id) => ({
    id,
    counts: metrics(
      data.posts.filter((p) => p.platform === id),
      date,
      id,
    ),
  }));
  const sources = new Map<string, { name: string; platform: string; posts: PickedPost[] }>();
  for (const p of data.posts) {
    if (!sources.has(p.linkId))
      sources.set(p.linkId, { platform: p.platform, name: p.handle, posts: [] });
    sources.get(p.linkId)!.posts.push(p);
  }
  const rows = [...sources]
    .map(([id, g]) => ({ id, ...g, counts: data.count(g.posts, date) }))
    .filter(({ counts: m }) => m.picked || m.posters || m.analyzed || m.approved || m.failed);
  const hourly = Array<number>(24).fill(0);
  const hour = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Karachi",
    hour: "2-digit",
    hourCycle: "h23",
  });
  for (const p of data.posts)
    if (channelDay(p.pickedAt) === date) hourly[Number(hour.format(new Date(p.pickedAt)))]++;
  const csv = () => {
    const records = [
      ["Date (PKT)", "Platform", "Scope", ...labels],
      [date, "All", "Total", ...totals],
      ...groups.map((g) => [date, platforms[g.id].name, "Platform", ...g.counts]),
      ...rows.map(({ name, platform, counts: m }) => [
        date,
        platform,
        name,
        m.picked,
        m.analyzed,
        m.posters,
        m.approved,
        m.failed,
      ]),
      [],
      ["Hour (PKT)", "Picks"],
      ...hourly.map((n, i) => [i + ":00", n]),
    ];
    const quote = (v: string | number) =>
      '"' +
      String(v)
        .replace(/^[=+@\-\t\r]/, "'$&")
        .replaceAll('"', '""') +
      '"';
    const file = new Blob(
      ["\ufeff" + records.map((row) => row.map(quote).join(",")).join("\r\n")],
      { type: "text/csv;charset=utf-8" },
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(file);
    a.download = "channels-" + date + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    setMenu(false);
  };
  return (
    <div className="report-page channels-report workspace-report">
      <div className="report-header">
        <div>
          <span className="eyebrow">System A · Channels only</span>
          <h1>{ctr(language, "Channels Daily Report")}</h1>
          <p>
            Recorded activity across all channel categories. Failures include recorded link checks
            and failed edits.
          </p>
        </div>
        <div className="export-wrap">
          <Button secondary icon="file" onClick={() => setMenu(!menu)}>
            Export report
          </Button>
          {menu && (
            <div className="export-menu">
              <button
                onClick={() => {
                  setMenu(false);
                  window.print();
                }}
              >
                Print / PDF
              </button>
              <button onClick={csv}>CSV</button>
            </div>
          )}
        </div>
      </div>
      <Card className="period-bar">
        <span>
          <Icon name="clock" />
        </span>
        <div>
          <small>Reporting period</small>
          <b>{date} · 00:00–23:59 Asia/Karachi</b>
        </div>
        <div className="day-arrows">
          <button aria-label="Previous day" onClick={() => choose(yesterday)}>
            <Icon name="back" />
          </button>
          <button
            aria-label="Next day"
            disabled={date >= data.today}
            onClick={() => choose(shiftDay(date, 1))}
          >
            <Icon name="arrow" />
          </button>
        </div>
        <div className="period-tabs">
          <button className={date === data.today ? "active" : ""} onClick={() => choose("")}>
            Today
          </button>
          <button
            className={date === shiftDay(data.today, -1) ? "active" : ""}
            onClick={() => choose(shiftDay(data.today, -1))}
          >
            Yesterday
          </button>
          <input
            type="date"
            aria-label="Pick a date"
            max={data.today}
            value={date}
            onChange={(e) => {
              if (e.target.validity.valid && e.target.value.length === 10) choose(e.target.value);
            }}
          />
        </div>
        <span className="live-report-chip">System A</span>
      </Card>
      <div className="report-summary">
        {labels.map((label, i) => (
          <Card className="report-stat" key={label}>
            <span>{ctr(language, label)}</span>
            <strong>{totals[i]}</strong>
            <small>
              {totals[i] > previous[i] ? "+" : ""}
              {totals[i] - previous[i]} vs previous day
            </small>
          </Card>
        ))}
      </div>
      <Card className="channels-platform-report">
        <div className="report-card-head">
          <div>
            <h2>By platform</h2>
            <p>{date} · All categories</p>
          </div>
        </div>
        <div className="channel-report-platforms">
          {groups.map(({ id, counts }) => (
            <section key={id}>
              <div>
                <PlatformMark id={id} />
                <b>{platforms[id].name}</b>
              </div>
              <dl>
                {labels.map((label, i) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{counts[i]}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </Card>
      <Card className="pace-card">
        <div className="report-card-head">
          <div>
            <h2>Posts picked by hour</h2>
            <p>Asia/Karachi · Upload data unavailable</p>
          </div>
        </div>
        {totals[0] ? (
          <div className="channel-hours">
            {hourly.map((n, i) => (
              <div key={i} title={i + ":00 · " + n + " picked"}>
                <strong>{n || ""}</strong>
                <i style={{ height: (140 * n) / Math.max(...hourly) + "px" }} />
                <small>{String(i).padStart(2, "0")}</small>
              </div>
            ))}
          </div>
        ) : (
          <p>No posts picked on this date.</p>
        )}
      </Card>
      <Card className="channels-source-report">
        <div className="report-card-head">
          <h2 id="source-profile-heading">By source profile / ID</h2>
        </div>
        <div className="channels-source-table" tabIndex={0} role="region" aria-labelledby="source-profile-heading">
          <div>
            <span>Platform</span>
            <span>Profile / ID</span>
            <span>Picked up</span>
            <span>Analyzed</span>
            <span>Posters created</span>
          </div>
          {rows.map((g) => (
            <div key={g.id}>
              <span>{platforms[g.platform as keyof typeof platforms]?.name}</span>
              <b>{g.name}</b>
              <span>{g.counts.picked}</span>
              <span>{g.counts.analyzed}</span>
              <span>{g.counts.posters}</span>
            </div>
          ))}
        </div>
        {!rows.length && <p>No recorded post activity for this date.</p>}
      </Card>
    </div>
  );
}

function ChannelsDailyReport({language,category,onBack}:{language:Language;category?:ChannelCategory|null;onBack?:()=>void}){
  const empty=typeof window!=="undefined"&&new URLSearchParams(window.location.search).get("report")==="empty";
  const [loading,setLoading]=useState(true);
  const [period,setPeriod]=useState<"Today"|"Yesterday"|"Pick a date">("Today");
  const [exportOpen,setExportOpen]=useState(false);
  useEffect(()=>{const id=setTimeout(()=>setLoading(false),450);return()=>clearTimeout(id)},[]);
  if(loading)return <ReportLoading/>;
  const cp=category?channelCategoryProfile(category):null;
  const stats:[string,number,string][]=cp?[["Posts picked up",cp.picked,"+7 vs yesterday"],["Analyzed",cp.analyzed,"+6 vs yesterday"],["Posters created",cp.posters,"+4 vs yesterday"],["Uploaded",cp.uploaded,"+3 vs yesterday"],["Failed",cp.failed,"1 retry available"]]:[["Posts picked up",28,"+7 vs yesterday"],["Analyzed",24,"+6 vs yesterday"],["Posters created",18,"+4 vs yesterday"],["Uploaded",13,"+3 vs yesterday"],["Failed",1,"1 retry available"]];
  const byPlatform:Record<keyof typeof platforms,[number,number,number,number]>={linkedin:[10,9,7,5],facebook:[6,5,4,3],instagram:[8,7,5,4],tiktok:[4,3,2,1]};
  const platformData:Record<keyof typeof platforms,[number,number,number,number]>={linkedin:[0,0,0,0],facebook:[0,0,0,0],instagram:[0,0,0,0],tiktok:[0,0,0,0]};
  if(cp)cp.perPlatform.forEach(([id,a,b,c,d])=>{platformData[id]=[a,b,c,d]});
  const chartData=cp?platformData:byPlatform;
  const sourceRows:[keyof typeof platforms,string,number,number,number][]=cp?cp.profileRows.map(r=>[r[0],r[1],Number(r[2]),Number(r[3]),Number(r[4])]):[["linkedin","Future of Work Lab",6,6,5],["linkedin","Design Forward",4,3,2],["facebook","Areeb’s Page",6,5,4],["instagram","@studioculture",8,7,5],["tiktok","@productpulse",4,3,2]];
  const accounts:[keyof typeof platforms,string,string,number][]=cp?cp.accounts:[["linkedin","Northstar Studio","NS",5],["facebook","Areeb’s Page","AP",3],["instagram","Northstar Visuals","NV",4],["tiktok","Product Pulse","PP",1]];
  const totalUploads=accounts.reduce((t,a)=>t+a[3],0);
  const dateText=period==="Today"?"Today, March 2, 2026, 00:00–23:59 Asia/Karachi":period==="Yesterday"?"Yesterday, March 1, 2026, 00:00–23:59 Asia/Karachi":"February 26, 2026, 00:00–23:59 Asia/Karachi";
  const scope=category?category.name:"System A";
  return <div className="report-page channels-report">{category&&<ChannelCategoryBanner category={category} language={language} onBack={onBack||(()=>{})}/>}<div className="report-header"><div><span className="eyebrow">{category?`${category.name} · ${ctr(language,"Daily Report")}`:"System A · Channels only"}</span><h1>{category?`${category.name} ${ctr(language,"Daily Report")}`:ctr(language,"Channels Daily Report")}</h1><p>{category?`${ctr(language,"Every number below belongs to")} ${category.name} ${ctr(language,"only.")}`:ctr(language,"A complete System A summary with every platform kept separate.")}</p></div><div className="export-wrap"><Button secondary icon="file" onClick={()=>setExportOpen(!exportOpen)}>{ctr(language,"Export report")}</Button>{exportOpen&&<div className="export-menu"><button onClick={()=>setExportOpen(false)}>PDF</button><button onClick={()=>setExportOpen(false)}>CSV</button></div>}</div></div>
    <Card className="period-bar"><span><Icon name="clock"/></span><div><small>{ctr(language,"Reporting period")}</small><b>{dateText}</b></div><div className="day-arrows"><button onClick={()=>setPeriod("Yesterday")}><Icon name="back" size={18}/></button><button onClick={()=>setPeriod("Today")}><Icon name="arrow" size={18}/></button></div><div className="period-tabs">{(["Today","Yesterday","Pick a date"] as const).map(x=><button className={period===x?"active":""} onClick={()=>setPeriod(x)} key={x}>{ctr(language,x)}</button>)}</div><span className="live-report-chip"><i/>{scope}</span></Card>
    {empty?<Card><ReportEmpty icon="channel" title={ctr(language,"No Channels report data")} text={ctr(language,"Completed Channel activity will appear here.")}/></Card>:<>
      <div className="report-summary">{stats.map(x=><Card className="report-stat" key={x[0]}><span>{ctr(language,x[0])}</span><strong>{x[1]}</strong><small>{x[2].replace("vs yesterday",ctr(language,"vs yesterday"))}</small></Card>)}</div>
      <Card className="channels-platform-report"><div className="report-card-head"><div><h2>{ctr(language,"By platform")}</h2><p>March 2, 2026 · {scope}</p></div></div><div className="channel-report-platforms">{(Object.keys(platforms) as (keyof typeof platforms)[]).map(id=>{const d=chartData[id];return <section key={id}><div><PlatformMark id={id}/><b>{platforms[id].name}</b></div><dl><div><dt>{ctr(language,"Picked up")}</dt><dd>{d[0]}</dd></div><div><dt>{ctr(language,"Analyzed")}</dt><dd>{d[1]}</dd></div><div><dt>{ctr(language,"Posters created")}</dt><dd>{d[2]}</dd></div><div><dt>{ctr(language,"Uploaded")}</dt><dd>{d[3]}</dd></div></dl></section>})}</div></Card>
      <Card className="pace-card"><div className="report-card-head"><div><h2>{ctr(language,"Today's upload pace")}</h2><p>{ctr(language,"Successful Channel uploads by hour")}</p></div><div className="chart-legend"><span><i/>{ctr(language,"Uploaded")}</span><span><i/>{ctr(language,"Failed")}</span></div></div><HourlyChart data={[0,1,0,1,1,1,1,2,2,1,2,1]}/></Card>
      <Card className="channels-source-report"><div className="report-card-head"><div><h2>{ctr(language,"By source profile / ID")}</h2><p>Every source remains attached to its own platform</p></div></div><div className="channels-source-table"><div><span>{ctr(language,"Platform")}</span><span>{ctr(language,"Profile / ID")}</span><span>{ctr(language,"Posts picked up")}</span><span>{ctr(language,"Analyzed")}</span><span>{ctr(language,"Posters created")}</span></div>{sourceRows.map(r=><div key={r[0]+r[1]}><span>{platforms[r[0]].name}</span><b>{r[1]}</b><span>{r[2]}</span><span>{r[3]}</span><span>{r[4]}</span></div>)}</div></Card>
      <Card className="channels-uploaded-card"><div className="report-card-head"><div><h2>{ctr(language,"Uploaded to")}</h2><p>{ctr(language,"Target accounts grouped by platform")}</p></div><span>{totalUploads} {ctr(language,"total")}</span></div><div className="topics-upload-groups">{accounts.map(([id,name,initials,count])=><section key={id}><div className="topics-upload-platform"><PlatformMark id={id}/><b>{platforms[id].name}</b></div><div className="topics-upload-account"><span>{initials}</span><div><b>{name}</b><small>{ctr(language,"Target account")}</small></div><strong>{count} {ctr(language,"Uploads")}</strong></div></section>)}</div></Card>
    </>}
  </div>;
}

function Help() {
  const [open,setOpen]=useState(0);
  const faqs=["How does poster approval work?","Can I keep platform data separate?","How often are competitor profiles checked?","Can I connect multiple owned accounts?"];
  return <><PageHeader title="How can we help?" text="Quick guides and answers for getting the most from your posting agent."/><div className="help-search"><Icon name="search"/><input placeholder="Search guides and FAQs"/><span>⌘ K</span></div>
    <div className="guide-grid">{[["spark","Create your first topic","Research an idea and generate your first poster."],["channel","Monitor competitors","Add profiles and analyze their newest posts."],["check","Set up approvals","Choose manual review or automatic publishing."]].map(x=><Card key={x[1]}><span className="icon-box"><Icon name={x[0]}/></span><h3>{x[1]}</h3><p>{x[2]}</p><button className="text-btn">Read guide <Icon name="arrow" size={14}/></button></Card>)}</div>
    <Card className="faq"><h2>Frequently asked questions</h2>{faqs.map((q,i)=><button onClick={()=>setOpen(open===i?-1:i)} key={q}><div><b>{q}</b><Icon name={open===i?"x":"plus"} size={16}/></div>{open===i&&<p>{i===0?"With manual approval enabled, every generated poster waits in Approvals and is also sent to your approval email. Auto-approve can be changed globally at any time.":"Yes. Each platform has its own profiles, posts, analyses, generated posters, and publishing destinations."}</p>}</button>)}</Card>
  </>;
}

const mainNav = [["dashboard","grid","Dashboard"],["topics","spark","Topics"],["channels","channel","Channels / Accounts"],["approvals","check","Approvals"],["live","pulse","Live Status"],["daily","file","Daily Report"],["settings","gear","Settings"],["help","help","Help Center"]];
const categoryNav = [["topic-overview","grid","Dashboard"],["new-topic","plus","New Topic"],["notes","file","Research Notes"],["posters","image","Posters"],["live","pulse","Live Status"],["daily","file","Daily Report"],["history","clock","History"]];
const topicNav = [["categories","grid","Categories"],["topic-overview","grid","Dashboard"],["notes","file","Research Notes"],["posters","image","Posters"],["live","pulse","Live Status"],["daily","file","Daily Report"],["history","clock","History"]];
const channelNav = [["channel-categories","grid","Categories"],["channel-overview","grid","Dashboard"],["accounts","link","Accounts & links"],["live","pulse","Live Status"],["daily","file","Daily Report"]];
const channelCategoryNav = [["channel-overview","grid","Dashboard"],["analysis","spark","Editing Rule"],["live","pulse","Live Status"],["daily","file","Daily Report"]];

export default function App() {
  const [workspace,setWorkspace]=useState<Workspace>("main");
  const [page,setPage]=useState<Page>("dashboard");
  const [autoSince,enableAuto]=useState(0);
  const auto=!!autoSince;
  const setAuto=(enabled:boolean)=>enableAuto(enabled?Date.now():0);
  const [menu,setMenu]=useState(false);
  const [accountsFocus,setAccountsFocus]=useState<keyof typeof platforms|"All">("All");
  const [linkedAccounts,setLinkedAccounts]=useState<LinkedAccount[]>(savedChannelLinks);
  const [channelStorageError,setChannelStorageError]=useState(false);
  const [focusedId,setFocusedId]=useState<string|null>(null);
  const [categories,setCategories]=useState<Category[]>(()=>{try{const saved=localStorage.getItem("apa-categories");return saved?JSON.parse(saved) as Category[]:seedCategories}catch{return seedCategories}});
  const [activeCategoryId,setActiveCategoryId]=useState<string|null>(null);
  const [channelCategories,setChannelCategories]=useState<ChannelCategory[]>(savedChannelCategories);
  const [activeChannelCategoryId,setActiveChannelCategoryId]=useState<string|null>(null);
  const [drafts,setDrafts]=useState<PosterDraft[]>(()=>{try{const saved=localStorage.getItem("apa-drafts");return saved?JSON.parse(saved) as PosterDraft[]:[]}catch{return []}});
  const activeCategory=categories.find(c=>c.id===activeCategoryId)||null;
  const activeChannelCategory=channelCategories.find(c=>c.id===activeChannelCategoryId)||null;
  // Real picked posts, shared by every page inside a channel category.
  const {posts:pickedPosts,status:collectStatus,checking:collectChecking,checkNow,pickError,picksReady}=usePickedPosts(linkedAccounts,workspace==="channel-category"&&activeChannelCategory?.id==="cricket"&&page==="live",(workspace==="channels"||workspace==="main")&&page==="live");
  const {analyzed,posters}=useWorkCounts();

  const linkedPosts = activeChannelCategory ? linkedAccounts.filter(a => a.categoryId === activeChannelCategory.id) : [];
  const [theme,setTheme]=useState<Theme>(()=>{const saved=localStorage.getItem("apa-theme") as Theme|null;return saved||((window.matchMedia&&window.matchMedia("(prefers-color-scheme: light)").matches)?"light":"dark")});
  const [language,setLanguage]=useState<Language>(()=>{const saved=localStorage.getItem("apa-language");return saved==="roman"?"roman":"en"});
  useEffect(()=>{document.documentElement.dataset.theme=theme;localStorage.setItem("apa-theme",theme)},[theme]);
  useEffect(()=>{document.documentElement.lang="en";document.documentElement.dir="ltr";localStorage.setItem("apa-language",language)},[language]);
  useEffect(()=>{try{localStorage.setItem("apa-categories",JSON.stringify(categories))}catch{}},[categories]);
  useEffect(()=>{try{localStorage.setItem("apa-drafts",JSON.stringify(drafts))}catch{}},[drafts]);
  useEffect(()=>{
    try{
      localStorage.setItem("apa-channel-categories",JSON.stringify(channelCategories))
      localStorage.setItem("apa-links",JSON.stringify(linkedAccounts))
      setChannelStorageError(false)
    }catch{setChannelStorageError(true)}
  },[channelCategories,linkedAccounts]);
  const [selection,select]=useState("");
  const currentScreen={workspace,page,activeCategoryId,activeChannelCategoryId,accountsFocus,focusedId,selection};
  type Screen=typeof currentScreen;
  function visit(changes:Partial<Screen>){
    const next={...currentScreen,...changes};
    setWorkspace(next.workspace);
    setPage(next.page);
    setActiveCategoryId(next.activeCategoryId);
    setActiveChannelCategoryId(next.activeChannelCategoryId);
    setAccountsFocus(next.accountsFocus);
    setFocusedId(next.focusedId);
    select(next.selection);
    setMenu(false);
    window.scrollTo(0,0);
  }
  function home(){
    visit({workspace:"main",page:"dashboard",activeCategoryId:null,activeChannelCategoryId:null,accountsFocus:"All",focusedId:null,selection:""});
  }
  const openCategory=(c:Category)=>visit({activeCategoryId:c.id,workspace:"category",page:"topic-overview"});
  const backToCategories=()=>visit({workspace:"topics",page:"categories",activeCategoryId:null});
  const openChannelCategory=(c:ChannelCategory)=>visit({activeChannelCategoryId:c.id,workspace:"channel-category",page:"channel-overview",selection:""});
  const backToChannelCategories=()=>visit({workspace:"channels",page:"channel-categories",activeChannelCategoryId:null});
  function goBack(){
    if(workspace==="category" || (workspace==="topics" && page!=="categories")) return backToCategories();
    if(workspace==="channel-category" || (workspace==="channels" && page!=="channel-categories")) return backToChannelCategories();
    home();
  }
  const openAccounts=(f:keyof typeof platforms|"All",id?:string)=>visit({accountsFocus:f,focusedId:id||null,page:"accounts"});
  const go=(p:Page,w?:Workspace)=>{
    if(p==="approvals")return visit({workspace:"main",page:p});
    if(w==="topics"||(!w&&p==="topics"))return backToCategories();
    if(w==="category")return visit({workspace:w,page:"topic-overview"});
    if(w==="channel-category")return visit({workspace:w,page:"channel-overview"});
    if(!w&&(p==="channels"||p==="channel-categories"))return backToChannelCategories();
    visit({page:p,workspace:w||workspace,...(p==="accounts"?{accountsFocus:"All" as const,focusedId:null}:{})});
  };
  const nav=workspace==="main"?mainNav:workspace==="topics"?topicNav:workspace==="category"?categoryNav:workspace==="channel-category"?channelCategoryNav:channelNav;
  const cricket=workspace==="channel-category"&&activeChannelCategory?.id==="cricket";
  const reviews=useReviews(cricket||workspace==="main"||workspace==="channels"||workspace==="channel-category");
  const channels=channelData(linkedAccounts,pickedPosts,reviews.jobs,collectStatus,analyzed,posters);
  const waitingJobs=reviews.jobs.filter(j=>j.createdAt&&j.state==="Waiting approval"&&channels.posts.some(p=>p.id===j.id&&p.categoryId===j.rule.categoryId));
  const waitingDrafts=drafts.filter(d=>!reviews.topics[d.id]);
  const pending=waitingJobs.length+waitingDrafts.length;
  useEffect(()=>{
    if(!autoSince||reviews.busy||reviews.error)return;
    const jobs=waitingJobs.filter(j=>Date.parse(j.createdAt!)>autoSince);
    const ids=waitingDrafts.filter(d=>Date.parse(draftTime(d))>autoSince).map(d=>d.id);
    if(jobs.length||ids.length)void reviews.approveAll(jobs,ids);
  },[autoSince,reviews.jobs,reviews.topics,reviews.busy,reviews.error,drafts,pickedPosts]);
  useEffect(()=>{
    function sync(event:StorageEvent){
      if(event.key!=="apa-drafts"&&event.key!=="apa-categories")return;
      try{
        const value=JSON.parse(event.newValue||"[]");
        if(Array.isArray(value)){
          if(event.key==="apa-drafts")setDrafts(value);
          else setCategories(value);
        }
      }catch{}
    }
    window.addEventListener("storage",sync);
    return ()=>window.removeEventListener("storage",sync);
  },[]);
  const navItem=([id,ic,label]:string[])=><button key={id} className={(page===id||(id==="topics"&&workspace==="topics")||(id==="channels"&&workspace==="channels"))?"active":""} onClick={()=>go(id as Page)}><Icon name={ic} size={20}/><span>{workspace==="main"?tr(language,label):workspace==="channels"||workspace==="channel-category"?ctr(language,label):ttr(language,label)}</span>{workspace==="main"&&(id==="topics"||id==="channels")&&<span className="workspace-arrow"><Icon name="arrow" size={16}/></span>}{id==="approvals"&&<i>{pending}</i>}</button>;
  const render=()=>{
    if(workspace==="channels"&&page==="live")return <ChannelProcessingStatus workspaceView language={language} links={linkedAccounts} posts={channels.posts} status={collectStatus} reviews={reviews} checking={collectChecking} onCheck={checkNow} offline={pickError}/>
    if(workspace==="channels"&&page==="daily")return <WorkspaceReport data={channels} language={language}/>
    if(workspace==="channel-category"&&activeChannelCategory&&page==="analysis"){
      const own=pickedPosts.filter(p=>p.categoryId===activeChannelCategory.id)
      return <>
        {pickError&&<p role="alert">Unable to refresh picked posts.</p>}
        {reviews.ready?<PosterEditor key={activeChannelCategory.id} category={activeChannelCategory} posts={own} selected={selection} select={select} reviews={reviews} open={()=>go("approvals")}/>:<p>{reviews.error||"Loading editing rule..."}</p>}
      </>
    }
    if(cricket && activeChannelCategory && ["channel-overview","daily","live","accounts"].includes(page)){
      const posts=pickedPosts.filter(p=>p.categoryId===activeChannelCategory.id);
      const created=reviews.jobs.filter(j=>j.createdAt&&posts.some(p=>p.id===j.id)).length;
      return <><ChannelCategoryBanner category={activeChannelCategory} language={language} onBack={backToChannelCategories} counts={{picked:posts.length,posters:created,uploaded:0}}/>
        {pickError&&<p role="alert">Could not refresh picks. Showing last available data.</p>}
        {page==="live"?<ChannelProcessingStatus language={language} links={linkedPosts} posts={posts} status={collectStatus} reviews={reviews} checking={collectChecking} onCheck={checkNow} offline={pickError}/>:<Cricket key={page} page={page} posts={posts} reviews={reviews} links={linkedPosts} status={collectStatus} selected={selection}
          select={id=>visit({selection:id,page:"analysis"})} open={()=>go("approvals")}/> }</>;
    }
    if(workspace==="main"&& (page==="dashboard"||page==="daily"||page==="live"||page==="approvals")){
      if(!reviews.ready||(!picksReady&&!pickError))return <p role="status">{reviews.error||"Loading workspace activity..."}</p>;
      return <>
        {pickError&&<p role="alert">Channel data unavailable. Counts may be incomplete.</p>}
        {page!=="approvals"&&reviews.error&&<p role="alert">{reviews.error}</p>}
        {page==="approvals"?<MainReviews channelCategories={channelCategories} reviews={reviews} posts={channels.posts} drafts={drafts} categories={categories} art={(draft,category)=><PosterDraftArt draft={draft} category={category}/>}/>:
        <MainWorkspace key={page} page={page} data={channels} reviews={reviews} drafts={drafts} categories={categories} channelCategories={channelCategories} open={p=>go(p)} auto={auto} setAuto={setAuto}
          pipeline={(stages,subtitle)=><PipelineCard stages={stages} subtitle={subtitle} language={language}/>}/>}
      </>
    }
    if(page==="categories")return <Categories categories={categories} language={language} onOpen={openCategory} onCreate={c=>setCategories(list=>[...list,c])} onDelete={id=>{setCategories(list=>list.filter(c=>c.id!==id));if(activeCategoryId===id)backToCategories();}}/>;
    if(page==="topic-overview")return workspace==="category"&&activeCategory?<CategoryOverview category={activeCategory} go={go} language={language} onBack={backToCategories}/>:<TopicOverview go={go} language={language}/>;
    if(page==="new-topic")return workspace==="category"&&activeCategory?<NewTopic go={go} language={language} category={activeCategory} onBack={backToCategories} onCreate={d=>setDrafts(list=>[d,...list])}/>:<Categories categories={categories} language={language} onOpen={openCategory} onCreate={c=>setCategories(list=>[...list,c])} onDelete={id=>{setCategories(list=>list.filter(c=>c.id!==id));if(activeCategoryId===id)backToCategories();}}/>;
    if(page==="notes")return <ResearchNotes go={go} language={language} category={workspace==="category"?activeCategory:null} onBack={backToCategories}/>;
    if(page==="posters")return <Posters language={language} category={workspace==="category"?activeCategory:null} onBack={backToCategories}/>;
    if(page==="history")return <History go={go} language={language} category={workspace==="category"?activeCategory:null} onBack={backToCategories}/>;
    if(page==="channel-categories")return <ChannelCategories data={channels} categories={channelCategories} language={language} onOpen={openChannelCategory} onCreate={c=>setChannelCategories(list=>[...list,c])} onDelete={id=>{
      if(linkedAccounts.some(a=>a.categoryId===id)){window.alert("Remove linked accounts from this category first.");return}
      if(window.confirm("Delete this category? Previously picked posts will remain in reports."))setChannelCategories(list=>list.filter(c=>c.id!==id))
    }}/>;
    if(page==="channel-overview")return workspace==="channel-category"&&activeChannelCategory?<ChannelCategoryOverview category={activeChannelCategory} go={go} language={language} onBack={backToChannelCategories} links={linkedPosts} posts={pickedPosts} analyzed={analyzed} posters={posters} status={collectStatus}/>:<ChannelOverview data={channels} language={language} onOpenAccounts={openAccounts}/>;
    if(page==="accounts"&&workspace==="channel-category"&&activeChannelCategory)return <ChannelCategoryOverview category={activeChannelCategory} go={go} language={language} onBack={backToChannelCategories} links={linkedPosts} posts={pickedPosts} analyzed={analyzed} posters={posters} status={collectStatus}/>;
    if(page==="accounts" || (workspace==="channels" && page==="analysis"))return <ChannelAccounts initialId={focusedId} data={channels} language={language} category={null} accounts={linkedAccounts} categories={channelCategories} focus={accountsFocus} onBack={backToChannelCategories} onAdd={a=>setLinkedAccounts(list=>[a,...list])} onRemove={id=>{setFocusedId(null);setLinkedAccounts(list=>list.filter(a=>a.id!==id))}}/>;
    if(page==="approvals")return <MainReviews channelCategories={channelCategories} reviews={reviews} posts={channels.posts} drafts={drafts} categories={categories} art={(draft,category)=><PosterDraftArt draft={draft} category={category}/>}/>;
    if(page==="live")return <LiveStatus system={workspace==="topics"||workspace==="category"?"topics":workspace==="channels"||workspace==="channel-category"?"channels":"all"} language={language} go={go} category={workspace==="category"?activeCategory:null} onBack={backToCategories} channelCategory={workspace==="channel-category"?activeChannelCategory:null} onChannelBack={backToChannelCategories} posts={workspace==="channel-category"?linkedPosts.flatMap(l=>pickedPosts.filter(p=>p.linkId===l.id)):[]} links={workspace==="channel-category"?linkedPosts:[]} status={collectStatus} analyzed={analyzed} posters={posters} checking={collectChecking} onCheck={checkNow}/>;
    if(page==="daily")return workspace==="topics"||workspace==="category"?<TopicsDailyReport language={language} category={workspace==="category"?activeCategory:null} onBack={backToCategories}/>:workspace==="channel-category"?<ChannelsDailyReport language={language} category={workspace==="channel-category"?activeChannelCategory:null} onBack={backToChannelCategories}/>:<DailyReport language={language} go={go}/>;
    if(page==="settings")return <Settings Icon={Icon} theme={theme} setTheme={setTheme} setLanguage={setLanguage} auto={auto} setAuto={setAuto} language={language}/>;
    return <Help/>;
  };
  return <div className="app-shell" data-language={language} data-workspace={workspace}>
    {menu&&<button className="scrim" onClick={()=>setMenu(false)} aria-label="Close menu"/>}
    <aside className={menu?"open":""}>
      <div className="brand"><button className="brand-home" onClick={home} aria-label="Auto Posting Agent - Main Dashboard"><span><Icon name="spark" size={20}/></span><span>Auto Posting<small>AGENT</small></span></button><button className="mobile-close" onClick={()=>setMenu(false)}><Icon name="x"/></button></div>
      {workspace!=="main"&&<div className={`workspace-label ${workspace==="category"||workspace==="channel-category"?"category":""}`}><span>{workspace==="topics"?"TOPICS":workspace==="category"?(activeCategory?.name||"CATEGORY").toUpperCase():workspace==="channel-category"?(activeChannelCategory?.name||"CATEGORY").toUpperCase():"CHANNELS"}</span><small>{workspace==="category"||workspace==="channel-category"?ttr(language,"Category"):"Workspace"}</small></div>}
      <nav>{workspace==="main"?<>{[mainNav.slice(0,1),mainNav.slice(1,3),mainNav.slice(3)].map((group,i)=><div className="nav-group" key={i}>{group.map(navItem)}</div>)}</>:nav.map(navItem)}</nav>
      <div className="sidebar-bottom"><button className="profile-mini"><span className="avatar">AK</span><div><b>Areeb Khan</b><small>{tr(language,"Account settings")}</small></div><Icon name="dots" size={20}/></button></div>
    </aside>
    <div className="main-shell">
      <header><div className="header-start"><button className="menu-button" onClick={()=>setMenu(true)}><Icon name="menu" size={20}/></button>
        {(workspace!=="main"||page!=="dashboard")&&<button className="step-back" onClick={goBack} aria-label="Back" title="Back"><Icon name="back" size={16}/><span>{language==="roman"?"Wapas":"Back"}</span></button>}
        <div className="breadcrumb"><span>Auto Posting Agent</span><i>/</i><b>{workspace==="main"?tr(language,"Main workspace"):workspace==="topics"?"Topics workspace":workspace==="category"?(activeCategory?activeCategory.name:"Category"):workspace==="channel-category"?(activeChannelCategory?activeChannelCategory.name:"Category"):"Channels workspace"}</b></div></div><div className="top-actions"><label className="language-select"><Icon name="globe" size={18}/><select value={language} onChange={e=>setLanguage(e.target.value as Language)} aria-label="Language"><option value="en">English</option><option value="roman">Roman Urdu</option></select></label><button className="top-icon theme-toggle" onClick={()=>setTheme(theme==="dark"?"light":"dark")} aria-label={`Switch to ${theme==="dark"?"light":"dark"} mode`} title={`Switch to ${theme==="dark"?"light":"dark"} mode`}><Icon name={theme==="dark"?"sun":"moon"} size={20}/></button><button className="top-icon"><Icon name="bell" size={20}/><i/></button><button className="avatar top-avatar">AK</button></div></header>
      <main>{workspace==="channels"&&channelStorageError&&<p role="alert">Browser storage unavailable. Changes may not survive a refresh.</p>}{workspace==="channels"&&pickError&&<p role="alert">Unable to refresh channel data. Last available results shown.</p>}{workspace==="channels"&&page!=="live"&&reviews.error&&<p role="alert">{reviews.error}</p>}{render()}</main>
    </div>
  </div>;
}

