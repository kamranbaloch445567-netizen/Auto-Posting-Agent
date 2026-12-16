import { useEffect, useRef, useState, type PointerEvent as Drag } from "react";
import type { PickedPost, EditRule } from "./App";
import type { useReviews } from "./Cricket";
import {
  activeCuts,
  maxLayers,
  clamp,
  defaults,
  fonts,
  shapes,
  dimensions,
  overlay,
  layerGeometry,
  type Layer,
  type Kind,
  type Design,
  type Point,
  type TextRegion,
  type Cut,
} from "./posterModel";
import "./posterEditor.css";

type Rule = EditRule & { design: Design };
type Props = {
  posts: PickedPost[];
  category: { id: string; name: string };
  selected: string;
  select: (id: string) => void;
  reviews: ReturnType<typeof useReviews>;
  open: () => void;
};
const baseRule: EditRule = {
  categoryId: "",
  tone: "Bold",
  ratio: "4:5",
  palette: "mint",
  keepColours: true,
  keepLayout: true,
  keepText: true,
  instruction: "",
  enabled: true,
  updatedAt: "",
};
const round = (n: number) => Math.round(n * 100) / 100;
const palettes = {
  mint: "#38d5a3",
  lime: "#c7ed31",
  sky: "#5fa9f5",
  rose: "#f586ac",
  amber: "#f2b85c",
  violet: "#a78bfa",
};
const byTime = (a: PickedPost, b: PickedPost) => b.pickedAt.localeCompare(a.pickedAt);
const formatTime = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", {
    timeZone: "Asia/Karachi",
    dateStyle: "medium",
    timeStyle: "short",
  }) + " PKT";
function Slider({
  label,
  n,
  min = 0,
  max = 100,
  unit = "%",
  change,
}: {
  label: string;
  n: number;
  min?: number;
  max?: number;
  unit?: string;
  change: (n: number) => void;
}) {
  return (
    <label className="pe-slider">
      <span>
        {label}
        <output>
          {round(n)}
          {unit}
        </output>
      </span>
      <input type="range" min={min} max={max} value={n} onChange={(e) => change(+e.target.value)} />
    </label>
  );
}
function colorField(label: string, value: string, onChange: (v: string) => void) {
  return (
    <label className="pe-color">
      {label}
      <span>
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} />
        {value.toUpperCase()}
      </span>
    </label>
  );
}
async function render(request: string, signal?: AbortSignal) {
  const response = await fetch("/api/cricket", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: request,
    signal,
  });
  if (!response.ok || !response.headers.get("content-type")?.startsWith("image/jpeg"))
    throw Error((await response.json()).message || "Could not render this poster.");
  return URL.createObjectURL(await response.blob());
}
function useBase(request: string, postId: string) {
  const [image, set] = useState({
    url: "",
    request: "",
    error: "",
    postId: "",
    objects: {} as Record<string, string>,
  });
  useEffect(
    () => () => {
      if (image.url) URL.revokeObjectURL(image.url);
    },
    [image.url],
  );
  useEffect(() => {
    if (!request) return;
    const abort = new AbortController();
    let url = "";
    const timer = setTimeout(async () => {
      try {
        let objects: Record<string, string> = {};
        if (JSON.parse(request).action === "split") {
          const res = await fetch("/api/cricket", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: request,
            signal: abort.signal,
          });
          const parts = await res.json();
          if (!res.ok || !parts.background)
            throw Error(parts.message || "Could not extract layers.");
          url = parts.background;
          objects = parts.objects;
        } else url = await render(request, abort.signal);
        if (abort.signal.aborted) URL.revokeObjectURL(url);
        else set({ url, request, postId, objects, error: "" });
      } catch (e) {
        if (!abort.signal.aborted)
          set({
            url: "",
            request,
            objects: {},
            postId,
            error: e instanceof Error ? e.message : "Could not load preview.",
          });
      }
    }, 160);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [request, postId]);
  return {
    url: request && image.postId === postId ? image.url : "",
    objects: image.objects,
    pending: image.request !== request,
    error: image.request === request ? image.error : "",
  };
}
function measure(layer: Layer, width: number) {
  if (layer.kind !== "Text") return layer;
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return layer;
  ctx.font =
    (layer.italic ? "italic " : "") +
    (layer.bold ? "bold " : "") +
    layer.size +
    'px "' +
    layer.font +
    '"';
  const pixels = Math.max(42, ...layer.text.split("\n").map((line) => ctx.measureText(line).width));
  return { ...layer, w: Math.min(150, round(((pixels + 16) / width) * 100)) };
}
export default function PosterEditor(props: Props) {
  const { posts, category, selected, reviews, select } = props;
  const [filter, setFilter] = useState("");
  const all = posts.filter((p) => p.categoryId === category.id).sort(byTime);
  const list = all.filter((p) => !filter || p.platform === filter);
  const post = list.find((p) => p.id === selected) || list[0];
  const drafts = useRef(new Map<string, Rule>());
  useEffect(() => {
    if (post && selected !== post.id) select(post.id);
  }, [post?.id, selected, select]);
  const job = reviews.jobs.find((j) => j.id === post?.id && j.rule.categoryId === category.id);
  const localKey = "apa-poster:" + category.id + ":" + post?.id;
  return (
    <Editor
      key={post?.id || "empty"}
      {...props}
      {...{ post, all, list, filter, setFilter, job, localKey, drafts: drafts.current }}
    />
  );
}
function Editor({
  category,
  select,
  reviews,
  open,
  post,
  all,
  list,
  filter,
  setFilter,
  job,
  localKey,
  drafts,
}: Props & {
  post?: PickedPost;
  all: PickedPost[];
  list: PickedPost[];
  filter: string;
  setFilter: (v: string) => void;
  job?: Props["reviews"]["jobs"][number];
  localKey: string;
  drafts: Map<string, Rule>;
}) {
  const saved =
    reviews.rules?.find((r) => r.categoryId === category.id) ||
    (reviews.rule?.categoryId === category.id ? reviews.rule : null);
  const [rule, setRule] = useState<Rule>(() => {
    let initial = drafts.get(localKey);
    if (!initial && post) {
      try {
        const previous = JSON.parse(localStorage.getItem(localKey) || "null");
        if (previous?.design?.postId === post.id && previous.categoryId === category.id)
          initial = previous;
      } catch {}
    }
    const start =
      initial ||
      (post && job?.rule.design?.postId === post.id
        ? job.rule
        : drafts.get("category") || saved || baseRule);
    return {
      ...start,
      categoryId: category.id,
      design: start.design || defaults,
    };
  });
  const single = !!rule.design.cuts?.length;
  useEffect(() => {
    if (single) drafts.set(localKey, rule);
    else {
      drafts.delete(localKey);
      drafts.set("category", rule);
    }
  }, [rule, drafts, localKey, single]);
  const [scanning, setScanning] = useState(false);
  const [mode, setMode] = useState<"Smart Text" | "Object" | "Outline" | "Erase" | null>(null);
  const [points, draw] = useState<Point[]>([]);
  const [mobileView, view] = useState("Preview");
  const [tab, setTab] = useState("Image");
  const [id, focus] = useState("");
  const [zoom, scale] = useState(1);
  const [message, notify] = useState("");
  const [error, fail] = useState("");
  const [exporting, setExporting] = useState(false);
  const [aiChoice, generate] = useState("");
  const [seed, reload] = useState(0);
  const [past, remember] = useState<Rule[]>([]);
  const [future, redo] = useState<Rule[]>([]);
  const [width, height] = dimensions(rule.ratio);
  const d = rule.design;
  const layer = d.layers.find((l) => l.id === id);
  const index = d.layers.findIndex((l) => l.id === id);
  const ai = !!rule.instruction.trim() || !rule.keepText;
  const { design, ...settings } = rule;
  const aiKey = JSON.stringify([post?.id, settings]);
  const permitted = !ai || aiChoice === aiKey;
  const renderCuts = activeCuts(design);
  const request =
    post?.posterUrl && permitted
      ? JSON.stringify({
          action: renderCuts?.length ? "split" : "preview",
          id: post.id,
          baseOnly: true,
          seed,
          rule: {
            ...settings,
            design: { ...design, layers: design.layers.filter((l) => l.useSourceText) },
          },
        })
      : "";
  const base = useBase(request, post?.id || "");
  const source = post?.posterUrl ? "/api/cricket?original&id=" + encodeURIComponent(post.id) : "";
  const jobs = reviews.jobs.filter((j) => j.rule.categoryId === category.id);
  const running = jobs.some((j) =>
    ["Queued", "Analyzing", "Editing", "Saving details"].includes(j.state),
  );
  const count = all.filter(
    (p) => p.posterUrl && !jobs.some((j) => j.id === p.id && j.state === "Approved"),
  ).length;
  const svg = useRef<SVGSVGElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const dragging = useRef<{
    x: number;
    y: number;
    layer: Layer;
    mode: string;
    rule: Rule;
    pointer: number;
    moved?: boolean;
  } | null>(null);
  const last = useRef({ key: "", time: 0 });
  function checkpoint(before: Rule, key = "") {
    const now = Date.now();
    if (!key || last.current.key !== key || now - last.current.time > 500)
      remember((arr) => [...arr.slice(-49), before]);
    last.current = { key, time: now };
    redo([]);
    notify("");
    fail("");
  }
  function update(patch: Partial<Rule>, key = "") {
    checkpoint(rule, key);
    setRule({ ...rule, ...patch });
  }
  const adjust = (patch: Partial<Design>, key = "") => update({ design: { ...d, ...patch } }, key);
  function edit(patch: Partial<Layer>) {
    if (!layer) return;
    const next = measure({ ...layer, ...patch, useSourceText: false }, width);
    adjust({ layers: d.layers.map((l) => (l.id === id ? next : l)) }, id + Object.keys(patch)[0]);
  }
  function choose(l?: Layer) {
    focus(l?.id || "");
    setMode(null);
    draw([]);
    setTab(l?.kind === "Text" ? "Text" : l?.kind === "Object" ? "Object" : l ? "Shape" : "Image");
  }
  function selectText() {
    requestAnimationFrame(() => {
      input.current?.focus({ preventScroll: true });
      input.current?.select();
    });
  }
  function step(back: boolean) {
    const stack = back ? past : future,
      next = stack.at(-1);
    if (!next) return;
    if (back) {
      redo([...future, rule]);
      remember(past.slice(0, -1));
    } else {
      remember([...past, rule]);
      redo(future.slice(0, -1));
    }
    last.current.key = "";
    setRule(next);
    notify("");
    choose(next.design.layers.find((l) => l.id === id));
  }
  function add(kind: Kind, copy?: Layer) {
    if (d.layers.length >= maxLayers) {
      fail(`A rule can contain up to ${maxLayers} layers.`);
      return;
    }
    const item = measure(
      {
        kind,
        w: kind === "Line" ? 45 : 30,
        h: kind === "Line" ? 1.5 : 20,
        rotation: 0,
        opacity: 100,
        color: kind === "Text" ? "#ffffff" : "#29c895",
        font: "Arial",
        text: kind === "Text" ? "Your text" : "",
        bold: true,
        italic: false,
        size: 64,
        radius: 0,
        ...copy,
        useSourceText: false,
        x: copy ? Math.min(95, copy.x + 3) : 50,
        y: copy ? Math.min(95, copy.y + 3) : 50,
        id: crypto.randomUUID?.() ?? crypto.getRandomValues(new Uint32Array(4)).join("-"),
        hidden: false,
      },
      width,
    );
    adjust({ layers: [...d.layers, item] });
    choose(item);
    if (kind === "Text" && !copy) requestAnimationFrame(() => input.current?.select());
  }
  function remove() {
    if (layer) {
      adjust({ layers: d.layers.filter((l) => l.id !== id) });
      choose();
    }
  }
  function order(delta: number) {
    const layers = [...d.layers];
    layers.splice(index, 1);
    layers.splice(index + delta, 0, layer!);
    adjust({ layers });
  }
  function point(e: Drag) {
    return new DOMPoint(e.clientX, e.clientY).matrixTransform(
      svg.current!.getScreenCTM()!.inverse(),
    );
  }
  function start(e: Drag, l: Layer, mode = "move") {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    choose(l);
    const { x, y } = point(e);
    dragging.current = { layer: l, x, y, mode, rule, pointer: e.pointerId };
    svg.current!.setPointerCapture(e.pointerId);
  }
  function move(e: Drag) {
    const drag = dragging.current;
    if (!drag || drag.pointer !== e.pointerId) return;
    const p = point(e),
      l = drag.layer,
      g = layerGeometry(l, width, height);
    let next = l.useSourceText ? measure({ ...l, useSourceText: false }, width) : { ...l };
    if (drag.mode === "move") {
      next.x = round(clamp(l.x + (100 * (p.x - drag.x)) / width, 0, 100));
      next.y = round(clamp(l.y + (100 * (p.y - drag.y)) / height, 0, 100));
    } else if (drag.mode === "rotate") {
      next.rotation = Math.round(
        (((Math.atan2(p.y - g.y, p.x - g.x) * 180) / Math.PI + 630) % 360) - 180,
      );
    } else {
      const factor =
        Math.hypot(p.x - g.x, p.y - g.y) / Math.max(1, Math.hypot(drag.x - g.x, drag.y - g.y));
      if (l.kind === "Text")
        next = measure({ ...next, size: clamp(Math.round(l.size * factor), 12, 240) }, width);
      else {
        next.w = round(clamp(l.w * factor, 1, 150));
        next.h = round(clamp(l.h * factor, 1, 150));
      }
    }
    if (!drag.moved) {
      if (Math.hypot(p.x - drag.x, p.y - drag.y) < 2) return;
      checkpoint(drag.rule);
      drag.moved = true;
    }
    setRule({
      ...rule,
      design: { ...d, layers: d.layers.map((item) => (item.id === l.id ? next : item)) },
    });
  }
  function finish() {
    dragging.current = null;
  }
  async function download() {
    if (!post) return;
    setExporting(true);
    fail("");
    try {
      const href = await render(JSON.stringify({ action: "preview", id: post.id, rule }));
      const link = document.createElement("a");
      link.href = href;
      link.download = category.id + "-poster.jpg";
      link.click();
      setTimeout(() => URL.revokeObjectURL(href), 30000);
    } catch (e) {
      fail(e instanceof Error ? e.message : "Export failed.");
    } finally {
      setExporting(false);
    }
  }
  const detected = d.layers.filter((l) => l.kind === "Text" && l.cutId);
  const objects = d.layers.filter((l) => l.kind === "Object");
  const extractable = !!post && !!base.url && !base.pending && !base.error && !scanning;
  function pixel(e: Drag): Point {
    const p = point(e);
    return [Math.round(clamp(p.x, 0, width)), Math.round(clamp(p.y, 0, height))];
  }
  function drawSelection(e: Drag) {
    if (!mode || !extractable || e.button !== 0) return;
    e.preventDefault();
    svg.current?.setPointerCapture(e.pointerId);
    draw([pixel(e)]);
  }
  function trace(e: Drag) {
    if (!points.length || !mode) return;
    const p = pixel(e);
    if (mode !== "Outline") draw([points[0], p]);
    else {
      const prev = points[points.length - 1];
      if (Math.hypot(prev[0] - p[0], prev[1] - p[1]) > 4)
        draw([...(points.length >= 128 ? points.filter((_, i) => i % 2 === 0) : points), p]);
    }
  }
  function bounds(path: Point[]) {
    const xs = path.map((p) => p[0]),
      ys = path.map((p) => p[1]);
    const x = Math.min(...xs),
      y = Math.min(...ys);
    return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
  }
  function extract(
    items: TextRegion[],
    outline?: Point[],
    fullScan = false,
    outlines: Point[][] = [],
  ) {
    if (!post || !(items.length + outlines.length)) return;
    const cuts = [...(d.cuts || [])],
      layers = [...d.layers];
    if (Math.max(cuts.length, layers.length) + items.length + outlines.length > maxLayers) {
      fail(`This scan exceeds the limit of ${maxLayers} selections. Draw a text box instead.`);
      return;
    }
    const selections = [
      ...outlines.map((points) => ({ ...bounds(points), points, text: "", color: "#ffffff" })),
      ...items.map((item) => ({ ...item, points: outline })),
    ];
    for (const { x, y, w, h, text, color, points } of selections) {
      const key = crypto.randomUUID?.() ?? crypto.getRandomValues(new Uint32Array(4)).join("-");
      const cut: Cut = {
        id: key,
        type: points ? "object" : "text",
        automatic: fullScan && !!points,
        points: points || [
          [x, y],
          [x + w, y],
          [x + w, y + h],
          [x, y + h],
        ],
      };
      cuts.push(cut);
      const l: Layer = {
        id: key,
        cutId: key,
        useSourceText: fullScan && !points,
        kind: points ? "Object" : "Text",
        x: ((x + w / 2) * 100) / width,
        y: ((y + h / 2) * 100) / height,
        w: (w * 100) / width,
        h: (h * 100) / height,
        size: clamp(Math.round(h * 1.1), 12, 240),
        font: "Arial",
        text,
        color,
        bold: true,
        italic: false,
        opacity: 100,
        rotation: 0,
        radius: 0,
        hidden: false,
      };
      if (!points && text) {
        const pixels = (measure(l, width).w * width) / 100 - 16;
        l.size = clamp(Math.round(l.size * Math.min(w / Math.max(1, pixels), 1.2)), 12, 240);
      }
      if (fullScan && points) layers.unshift(l);
      else layers.push(fullScan ? l : measure(l, width));
    }
    adjust({ postId: post.id, cuts, layers });
    if (fullScan) {
      choose();
      setTab("Magic");
      notify(
        `${items.length} text lines · ${outlines.length} objects added. Click a highlighted area to edit.`,
      );
      return;
    }
    choose(layers.at(-1));
    if (!outline) requestAnimationFrame(() => input.current?.select());
  }
  async function readText(region?: { x: number; y: number; w: number; h: number }) {
    if (!extractable) return;
    setScanning(true);
    fail("");
    notify("");
    try {
      const response = await fetch("/api/cricket", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...JSON.parse(request),
          action: "scan",
          region,
          includeObjects: !region && !d.cuts?.some((c) => c.automatic),
        }),
      });
      const result = await response.json();
      if (!response.ok || !Array.isArray(result.regions))
        throw Error(result.message || "Text scan failed.");
      const found: TextRegion[] = result.regions;
      if (region) {
        extract([
          {
            ...region,
            text: found
              .map((b) => b.text)
              .join(" ")
              .slice(0, 240),
            color: found[0]?.color || "#ffffff",
          },
        ]);
        if (!found.length) notify("No text recognized. Type the replacement below.");
      } else {
        // A repeat scan can see untouched lettering. Match the original locations
        // so an edited, moved or deleted line is never re-created.
        const existing =
          d.cuts?.filter((c) => c.type === "text").map((c) => bounds(c.points)) || [];
        const fresh = found.filter(
          (b) =>
            !existing.some((a) => {
              const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
              const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
              return w > 0 && h > 0 && w * h > 0.5 * Math.min(a.w * a.h, b.w * b.h);
            }),
        );
        const outlines: Point[][] = result.outlines || [];
        if (fresh.length || outlines.length) extract(fresh, undefined, true, outlines);
        else
          notify(
            detected.length
              ? "No new layers found. Click a highlighted area to edit."
              : "No new layers found. Try Freehand or draw a text box.",
          );
        if (result.warning) fail(result.warning);
      }
    } catch (e) {
      if (region) extract([{ ...region, text: "", color: "#ffffff" }]);
      fail(e instanceof Error ? e.message : "Try Smart Text to type manually.");
    } finally {
      setScanning(false);
    }
  }
  function finishSelection(e: Drag) {
    if (!mode || !points.length) return;
    const end = pixel(e);
    const path = mode === "Outline" ? [...points, end] : [points[0], end];
    draw([]);
    const { x, y, w, h } = bounds(path);
    if (w < 6 || h < 6 || w * h > width * height * 0.93) {
      fail("Draw around just the text or object.");
      return;
    }
    if (mode === "Smart Text") {
      void readText({ x, y, w, h });
      return;
    }
    const polygon: Point[] =
      mode === "Outline"
        ? path.filter((_, i) => i % Math.ceil(path.length / 64) === 0)
        : [
            [x, y],
            [x + w, y],
            [x + w, y + h],
            [x, y + h],
          ];
    if (mode === "Erase" && post) {
      const cuts = [...(d.cuts || [])];
      if (cuts.length >= maxLayers) {
        fail("No more selections available. Undo a selection first.");
        return;
      }
      // Also clear lettering in the logo if OCR already made it editable.
      const layers = d.layers.filter((l) => {
        if (
          l.cutId !== l.id ||
          (l.kind !== "Text" &&
            !(l.kind === "Object" && cuts.some((c) => c.id === l.id && c.automatic)))
        )
          return true;
        const center = layerGeometry(l, width, height);
        return center.x < x || center.x > x + w || center.y < y || center.y > y + h;
      });
      cuts.push({
        id: crypto.randomUUID?.() ?? crypto.getRandomValues(new Uint32Array(4)).join("-"),
        type: "erase",
        points: polygon,
      });
      adjust({ postId: post.id, cuts, layers });
      setMode(null);
      notify("Logo area cleared. Use Undo to restore it.");
      return;
    }
    if (polygon.length < 3) {
      fail("Trace around the object and release.");
      return;
    }
    extract([{ ...bounds(polygon), text: "", color: "#ffffff" }], polygon);
  }
  function categoryMode() {
    if (
      !window.confirm(
        "Return to the category rule? Unsaved changes to this poster will be cleared.",
      )
    )
      return;
    const categoryRule = drafts.get("category") || saved || baseRule;
    update({ ...categoryRule, categoryId: category.id, design: categoryRule.design || defaults });
    choose();
  }
  async function save() {
    if (!single) {
      if (await reviews.act({ action: "apply", rule })) notify("Rule saved for " + category.name);
      return;
    }
    if (!post || post.id !== d.postId) return;
    if (job?.state === "Approved") {
      try {
        localStorage.setItem(localKey, JSON.stringify(rule));
        notify("Draft saved on this device. Approved JPG unchanged.");
      } catch {
        fail("Draft storage unavailable. Download the JPG instead.");
      }
    } else if (
      await reviews.act({ action: "single", id: post.id, version: job?.createdAt, rule })
    ) {
      notify("Saved for this poster only.");
    }
  }
  const handle = width / 45;
  const label = (l: Layer) =>
    l.kind === "Text"
      ? l.text.slice(0, 18) || "Text"
      : l.kind === "Object"
        ? "Object " + (objects.length - objects.indexOf(l))
        : l.kind;
  return (
    <div className="pe" data-view={mobileView}>
      <div className="pe-heading">
        <div>
          <span className="eyebrow">{category.name}</span>
          <h1>Editing Rule</h1>
        </div>
        <div className="pe-options">
          <select aria-label="Platform" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">All platforms</option>
            {[...new Set(all.map((p) => p.platform))].map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
          <select
            aria-label="Picked poster"
            value={post?.id || ""}
            disabled={!list.length}
            onChange={(e) => select(e.target.value)}
          >
            {!list.length && <option>No picks yet</option>}
            {list.map((p, i) => (
              <option key={p.id} value={p.id}>
                {i + 1} · {p.handle} · {p.caption.slice(0, 54) || formatTime(p.pickedAt)}
              </option>
            ))}
          </select>
          <button onClick={download} disabled={scanning || base.pending || !base.url || exporting}>
            {exporting ? "Exporting…" : "↓ Download JPG"}
          </button>
          <button
            className="pe-switch"
            onClick={() => view(mobileView === "Preview" ? "Original" : "Preview")}
          >
            {mobileView === "Preview" ? "Original" : "Preview"}
          </button>
        </div>
      </div>
      <div className="pe-pair">
        <section className="pe-card">
          <header>
            <h2>Original post</h2>
            {post && (
              <a href={post.postUrl} target="_blank" rel="noreferrer">
                Open source ↗
              </a>
            )}
          </header>
          <div className="pe-stage">
            {source && post ? (
              <img
                className="pe-original"
                key={source}
                src={source}
                alt={post.handle}
                onError={(e) => {
                  if (e.currentTarget.getAttribute("src") === source)
                    e.currentTarget.src = post.posterUrl;
                }}
              />
            ) : (
              <p>{post ? "This pick has no image." : "No posters picked in this category yet."}</p>
            )}
          </div>
          {post && (
            <div className="pe-description">
              <b>
                {post.authorName || post.handle} · {post.platform}
              </b>
              <small>{formatTime(post.pickedAt)}</small>
              <p>{post.caption || "No description provided."}</p>
            </div>
          )}
        </section>
        <section className="pe-card">
          <header>
            <h2>Interactive preview</h2>
            <div>
              <button
                aria-label="Zoom out"
                disabled={zoom <= 0.5}
                onClick={() => scale(zoom - 0.25)}
              >
                −
              </button>
              <button onClick={() => scale(1)}>{zoom === 1 ? "Fit" : zoom * 100 + "%"}</button>
              <button aria-label="Zoom in" disabled={zoom >= 3} onClick={() => scale(zoom + 0.25)}>
                +
              </button>
            </div>
          </header>
          <div className="pe-stage">
            {!source ? (
              <p>Select a post with an image to preview this rule.</p>
            ) : !permitted ? (
              <div className="pe-notice">
                {reviews.hasKey ? (
                  <button onClick={() => generate(aiKey)}>Generate paid AI preview</button>
                ) : (
                  <p>Add an OpenAI key in Settings to preview AI changes.</p>
                )}
              </div>
            ) : base.error ? (
              <div className="pe-notice">
                <p role="alert">{base.error}</p>
                <button onClick={() => reload(seed + 1)}>Retry</button>
              </div>
            ) : (
              <svg
                ref={svg}
                viewBox={"0 0 " + width + " " + height}
                tabIndex={0}
                aria-label="Poster canvas"
                style={{
                  height: zoom * 100 + "%",
                  maxWidth: zoom * 100 + "%",
                  pointerEvents: scanning ? "none" : undefined,
                  aspectRatio: width + "/" + height,
                }}
                onPointerDown={(e) => (mode ? drawSelection(e) : choose())}
                onPointerMove={mode ? trace : move}
                onPointerUp={(e) => {
                  if (mode) return finishSelection(e);
                  const drag = dragging.current;
                  if (drag && !drag.moved && drag.layer.kind === "Text" && drag.mode === "move")
                    selectText();
                  finish();
                }}
                onPointerCancel={() => {
                  finish();
                  draw([]);
                }}
                className={mode ? "pe-drawing" : ""}
                onLostPointerCapture={finish}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    choose();
                    return;
                  }
                  if (scanning) return;
                  if (e.ctrlKey || e.metaKey) {
                    if (e.key === "z") {
                      e.preventDefault();
                      step(!e.shiftKey);
                    }
                    return;
                  }
                  if (!layer) return;
                  if (e.key === "Delete" || e.key === "Backspace") {
                    e.preventDefault();
                    remove();
                  }
                  const inc = e.shiftKey ? 2 : 0.25;
                  if (e.key.startsWith("Arrow")) {
                    e.preventDefault();
                    edit({
                      x: clamp(
                        layer.x + (e.key === "ArrowLeft" ? -inc : e.key === "ArrowRight" ? inc : 0),
                        0,
                        100,
                      ),
                      y: clamp(
                        layer.y + (e.key === "ArrowUp" ? -inc : e.key === "ArrowDown" ? inc : 0),
                        0,
                        100,
                      ),
                    });
                  }
                }}
              >
                <image
                  href={base.url || source}
                  width={width}
                  height={height}
                  preserveAspectRatio="xMidYMid meet"
                />
                <g pointerEvents="none">
                  {d.layers
                    .filter((l) => !l.hidden && !l.useSourceText)
                    .map((l) => {
                      // Keep the extracted PNG stable while dragging or resizing its layer.
                      if (l.kind === "Object") {
                        const src = base.objects[l.cutId || ""];
                        if (!src) return null;
                        const g = layerGeometry(l, width, height);
                        return (
                          <image
                            key={l.id}
                            href={src}
                            x={-g.w / 2}
                            y={-g.h / 2}
                            width={g.w}
                            height={g.h}
                            transform={`translate(${g.x} ${g.y}) rotate(${l.rotation})`}
                            preserveAspectRatio="none"
                            opacity={l.opacity / 100}
                          />
                        );
                      }
                      return (
                        <image
                          key={l.id}
                          width={width}
                          height={height}
                          href={
                            "data:image/svg+xml;charset=utf-8," +
                            encodeURIComponent(overlay({ ...defaults, layers: [l] }, width, height))
                          }
                        />
                      );
                    })}
                </g>
                {!mode &&
                  d.layers
                    .filter((l) => !l.hidden)
                    .map((l) => {
                      const g = layerGeometry(l, width, height);
                      const cut = l.kind === "Object" && d.cuts?.find((c) => c.id === l.cutId);
                      if (cut) {
                        const box = bounds(cut.points);
                        const showOutline = tab === "Magic" || id === l.id;
                        return (
                          <polygon
                            key={l.id}
                            aria-label={label(l)}
                            points={cut.points
                              .map(
                                ([x, y]) =>
                                  `${((x - box.x) / box.w - 0.5) * g.w},${((y - box.y) / box.h - 0.5) * g.h}`,
                              )
                              .join(" ")}
                            transform={`translate(${g.x} ${g.y}) rotate(${l.rotation})`}
                            stroke={showOutline ? "#62ccff" : "none"}
                            strokeWidth="1.5"
                            vectorEffect="non-scaling-stroke"
                            fill={tab === "Magic" ? "#38bdf81a" : "transparent"}
                            cursor="move"
                            onPointerDown={(e) => {
                              svg.current?.focus({ preventScroll: true });
                              start(e, l);
                            }}
                          >
                            <title>{label(l)}</title>
                          </polygon>
                        );
                      }
                      const highlight =
                        l.kind === "Text" &&
                        l.cutId &&
                        (tab === "Magic" || tab === "Text") &&
                        l.id !== id;
                      return (
                        <rect
                          key={l.id}
                          aria-label={l.kind === "Text" ? l.text : l.kind}
                          x={-g.w / 2}
                          y={-g.h / 2}
                          width={g.w}
                          height={g.h}
                          transform={
                            "translate(" + g.x + " " + g.y + ") rotate(" + l.rotation + ")"
                          }
                          stroke={highlight ? "#28e4b4" : "none"}
                          strokeWidth={tab === "Magic" ? 3 : 2}
                          fill={highlight && tab === "Magic" ? "#28e4b422" : "transparent"}
                          cursor="move"
                          onPointerDown={(e) => {
                            svg.current?.focus({ preventScroll: true });
                            start(e, l);
                          }}
                        />
                      );
                    })}
                {mode && points.length > 0 && (
                  <g
                    stroke={mode === "Erase" ? "#ff796e" : "#33ffce"}
                    strokeWidth="4"
                    fill={mode === "Erase" ? "#ff796e40" : "#00cfa930"}
                    pointerEvents="none"
                  >
                    {mode === "Outline" ? (
                      <polygon points={points.map((p) => p.join(",")).join(" ")} />
                    ) : (
                      <rect
                        x={bounds(points).x}
                        y={bounds(points).y}
                        width={bounds(points).w}
                        height={bounds(points).h}
                      />
                    )}
                  </g>
                )}
                {!mode &&
                  layer &&
                  !layer.hidden &&
                  (() => {
                    const g = layerGeometry(layer, width, height);
                    return (
                      <g
                        transform={
                          "translate(" + g.x + " " + g.y + ") rotate(" + layer.rotation + ")"
                        }
                        stroke="#009b79"
                        strokeWidth={3}
                        fill="#fff"
                      >
                        <rect
                          x={-g.w / 2}
                          y={-g.h / 2}
                          width={g.w}
                          height={g.h}
                          fill="none"
                          pointerEvents="none"
                          strokeDasharray="10 5"
                        />
                        <line y1={-g.h / 2} y2={-g.h / 2 - handle * 2} pointerEvents="none" />
                        <circle
                          cy={-g.h / 2 - handle * 2}
                          r={handle * 0.72}
                          cursor="grab"
                          onPointerDown={(e) => start(e, layer, "rotate")}
                        />
                        {[-1, 1].flatMap((i) =>
                          [-1, 1].map((j) => (
                            <circle
                              key={i + ":" + j}
                              cx={(i * g.w) / 2}
                              cy={(j * g.h) / 2}
                              r={handle * 0.56}
                              cursor={i === j ? "nwse-resize" : "nesw-resize"}
                              onPointerDown={(e) => start(e, layer, "resize")}
                            />
                          )),
                        )}
                      </g>
                    );
                  })()}
              </svg>
            )}
          </div>
          <div className="pe-description">
            <b>
              {width} × {height} px · {d.layers.length} layer{d.layers.length === 1 ? "" : "s"}
            </b>
            <small>
              {source && permitted && base.pending && !base.error
                ? "Rendering…"
                : scanning
                  ? mode === "Smart Text"
                    ? "Reading text…"
                    : "Finding text and objects…"
                  : mode === "Erase"
                    ? "Draw a tight box around the logo to remove it"
                    : mode === "Outline"
                      ? "Trace around the object"
                      : mode
                        ? "Drag a box on the preview"
                        : "Drag to move · Corners resize · Top handle rotates"}
            </small>
            <div className="pe-saved">
              {job && <span>Saved poster · {job.state}</span>}
              {job?.createdAt && (
                <a
                  href={"/api/cricket?id=" + encodeURIComponent(job.id) + "&v=" + job.createdAt}
                  target="_blank"
                  rel="noreferrer"
                >
                  View saved JPG ↗
                </a>
              )}
              <button onClick={open}>Approvals →</button>
            </div>
            {job?.error && (
              <p role="alert">
                {job.error}{" "}
                <button onClick={() => reviews.act({ action: "retry", id: job.id })}>
                  Retry edit
                </button>
              </p>
            )}
          </div>
        </section>
      </div>

      <section className="pe-card pe-bottom" aria-busy={scanning} inert={scanning}>
        <div className="pe-bar">
          <div className="pe-tools">
            <button
              className="pe-magic"
              aria-pressed={tab === "Magic"}
              onClick={() => {
                choose();
                view("Preview");
                setTab("Magic");
              }}
            >
              ✧ Magic Layers
            </button>
            <button
              aria-pressed={mode === "Erase"}
              disabled={!extractable}
              title="Draw a box around a logo in the preview. Undo restores it."
              onClick={() => {
                choose();
                view("Preview");
                setTab("Magic");
                setMode(mode === "Erase" ? null : "Erase");
              }}
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                style={{ display: "inline-block", verticalAlign: "-3px" }}
              >
                <path d="m7 21-4.5-4.5a2 2 0 0 1 0-3L13 3a2 2 0 0 1 3 0l5 5a2 2 0 0 1 0 3L11 21H7ZM6 10l8 8m-3 3h11" />
              </svg>{" "}
              Remove logo
            </button>
            <button
              title="Image adjustments"
              aria-pressed={tab === "Image"}
              onClick={() => choose()}
            >
              ☷ Image
            </button>
            <button aria-pressed={tab === "Text"} onClick={() => add("Text")}>
              T＋ Text
            </button>
            <button
              aria-pressed={tab === "Shape"}
              onClick={() => {
                setMode(null);
                setTab("Shape");
                if (layer?.kind === "Text" || layer?.kind === "Object") focus("");
              }}
            >
              ◇ Shapes
            </button>
            <button
              disabled={single}
              aria-pressed={tab === "AI"}
              onClick={() => {
                choose();
                setTab("AI");
              }}
            >
              ✧ AI rule
            </button>
            <button
              aria-label="Undo"
              title="Undo"
              onClick={() => step(true)}
              disabled={!past.length}
            >
              ↶
            </button>
            <button
              aria-label="Redo"
              title="Redo"
              onClick={() => step(false)}
              disabled={!future.length}
            >
              ↷
            </button>
          </div>
          <div className="pe-save">
            <small>
              {single
                ? "This poster only"
                : category.name +
                  " · " +
                  (saved ? "Saved " + formatTime(saved.updatedAt) : "No saved rule")}
            </small>
            <button
              className="pe-apply"
              disabled={
                running || reviews.busy || (ai && !reviews.hasKey) || (single && !extractable)
              }
              onClick={save}
            >
              {running
                ? "Processing…"
                : reviews.busy
                  ? "Saving…"
                  : single
                    ? job?.state === "Approved"
                      ? "Save draft"
                      : "Save poster"
                    : (ai ? "Save & apply AI" : "Save & apply") + " · " + count}
            </button>
          </div>
        </div>
        <div className="pe-panel">
          <div className="pe-stack">
            <h3>
              Layers{" "}
              <small>
                {d.layers.length} / {maxLayers}
              </small>
            </h3>
            <div className="pe-list">
              {[...d.layers].reverse().map((l) => (
                <button
                  key={l.id}
                  aria-pressed={id === l.id}
                  onClick={() => {
                    choose(l);
                    if (l.kind === "Text") selectText();
                  }}
                >
                  <i style={{ background: l.color }} />
                  {l.hidden ? "Hidden · " : ""}
                  {label(l)}
                </button>
              ))}
              <button aria-pressed={!layer && tab === "Image"} onClick={() => choose()}>
                ▧ Original image
              </button>
            </div>
          </div>
          <div className="pe-props" key={tab}>
            {tab === "Magic" && (
              <>
                <div className="pe-group">
                  <h3>Magic Layers</h3>
                  <button
                    disabled={!extractable}
                    onClick={() => {
                      view("Preview");
                      setMode(null);
                      void readText();
                    }}
                  >
                    {scanning ? "Scanning…" : "Detect text & objects"}
                  </button>
                  <small>
                    {mode === "Erase"
                      ? "Drag over the logo in the preview. Nearby pixels will fill the gap."
                      : "Select text in green or an object outlined in blue."}
                  </small>
                </div>
                <div className="pe-group">
                  <h3>Smart Text</h3>
                  <button
                    disabled={!extractable}
                    aria-pressed={mode === "Smart Text"}
                    onClick={() => {
                      view("Preview");
                      setMode(mode === "Smart Text" ? null : "Smart Text");
                    }}
                  >
                    Draw text box
                  </button>
                  <small>Drag over one line to replace it. Check the text and font.</small>
                </div>
                <div className="pe-group">
                  <h3>Objects · {objects.length}</h3>
                  {objects.length > 0 && (
                    <div className="pe-buttons">
                      {[...objects].reverse().map((l) => (
                        <button
                          key={l.id}
                          onClick={() => {
                            view("Preview");
                            choose(l);
                          }}
                        >
                          {label(l)}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="pe-buttons">
                    {(["Object", "Outline"] as const).map((tool) => (
                      <button
                        key={tool}
                        disabled={!extractable}
                        aria-pressed={mode === tool}
                        onClick={() => {
                          view("Preview");
                          setMode(mode === tool ? null : tool);
                        }}
                      >
                        {tool === "Object" ? "Box" : "Freehand"}
                      </button>
                    ))}
                  </div>
                  <small>
                    {objects.length
                      ? "Select an object to move, resize or delete it."
                      : "Use Box or Freehand for anything the scan misses."}
                  </small>
                </div>
                <div className="pe-group">
                  <h3>Editable text · {detected.length}</h3>
                  <div className="pe-list">
                    {detected.map((l) => (
                      <button
                        key={l.id}
                        title={l.text}
                        onClick={() => {
                          choose(l);
                          selectText();
                        }}
                      >
                        {l.text || "Empty text"}
                      </button>
                    ))}
                  </div>
                  {!detected.length && <small>Text boxes appear here after a scan.</small>}
                </div>
              </>
            )}
            {tab === "Image" && (
              <>
                <div className="pe-group">
                  <h3>Canvas</h3>
                  <label>
                    Format
                    <select
                      value={rule.ratio}
                      disabled={single}
                      onChange={(e) => {
                        const ratio = e.target.value;
                        update({
                          ratio,
                          design: {
                            ...d,
                            layers: d.layers.map((l) => measure(l, dimensions(ratio)[0])),
                          },
                        });
                      }}
                    >
                      {["4:5", "1:1", "9:16"].map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Frame
                    <select
                      value={rule.keepLayout ? "None" : rule.tone}
                      disabled={single}
                      onChange={(e) =>
                        update({
                          keepLayout: e.target.value === "None",
                          tone: e.target.value === "None" ? rule.tone : e.target.value,
                        })
                      }
                    >
                      {["None", "Bold", "Calm", "Playful", "Premium"].map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="pe-group">
                  <h3>
                    Adjustments{" "}
                    <button onClick={() => adjust({ ...defaults, layers: d.layers })}>Reset</button>
                  </h3>
                  <Slider
                    label="Brightness"
                    n={d.brightness}
                    max={200}
                    change={(brightness) => adjust({ brightness }, "brightness")}
                  />
                  <Slider
                    label="Contrast"
                    n={d.contrast}
                    max={200}
                    change={(contrast) => adjust({ contrast }, "contrast")}
                  />
                </div>
                <div className="pe-group">
                  <h3>Image properties</h3>
                  <Slider
                    label="Saturation"
                    n={d.saturation}
                    max={200}
                    change={(saturation) => adjust({ saturation }, "saturation")}
                  />
                  <Slider
                    label="Opacity"
                    n={d.opacity}
                    change={(opacity) => adjust({ opacity }, "opacity")}
                  />
                </div>
                <div className="pe-group">
                  <h3>Colour filter</h3>
                  <div className="pe-swatches">
                    <button
                      aria-pressed={rule.keepColours}
                      title="Original colours"
                      onClick={() => update({ keepColours: true })}
                    >
                      ∅
                    </button>
                    {Object.entries(palettes).map(([key, v]) => (
                      <button
                        key={key}
                        title={key}
                        aria-label={key}
                        style={{ backgroundColor: v }}
                        aria-pressed={!rule.keepColours && rule.palette === key}
                        onClick={() => update({ keepColours: false, palette: key })}
                      />
                    ))}
                  </div>
                  {colorField("Background", d.backdrop, (backdrop) =>
                    adjust({ backdrop }, "backdrop"),
                  )}
                </div>
              </>
            )}
            {tab === "Shape" && (
              <div className="pe-group">
                <h3>Add shape</h3>
                <div className="pe-shapes">
                  {shapes.map((kind, i) => (
                    <button
                      key={kind}
                      title={kind}
                      aria-label={"Add " + kind}
                      onClick={() => add(kind)}
                    >
                      {["▭", "◯", "△", "☆", "╱"][i]}
                    </button>
                  ))}
                </div>
                {!layer && <small>Pick a shape, then drag it on the preview.</small>}
              </div>
            )}
            {tab === "Text" && layer && (
              <div className="pe-group">
                <h3>Text</h3>
                <textarea
                  aria-label="Layer text"
                  ref={input}
                  rows={2}
                  maxLength={240}
                  value={layer.text}
                  onChange={(e) => edit({ text: e.target.value })}
                />
                <div className="pe-buttons">
                  <select
                    aria-label="Font family"
                    value={layer.font}
                    onChange={(e) => edit({ font: e.target.value })}
                  >
                    {fonts.map((font) => (
                      <option key={font} style={{ fontFamily: font }}>
                        {font}
                      </option>
                    ))}
                  </select>
                  <button
                    aria-label="Bold"
                    aria-pressed={layer.bold}
                    onClick={() => edit({ bold: !layer.bold })}
                  >
                    <b>B</b>
                  </button>
                  <button
                    aria-label="Italic"
                    aria-pressed={layer.italic}
                    onClick={() => edit({ italic: !layer.italic })}
                  >
                    <em>I</em>
                  </button>
                </div>
              </div>
            )}
            {layer && tab === "Object" && (
              <div className="pe-group">
                <h3>Selected object</h3>
                <small>Drag to move, resize from a corner or rotate with the top handle.</small>
                <small>
                  Hide or delete to leave the filled background. Undo restores your last change.
                </small>
              </div>
            )}
            {layer && (tab === "Shape" || tab === "Text" || tab === "Object") && (
              <>
                <div className="pe-group">
                  <h3>Appearance</h3>
                  {layer.kind !== "Object" &&
                    colorField("Fill", layer.color, (color) => edit({ color }))}
                  <Slider
                    label="Opacity"
                    n={layer.opacity}
                    change={(opacity) => edit({ opacity })}
                  />
                  {layer.kind === "Rectangle" && (
                    <Slider
                      label="Corners"
                      unit="px"
                      n={layer.radius}
                      change={(radius) => edit({ radius })}
                    />
                  )}
                </div>
                <div className="pe-group">
                  <h3>Transform</h3>
                  {layer.kind === "Text" ? (
                    <Slider
                      label="Font size"
                      unit="px"
                      n={layer.size}
                      min={12}
                      max={240}
                      change={(size) => edit({ size })}
                    />
                  ) : (
                    <>
                      <Slider
                        label="Width"
                        min={1}
                        max={150}
                        n={layer.w}
                        change={(w) => edit({ w })}
                      />
                      <Slider
                        label="Height"
                        min={1}
                        max={150}
                        n={layer.h}
                        change={(h) => edit({ h })}
                      />
                    </>
                  )}
                  <Slider
                    label="Rotation"
                    min={-180}
                    max={180}
                    n={layer.rotation}
                    unit="°"
                    change={(rotation) => edit({ rotation })}
                  />
                </div>
                <div className="pe-group">
                  <h3>Layer actions</h3>
                  <div className="pe-buttons">
                    <button disabled={index === d.layers.length - 1} onClick={() => order(1)}>
                      ↑ Raise
                    </button>
                    <button disabled={index === 0} onClick={() => order(-1)}>
                      ↓ Lower
                    </button>
                    <button onClick={() => edit({ x: 50, y: 50 })}>Center</button>
                    <button onClick={() => edit({ hidden: !layer.hidden })}>
                      {layer.hidden ? "Show" : "Hide"}
                    </button>
                    <button onClick={() => add(layer.kind, layer)}>Duplicate</button>
                    <button className="pe-delete" onClick={remove}>
                      Delete
                    </button>
                  </div>
                </div>
              </>
            )}
            {tab === "AI" && (
              <>
                <div className="pe-group pe-wide">
                  <h3>Custom instructions</h3>
                  <textarea
                    rows={3}
                    maxLength={2000}
                    placeholder="Describe changes to the original image…"
                    value={rule.instruction}
                    onChange={(e) => update({ instruction: e.target.value }, "instruction")}
                  />
                </div>
                <div className="pe-group">
                  <h3>Preserve original</h3>
                  {(["keepText", "keepLayout", "keepColours"] as const).map((key, i) => (
                    <label key={key} className="pe-check">
                      <input
                        type="checkbox"
                        checked={rule[key]}
                        onChange={() => update({ [key]: !rule[key] })}
                      />
                      {["Text", "Layout", "Colours"][i]}
                    </label>
                  ))}
                  <label>
                    Tone
                    <select value={rule.tone} onChange={(e) => update({ tone: e.target.value })}>
                      {["Bold", "Calm", "Playful", "Premium"].map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="pe-group">
                  <h3>AI edits</h3>
                  <small>
                    Instructions or rewriting use paid OpenAI image edits. Text and shapes are added
                    after the AI edit.
                  </small>
                  <button onClick={() => update({ instruction: "", keepText: true })}>
                    Use local tools only
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
        <footer>
          {single && <button onClick={categoryMode}>Category rule</button>}
          <small>
            {single ? (
              job?.state === "Approved" ? (
                "This poster only · Approved JPG stays unchanged."
              ) : (
                "This poster only · Save to send for review."
              )
            ) : (
              <>
                Applies to unapproved posters and future picks in {category.name}. Approved files
                stay unchanged.
              </>
            )}
          </small>
          {ai && (
            <strong>
              {reviews.hasKey
                ? "AI edits may incur charges."
                : "AI edits require an OpenAI key in Settings."}
            </strong>
          )}
          {message && <span role="status">{message}</span>}
          {(error || reviews.error) && <span role="alert">{error || reviews.error}</span>}
        </footer>
      </section>
    </div>
  );
}
