import sharp from "sharp";
import { spawn } from "node:child_process";
import type { Cut, TextRegion, Point } from "../src/posterModel";

// Pass only image bytes through stdin. The command is constant, including for user-selected regions.
const recognize = `
$ErrorActionPreference='Stop'
[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
Add-Type -AssemblyName System.Runtime.WindowsRuntime
[Windows.Storage.Streams.InMemoryRandomAccessStream,Windows.Storage.Streams,ContentType=WindowsRuntime] > $null
[Windows.Graphics.Imaging.BitmapDecoder,Windows.Graphics.Imaging,ContentType=WindowsRuntime] > $null
[Windows.Media.Ocr.OcrEngine,Windows.Foundation,ContentType=WindowsRuntime] > $null
$task=[System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation' + [char]96 + '1' } | Select-Object -First 1
function Wait-ImageOperation($op,$type) {
  $task.MakeGenericMethod($type).Invoke($null,@($op)).GetAwaiter().GetResult()
}
$stream=[Windows.Storage.Streams.InMemoryRandomAccessStream]::new()
$writer=[Windows.Storage.Streams.DataWriter]::new($stream)
$writer.WriteBytes([Convert]::FromBase64String([Console]::In.ReadToEnd()))
$null=Wait-ImageOperation $writer.StoreAsync() ([uint32])
$stream.Seek(0)
$decoder=Wait-ImageOperation ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
$bitmap=Wait-ImageOperation $decoder.GetSoftwareBitmapAsync() ([Windows.Graphics.Imaging.SoftwareBitmap])
$engine=[Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
$result=Wait-ImageOperation $engine.RecognizeAsync($bitmap) ([Windows.Media.Ocr.OcrResult])
$lines=@(foreach($line in $result.Lines){
  $words=@(foreach($word in $line.Words){
    $b=$word.BoundingRect
    @{x=$b.X;y=$b.Y;w=$b.Width;h=$b.Height}
  })
  if ($words.Count) { @{text=$line.Text;words=$words} }
})
ConvertTo-Json -InputObject $lines -Depth 5 -Compress
`;
type Box = Pick<TextRegion, "x" | "y" | "w" | "h">;
type Line = { text: string; words: Box[] };
let scanning = false;
async function readLines(bytes: Buffer): Promise<Line[]> {
  if (process.platform !== "win32")
    throw Error("Automatic text detection needs Windows OCR. Draw a Smart Text box instead.");
  if (scanning) throw Error("A text scan is already running. Please retry shortly.");
  scanning = true;
  try {
    return await new Promise<Line[]>((resolve, reject) => {
      const proc = spawn(
        "powershell.exe",
        ["-NoProfile", "-NonInteractive", "-Command", recognize],
        { windowsHide: true, timeout: 20000 },
      );
      let out = "";
      const fail = () =>
        reject(Error("Windows OCR is unavailable. Draw a Smart Text box instead."));
      proc.on("error", fail);
      proc.stdin.on("error", fail);
      proc.stdout.setEncoding("utf8").on("data", (s) => (out += s));
      proc.stderr.resume();
      proc.on("close", (code) => {
        if (code !== 0) return fail();
        try {
          resolve(JSON.parse(out));
        } catch {
          fail();
        }
      });
      proc.stdin.end(bytes.toString("base64"));
    });
  } finally {
    scanning = false;
  }
}

export async function detectText(image: Buffer, region?: Box): Promise<TextRegion[]> {
  const {
    data,
    info: { width, height },
  } = await sharp(image)
    .removeAlpha()
    .toColourspace("srgb")
    .raw()
    .toBuffer({ resolveWithObject: true });
  const crop = region || { x: 0, y: 0, w: width, h: height };
  if (
    ![crop.x, crop.y, crop.w, crop.h].every(Number.isInteger) ||
    crop.x < 0 ||
    crop.y < 0 ||
    crop.w < 2 ||
    crop.h < 2 ||
    crop.x + crop.w > width ||
    crop.y + crop.h > height
  )
    throw Error("Invalid text selection.");
  const scale = Math.min(3, Math.max(1, Math.floor(2400 / Math.max(crop.w, crop.h))));
  const bytes = await sharp(image)
    .extract({ left: crop.x, top: crop.y, width: crop.w, height: crop.h })
    .resize(crop.w * scale, crop.h * scale)
    .grayscale()
    .normalize()
    .png()
    .toBuffer();
  const lines = await readLines(bytes);
  // Large white scores and tightly spaced digits are often missed at full resolution.
  if (!region || !lines.length) {
    const sw = region ? crop.w : 640,
      sh = Math.round((sw * crop.h) / crop.w);
    const factor = Math.min(3, Math.max(1, Math.floor(2400 / Math.max(sw, sh))));
    const highContrast = await sharp(image)
      .extract({ left: crop.x, top: crop.y, width: crop.w, height: crop.h })
      .resize(sw, sh, { fit: "fill" })
      .threshold(205)
      .negate()
      .png()
      .toBuffer();
    const alt = await readLines(
      await sharp(highContrast)
        .resize(sw * factor, sh * factor)
        .grayscale()
        .png()
        .toBuffer(),
    );
    const sx = (crop.w * scale) / (sw * factor),
      sy = (crop.h * scale) / (sh * factor);
    for (const line of alt) {
      if (!region && !/^[\d.,()+%:/ -]*\d[\d.,()+%:/ -]*$/.test(line.text)) continue;
      const words = line.words.map((b) => ({ x: b.x * sx, y: b.y * sy, w: b.w * sx, h: b.h * sy }));
      const match = lines.find((l) =>
        l.words.some((a) =>
          words.some(
            (b) =>
              Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 0.45 * Math.min(a.w, b.w) &&
              Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 0.45 * Math.min(a.h, b.h),
          ),
        ),
      );
      if (!match) lines.push({ text: line.text, words });
      else if (/^\(\d+\)$/.test(line.text) && /^\d+\)$/.test(match.text)) match.text = line.text;
    }
  }
  return lines
    .map(({ text, words }) => {
      const x = Math.max(0, crop.x + Math.floor(Math.min(...words.map((b) => b.x)) / scale) - 3);
      const y = Math.max(0, crop.y + Math.floor(Math.min(...words.map((b) => b.y)) / scale) - 3);
      const w =
        Math.min(width, crop.x + Math.ceil(Math.max(...words.map((b) => b.x + b.w)) / scale) + 3) -
        x;
      const h =
        Math.min(height, crop.y + Math.ceil(Math.max(...words.map((b) => b.y + b.h)) / scale) + 3) -
        y;
      // Sample pixels furthest from the border colour to estimate the lettering.
      const lum = (i: number) => data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
      let bg = 0;
      for (let a = x; a < x + w; a++)
        bg += lum((y * width + a) * 3) + lum(((y + h - 1) * width + a) * 3);
      bg /= 2 * w;
      let ink = 0,
        contrast = -1;
      for (let b = y; b < y + h; b += 2)
        for (let a = x; a < x + w; a += 2) {
          const i = (b * width + a) * 3;
          if (Math.abs(lum(i) - bg) > contrast) {
            ink = i;
            contrast = Math.abs(lum(i) - bg);
          }
        }
      return {
        x,
        y,
        w,
        h,
        text: text.slice(0, 240),
        color: "#" + data.subarray(ink, ink + 3).toString("hex"),
      };
    })
    .filter((b) => b.text.trim() && b.w > 4 && b.h > 4);
}

let detecting = false;
export async function scanPoster(
  image: Buffer,
  region?: Parameters<typeof detectText>[1],
  includeObjects = false,
) {
  if (region || !includeObjects) return { regions: await detectText(image, region) };
  if (detecting) throw Error("A poster scan is in progress. Please retry shortly.");
  detecting = true;
  const warnings: string[] = [];
  try {
    const regions = await detectText(image).catch((e: Error) => {
      warnings.push(e.message);
      return [];
    });
    const outlines = await new Promise<Point[][]>((resolve, reject) => {
      const proc = spawn(
        process.platform === "win32" ? "python" : "python3",
        ["-I", "server/detectObjects.py"],
        { windowsHide: true, timeout: 30000 },
      );
      let out = "";
      proc.stdout.setEncoding("utf8").on("data", (chunk) => (out += chunk));
      proc.stderr.resume();
      proc.on("error", reject);
      proc.stdin.on("error", reject);
      proc.on("close", (code) => {
        if (code !== 0) return reject();
        try {
          resolve(JSON.parse(out));
        } catch {
          reject();
        }
      });
      proc.stdin.end(JSON.stringify({ image: image.toString("base64"), regions }));
    }).catch(() => {
      warnings.push(
        "Object detection unavailable. Check Python, OpenCV, NumPy and ONNX Runtime or use Freehand.",
      );
      return [];
    });
    return { regions, outlines, warning: warnings.join(" ") };
  } finally {
    detecting = false;
  }
}

// Extract each mask from the unchanged photo. Fill its old location from the
// surrounding unmasked pixels in both directions, weighted by distance.
export async function splitPoster(image: Buffer, cuts: Cut[], allCuts = cuts) {
  const {
    data,
    info: { width, height },
  } = await sharp(image)
    .removeAlpha()
    .toColourspace("srgb")
    .raw()
    .toBuffer({ resolveWithObject: true });
  const mask = new Uint8Array(width * height);
  const protectedPixels = new Uint8Array(width * height);
  // Do not lift lettering or erased logos along with an automatically cut subject.
  for (const cut of allCuts) {
    if (cut.type === "object") continue;
    const xs = cut.points.map((p) => p[0]),
      ys = cut.points.map((p) => p[1]);
    const left = Math.min(...xs),
      right = Math.min(width, Math.max(...xs));
    const bottom = Math.min(height, Math.max(...ys));
    for (let y = Math.min(...ys); y < bottom; y++)
      protectedPixels.fill(1, y * width + left, y * width + right);
  }
  const objects: Record<string, string> = Object.create(null);
  let area = 0;
  for (const cut of cuts) {
    const xs = cut.points.map((p) => p[0]),
      ys = cut.points.map((p) => p[1]);
    const left = Math.min(...xs),
      top = Math.min(...ys),
      w = Math.max(...xs) - left,
      h = Math.max(...ys) - top;
    area += w * h;
    if (w < 2 || h < 2 || left + w > width || top + h > height || area > width * height * 4)
      throw Error("Invalid selection size.");
    const pixels = cut.type === "object" ? Buffer.alloc(w * h * 4) : null;
    for (let row = top; row < top + h; row++) {
      const edges: number[] = [];
      for (let k = 0; k < cut.points.length; k++) {
        const [x, y] = cut.points[k],
          [u, v] = cut.points[(k + 1) % cut.points.length];
        if (row < y !== row < v) edges.push(Math.round(x + ((row + 0.5 - y) * (u - x)) / (v - y)));
      }
      edges.sort((a, b) => a - b);
      for (let k = 0; k + 1 < edges.length; k += 2)
        for (let col = edges[k]; col < edges[k + 1]; col++) {
          const i = row * width + col;
          if (cut.automatic && cut.type === "object" && protectedPixels[i]) continue;
          mask[i] = 1;
          if (pixels) {
            const to = ((row - top) * w + col - left) * 4;
            pixels[to] = data[i * 3];
            pixels[to + 1] = data[i * 3 + 1];
            pixels[to + 2] = data[i * 3 + 2];
            pixels[to + 3] = 255;
          }
        }
    }
    if (pixels) {
      const png = await sharp(pixels, { raw: { width: w, height: h, channels: 4 } })
        .png()
        .toBuffer();
      objects[cut.id] = "data:image/png;base64," + png.toString("base64");
    }
  }
  const out = Buffer.from(data);
  const weights = new Float32Array(mask.length);
  for (const stride of [1, width]) {
    const across = stride === 1 ? width : height;
    const count = stride === 1 ? height : width;
    for (let line = 0; line < count; line++) {
      const start = stride === 1 ? line * width : line;
      for (let a = 0; a < across;) {
        if (!mask[start + a * stride]) {
          a++;
          continue;
        }
        const before = a - 1;
        while (a < across && mask[start + a * stride]) a++;
        const after = a;
        if (before < 0 && after === across) continue;
        for (let n = before + 1; n < after; n++) {
          const i = start + n * stride;
          const l = before < 0 ? 0 : 1 / (n - before),
            r = after === across ? 0 : 1 / (after - n);
          for (let c = 0; c < 3; c++) {
            const first = l ? data[3 * (start + before * stride) + c] * l : 0;
            const last = r ? data[3 * (start + after * stride) + c] * r : 0;
            out[i * 3 + c] = Math.round(
              (out[i * 3 + c] * weights[i] + first + last) / (weights[i] + l + r),
            );
          }
          weights[i] += l + r;
        }
      }
    }
  }
  const background = await sharp(out, { raw: { width, height, channels: 3 } })
    .png()
    .toBuffer();
  return { background, objects };
}
