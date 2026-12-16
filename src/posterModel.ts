export const fonts = [
  "Arial",
  "Georgia",
  "Impact",
  "Verdana",
  "Times New Roman",
  "Courier New",
  "Trebuchet MS",
  "Segoe UI",
];
export const shapes = ["Rectangle", "Ellipse", "Triangle", "Star", "Line"] as const;
export type Kind = "Text" | "Object" | (typeof shapes)[number];
export type Point = [number, number];
export const maxLayers = 128;
export type Cut = {
  id: string;
  points: Point[];
  type: "text" | "object" | "erase";
  automatic?: boolean;
};
export type TextRegion = {
  x: number;
  y: number;
  w: number;
  h: number;
  text: string;
  color: string;
};
export type Layer = {
  cutId?: string;
  useSourceText?: boolean;
  id: string;
  kind: Kind;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  opacity: number;
  color: string;
  text: string;
  font: string;
  bold: boolean;
  italic: boolean;
  size: number;
  radius: number;
  hidden: boolean;
};
export type Design = {
  cuts?: Cut[];
  postId?: string;
  brightness: number;
  contrast: number;
  saturation: number;
  opacity: number;
  backdrop: string;
  layers: Layer[];
};
export const defaults: Design = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  opacity: 100,
  backdrop: "#101715",
  layers: [],
};
export const dimensions = (ratio: string): [number, number] =>
  ratio === "9:16" ? [864, 1536] : ratio === "1:1" ? [1024, 1024] : [1024, 1280];
export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(v, min));
// Keep the exact original lettering until that line is changed. Deleting a layer
// leaves its cut active, just like hiding it or replacing its text.
export function activeCuts(d: Design) {
  const intact = new Set(d.layers.filter((l) => l.useSourceText && !l.hidden).map((l) => l.cutId));
  return d.cuts?.filter((c) => c.type !== "text" || !intact.has(c.id));
}
export function normalize(d?: Design): Design {
  if (!d) return defaults;
  const num = (v: number, min: number, max: number) =>
    Number.isFinite(v) ? clamp(v, min, max) : max;
  const hex = (v: string) => (typeof v === "string" && /^#[\da-f]{6}$/i.test(v) ? v : "#ffffff");
  if (!Array.isArray(d.layers) || d.layers.length > maxLayers) throw Error("Invalid layers");
  const cuts = d.cuts || [];
  if (!Array.isArray(cuts) || cuts.length > maxLayers || (cuts.length && !d.postId))
    throw Error("Invalid selections");
  const ids = new Set<string>();
  for (const cut of cuts) {
    if (
      !/^[a-zA-Z0-9-]{1,60}$/.test(cut.id) ||
      ids.has(cut.id) ||
      !["text", "object", "erase"].includes(cut.type) ||
      !Array.isArray(cut.points) ||
      cut.points.length < 3 ||
      cut.points.length > (cut.automatic && cut.type === "object" ? 240 : 64) ||
      cut.points.some(
        (p) =>
          !Array.isArray(p) ||
          p.length !== 2 ||
          p.some((n) => !Number.isInteger(n) || n < 0 || n > 1536),
      )
    )
      throw Error("Invalid selection");
    ids.add(cut.id);
  }
  return {
    ...(cuts.length ? { cuts, postId: d.postId } : {}),
    brightness: num(d.brightness, 0, 200),
    contrast: num(d.contrast, 0, 200),
    saturation: num(d.saturation, 0, 200),
    opacity: num(d.opacity, 0, 100),
    backdrop: hex(d.backdrop),
    layers: d.layers.map((l, i) => ({
      id: String(l.id || i).slice(0, 60),
      cutId: l.cutId && ids.has(l.cutId) ? l.cutId : undefined,
      useSourceText:
        l.useSourceText === true && l.kind === "Text" && l.cutId === l.id && ids.has(l.id),
      kind:
        l.kind === "Text" || l.kind === "Object" || shapes.includes(l.kind) ? l.kind : "Rectangle",
      x: num(l.x, 0, 100),
      y: num(l.y, 0, 100),
      w: num(l.w, 1, 150),
      h: num(l.h, 1, 150),
      rotation: num(l.rotation, -180, 180),
      opacity: num(l.opacity, 0, 100),
      color: hex(l.color),
      text: String(l.text || "").slice(0, 240),
      font: fonts.includes(l.font) ? l.font : fonts[0],
      bold: !!l.bold,
      italic: !!l.italic,
      size: num(l.size, 12, 240),
      radius: num(l.radius, 0, 100),
      hidden: !!l.hidden,
    })),
  };
}
const xml = (str: string) =>
  str
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
export function layerGeometry(l: Layer, width: number, height: number) {
  const lines = l.text.split("\n");
  const w = (l.w * width) / 100;
  const h =
    l.kind === "Text" && !l.useSourceText ? l.size * 1.2 * lines.length : (l.h * height) / 100;
  return { x: (l.x * width) / 100, y: (l.y * height) / 100, w, h, lines };
}
export function overlay(
  d: Design,
  width: number,
  height: number,
  objects: Record<string, string> = {},
) {
  const elements = normalize(d)
    .layers.filter((l) => !l.hidden && !l.useSourceText)
    .map((l) => {
      const { x, y, w, h, lines } = layerGeometry(l, width, height);
      let body = "";
      if (l.kind === "Object") {
        const src = objects[l.cutId || ""];
        if (!src || !/^data:image\/png;base64,[a-zA-Z0-9+/=]+$/.test(src)) return "";
        body = `<image x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" preserveAspectRatio="none" xlink:href="${src}"/>`;
      } else if (l.kind === "Text")
        body = lines
          .map(
            (line, i) =>
              `<text x="0" y="${-h / 2 + (i * 1.2 + 0.95) * l.size}" text-anchor="middle" font-family="${l.font}" font-size="${l.size}" font-weight="${l.bold ? 700 : 400}" font-style="${l.italic ? "italic" : "normal"}" xml:space="preserve">${xml(line)}</text>`,
          )
          .join("");
      else if (l.kind === "Ellipse") body = `<ellipse rx="${w / 2}" ry="${h / 2}"/>`;
      else if (l.kind === "Triangle")
        body = `<polygon points="0,${-h / 2} ${w / 2},${h / 2} ${-w / 2},${h / 2}"/>`;
      else if (l.kind === "Star")
        body =
          '<polygon points="' +
          Array.from({ length: 10 }, (_, i) => {
            const a = (i * Math.PI) / 5,
              r = i % 2 ? 0.22 : 0.5;
            return [Math.sin(a) * w * r, -Math.cos(a) * h * r].join(",");
          }).join(" ") +
          '"/>';
      else body = `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${l.radius}"/>`;
      return `<g transform="translate(${x} ${y}) rotate(${l.rotation})" fill="${l.color}" opacity="${l.opacity / 100}">${body}</g>`;
    })
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${elements}</svg>`;
}
