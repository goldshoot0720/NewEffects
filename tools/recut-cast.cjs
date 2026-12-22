// node tools/recut-cast.cjs [transparent-sheet-directory] (npm package sharp).
// Supply all sheets or just the sets to replace. cast.json specifies membership and order.
// With no arguments re-trim existing individual PNGs and refresh the portrait atlas.
const fs = require("node:fs"),
  path = require("node:path"),
  sharp = require("sharp");
const root = path.resolve(__dirname, "../assets/ref/cast");
const portraitsOnly = process.argv[2] === "--portraits-only";
// Batch redraws stage the new sprites and atlas before replacing the live files.
const output = portraitsOnly && process.argv[3] ? process.argv[3] : root;
const manifest = path.join(output, "cast.json");
const cast = JSON.parse(fs.readFileSync(manifest));
const sheets = portraitsOnly ? null : process.argv[2];
// For raised hands, hats and long ponytails the topmost pixels are off-centre.
// Locate these faces in normalized sprite coordinates for playlist thumbnails.
const portraitCenters = {
  // 雨上がりのミライ的帽子也要留在播放清單頭像裡。
  "ameagari-0-full.png": [0.48, 0.21],
  "ameagari-1-full.png": [0.57, 0.24],
  "ameagari-2-full.png": [0.46, 0.24],
  "ameagari-3-full.png": [0.50, 0.21],
  "anaru-1.png": [0.72, 0.19],
  "anaru-2.png": [0.42, 0.22],
  "dgc-0.png": [0.5, 0.12],
  "dgc-1.png": [0.5, 0.17],
  "dgc-2.png": [0.5, 0.33],
  "kaguya-1.png": [0.64, 0.13],
  "kaze-2.png": [0.51, 0.20],
  "lucky-0.png": [0.50, 0.21],
  "lucky-1.png": [0.50, 0.19],
  "major-3.png": [0.52, 0.19],
  "major-6.png": [0.47, 0.21],
  "nagase-0.png": [0.48, 0.105],
  "stage-0.png": [0.55, 0.16],
  "stage-8.png": [0.44, 0.17],
  "vwest-3.png": [0.57, 0.21],
  "vending-0.png": [0.64, 0.29],
  "vending-1.png": [0.64, 0.14],
  "vending-2.png": [0.44, 0.12],
  "vending-4.png": [0.49, 0.13],
  "vending-6.png": [0.51, 0.14],
  "vending-11.png": [0.52, 0.17],
  "vending-13.png": [0.45, 0.12],
};
// Portrait window height as a share of the sprite height.
const portraitSpans = {
  // 帽子和臉需要較高的頭像窗
  "ameagari-0-full.png": 0.42,
  "ameagari-1-full.png": 0.42,
  "ameagari-2-full.png": 0.42,
  "ameagari-3-full.png": 0.42,
  "dgc-0.png": 0.42,
  "dgc-1.png": 0.42,
  "dgc-2.png": 0.54,
  "jikan-0.png": 0.46,
  "jikan-1.png": 0.46,
  "jikan-2.png": 0.46,
};
const tile = 96,
  cols = 16;
// Segment by alpha, not fixed-width columns. Hands, hair and shoes can cross the
// midpoint of a sheet without touching the next character.
function components(p, w, h) {
  let mark = new Int32Array(w * h),
    queue = new Int32Array(w * h),
    parts = [];
  for (let i = 0; i < w * h; i++)
    if (!mark[i] && p[i * 4 + 3] >= 10) {
      let id = parts.length + 1,
        lo = w,
        hi = 0,
        top = h,
        bot = 0,
        n = 1;
      queue[0] = i;
      mark[i] = id;
      for (let j = 0; j < n; j++) {
        const q = queue[j],
          x = q % w,
          y = (q / w) | 0;
        if (x < lo) lo = x;
        if (x > hi) hi = x;
        if (y < top) top = y;
        if (y > bot) bot = y;
        for (let yy = Math.max(0, y - 1); yy <= Math.min(h - 1, y + 1); yy++)
          for (
            let xx = Math.max(0, x - 1);
            xx <= Math.min(w - 1, x + 1);
            xx++
          ) {
            let k = yy * w + xx;
            if (!mark[k] && p[4 * k + 3] >= 10) {
              mark[k] = id;
              queue[n++] = k;
            }
          }
      }
      parts.push({ id, n, lo, hi, top, bot });
    }
  return { parts: parts.sort((a, b) => b.n - a.n), mark };
}
async function pixels(file) {
  const {
    data,
    info: { width: w, height: h },
  } = await sharp(file)
    .toColourspace("srgb")
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, w, h, ...components(data, w, h) };
}
async function cut(m, image, parts, sheet) {
  const { data, w, mark } = image;
  const ids = new Set(parts.map((p) => p.id));
  const minY = Math.min(...parts.map((p) => p.top)),
    maxY = Math.max(...parts.map((p) => p.bot));
  const minX = Math.min(...parts.map((p) => p.lo)),
    maxX = Math.max(...parts.map((p) => p.hi));
  const height = maxY - minY + 1,
    pad = Math.max(5, Math.ceil(height * 0.009));
  if (height < 200 || maxX - minX < 60) throw Error("Bad crop " + m.file);
  const left = minX - pad,
    top = minY - pad;
  m.w = maxX - minX + 1 + 2 * pad;
  m.h = height + 2 * pad;
  const out = Buffer.alloc(m.w * m.h * 4);
  let head = 0,
    count = 0;
  for (let y = minY; y <= maxY; y++)
    for (let x = minX; x <= maxX; x++) {
      const k = y * w + x;
      if (!ids.has(mark[k])) continue;
      const o = ((y - top) * m.w + x - left) * 4;
      out.writeUInt32LE(data.readUInt32LE(k * 4), o);
      if (sheet && out[o + 3] >= 249) out[o + 3] = 255;
      if (y - minY < height * 0.16 && out[o + 3] > 128) {
        head += x - left;
        count++;
      }
    }
  if (sheet) {
    m.headX = Math.round(head / count);
    m.headY = Math.round(height * 0.105) + pad;
    m.sheet = "live/" + sheet + ".png";
    m.source = [left, top];
  } else {
    m.headX -= left;
    m.headY -= top;
    m.source[0] += left;
    m.source[1] += top;
  }
  if (!Number.isFinite(m.headX)) throw Error("Missing head " + m.file);
  await sharp(out, { raw: { width: m.w, height: m.h, channels: 4 } })
    .png({ adaptiveFiltering: true, compressionLevel: 9 })
    .toFile(path.join(root, m.file));
}
async function split(id, targets) {
  const image = await pixels(path.join(sheets, id + ".png"));
  const figures = image.parts
    .filter((p) => p.n > image.w * image.h * 0.023 && p.bot - p.top > image.h * 0.52)
    .sort((a, b) => a.lo - b.lo);
  if (figures.length !== targets.length)
    throw Error("Check silhouettes in sheet " + id);
  for (const [i, fig] of figures.entries())
    await cut(targets[i], image, [fig], String(id));
}
async function main() {
  if (sheets) {
    const groups = new Map();
    for (const member of Object.values(cast).flat()) {
      if (!member.sheet.startsWith("live/")) continue;
      const id = path.basename(member.sheet, ".png");
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id).push(member);
    }
    let updated = 0;
    for (const [id, targets] of groups) {
      if (!fs.existsSync(path.join(sheets, id + ".png"))) continue;
      await split(id, targets);
      updated += targets.length;
    }
    if (!updated) throw Error("No known cast sheets in " + sheets);
    console.log("New illustrations:", updated);
  }
  for (const [sheet, order] of [
    ["idol", [4, 0, 1, 2, 3]],
    ["rooftop", [4, 1, 0, 2, 3, 11]],
  ]) {
    order.forEach((index, i) => {
      cast[sheet][i].name = cast.casual[index].name;
    });
  }
  const portraits = [];
  for (const [key, items] of Object.entries(cast)) {
    if (key === "mirai") continue; // old composite, not a gallery cutout
    for (const m of items) {
      const staged = path.join(output, m.file);
      const source = output === root || fs.existsSync(staged) ? staged : path.join(root, m.file);
      if (!sheets && !portraitsOnly) {
        const image = await pixels(source);
        // Keep separate accessories; discard isolated specks below 0.002% of area.
        const parts = image.parts.filter(
          (p) => p.n >= Math.max(4, image.parts[0].n * 0.00002),
        );
        await cut(m, image, parts);
      }
      // Redraws already have a reviewed face position in their new canvas.
      const center = m.sheet === "live/redrawn-" + m.file ? null : portraitCenters[m.file];
      if (center) {
        m.headX = Math.round(m.w * center[0]);
        m.headY = Math.round(m.h * center[1]);
      }
      // The D.U.P. trio are chibi, so their heads need a taller portrait window.
      const span = key === "robotBunny" ? 0.65 : key === "sylphy" ? 0.445 : portraitSpans[m.file] ?? 0.3;
      const size = Math.min(m.w, Math.round(m.h * span));
      const left = Math.max(
        0,
        Math.min(m.w - size, Math.round(m.headX - size * 0.5)),
      );
      const top = Math.max(
        0,
        Math.min(m.h - size, Math.round(m.headY - size * (span > 0.4 ? 0.5 : 0.4))),
      );
      const input = await sharp(source)
        .extract({ width: size, height: size, left, top })
        .resize(tile)
        .png()
        .toBuffer();
      m.portrait = portraits.length;
      portraits.push({
        input,
        left: (m.portrait % cols) * tile,
        top: Math.floor(m.portrait / cols) * tile,
      });
    }
  }
  const rows = Math.ceil(portraits.length / cols);
  const atlas = await sharp({
    create: {
      width: cols * tile,
      height: rows * tile,
      channels: 4,
      background: "#0000",
    },
  })
    .composite(portraits)
    .webp({ quality: 88 })
    .toBuffer();
  // Publish only after the encoder completes, even if a rebuild is interrupted.
  const tmp = path.join(output, ".portraits-" + process.pid + ".webp");
  fs.writeFileSync(tmp, atlas);
  fs.renameSync(tmp, path.join(output, "portraits.webp"));
  fs.writeFileSync(manifest, JSON.stringify(cast, null, 1) + "\n");
  console.log("Cutouts:", portraits.length);
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
