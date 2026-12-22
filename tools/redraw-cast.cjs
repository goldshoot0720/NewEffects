// List the next unprocessed full-body cutouts, or import a reviewed batch.
// node tools/redraw-cast.cjs [batch.json | --wait | --finish]
// Batch format: {"sheet-0.png":{"png":"/path/to/transparent.png","head":[0.5,0.13]}}
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {execFileSync} = require('node:child_process');
const assert = require('node:assert/strict');

const project = path.resolve(__dirname, '..');
const root = path.join(project, 'assets/ref/cast');
const manifest = path.join(root, 'cast.json');
const pv = path.join(project, 'pv.js');
const original = fs.readFileSync(manifest, 'utf8');
const cast = JSON.parse(original);
const batchLimit = 9;
const html = fs.readFileSync(path.join(project, 'cast.html'), 'utf8');
const groups = vm.runInNewContext(html.slice(html.indexOf('const groups = ['), html.indexOf('const $ = ')) + ';groups');
const members = new Map();
const ordered = new Set([...groups.map(([key]) => key), ...Object.keys(cast)]);
ordered.delete('mirai');
for (const id of ordered) {
  for (const m of cast[id]) {
    if (!members.has(m.file)) members.set(m.file, []);
    members.get(m.file).push(m);
  }
}
function reviewed(m) {
  return m.sheet === 'live/redrawn-' + m.file;
}
function pending() {
  const todo = [...ordered].filter(id => !cast[id].every(reviewed));
  const done = [...members.values()].filter(entries => entries.every(reviewed)).length;
  console.log(ordered.size - todo.length, '/', ordered.size, 'groups reviewed');
  console.log(done, '/', members.size, 'unique cutouts reviewed');
  if (!todo.length) return;
  // Follow cast.html from top to bottom. Skip already reviewed shared cutouts.
  const [next] = todo;
  const remaining = cast[next].filter(m => !reviewed(m));
  console.log(next, remaining.length, 'of', cast[next].length, 'remaining');
  for (const m of remaining.slice(0, batchLimit)) console.log(m.file, m.name);
}
async function update(batchFile) {
  const sharp = require('sharp');
  const batch = JSON.parse(fs.readFileSync(batchFile, 'utf8'));
  assert(Object.keys(batch).length <= batchLimit, 'Too many cutouts in this batch');
  assert([...ordered].some(id => Object.keys(batch).every(file => cast[id].some(m => m.file === file))),
    'A batch must contain cutouts from a single group');
  const originalPV = fs.readFileSync(pv, 'utf8');
  let source = originalPV;
  const images = new Map();
  for (const [file, {png, head}] of Object.entries(batch)) {
    const entries = members.get(file);
    assert(entries && path.basename(file) === file, file);
    assert(entries.some(m => m.sheet !== 'live/redrawn-' + file), file + ' already reviewed');
    const image = sharp(path.resolve(path.dirname(batchFile), png));
    const {format, width, height, hasAlpha} = await image.metadata();
    assert(format === 'png' && hasAlpha && height >= 700 && width >= 200, file);
    const alpha = await image.clone().extractChannel('alpha').raw().toBuffer();
    let visible = 0;
    for (let i = 0; i < alpha.length; i++) {
      if (alpha[i] < 128) continue;
      visible++;
      assert(i >= width && i < alpha.length - width && i % width && i % width !== width - 1, file + ' touches edge');
    }
    assert(visible > alpha.length * 0.05 && visible < alpha.length * 0.9, file);
    assert(Array.isArray(head) && head.length === 2 && head.every(v => Number.isFinite(v) && v > 0 && v < 1), file);
    const pad = 8;
    const w = width + pad * 2, h = height + pad * 2;
    const headX = pad + Math.round(width * head[0]), headY = pad + Math.round(height * head[1]);
    const data = await image.extend({top: pad, bottom: pad, left: pad, right: pad, background: '#0000'})
      .png({compressionLevel: 9, adaptiveFiltering: true}).toBuffer();
    images.set(file, data);
    for (const m of entries) {
      Object.assign(m, {w, h, headX, headY, intact:true, sheet:'live/redrawn-' + file, source:[0, 0]});
    }
    // Some PV covers also use the cutout directly. Preserve all unrelated artwork.
    source = source.split('\n').map(line => {
      if (!line.includes('assets/ref/cast/' + file) || !line.includes('crop')) return line;
      return line.replace(/("?crop"?)\s*:\s*\[[\d, ]+\]/, '$1:[0,0,' + w + ',' + h + ']')
        .replace(/("?faces"?)\s*:\s*\[\[[\d, ]+\]\]/, '$1:[[' + headX + ',' + headY + ']]');
    }).join('\n');
  }
  assert(images.size, 'Empty batch');
  const backups = path.join(project, '.zwork', 'cast-originals');
  fs.mkdirSync(backups, {recursive:true});
  const stage = fs.mkdtempSync(path.join(project, '.zwork', 'redraw-'));
  try {
    for (const [file, data] of images) fs.writeFileSync(path.join(stage, file), data);
    const index = path.join(stage, 'cast.json');
    fs.writeFileSync(index, JSON.stringify(cast, null, 1) + '\n');
    if (source !== originalPV) fs.writeFileSync(path.join(stage, 'pv.js'), source);
    execFileSync(process.execPath, [path.join(__dirname, 'recut-cast.cjs'), '--portraits-only', stage], {stdio:'inherit'});
    assert(fs.readFileSync(manifest, 'utf8') === original && fs.readFileSync(pv, 'utf8') === originalPV,
      'Another edit changed the cast or PV. Recheck the queue before importing.');
    for (const file of images.keys()) {
      const backup = path.join(backups, file);
      if (!fs.existsSync(backup)) fs.copyFileSync(path.join(root, file), backup, fs.constants.COPYFILE_EXCL);
    }
    // Mark a batch complete only after every replacement is ready.
    for (const file of [...images.keys(), 'portraits.webp']) fs.renameSync(path.join(stage, file), path.join(root, file));
    if (source !== originalPV) fs.renameSync(path.join(stage, 'pv.js'), pv);
    fs.renameSync(index, manifest);
  } finally {
    fs.rmSync(stage, {recursive:true, force:true});
  }
  pending();
}
// Measure from completion, including failed requests, across batches and retries.
const stamp = path.join(project, '.zwork', 'cast-redraw', 'last-finished');
function waitForCooldown() {
  const left = fs.existsSync(stamp) ? fs.statSync(stamp).mtimeMs + 65000 - Date.now() : 0;
  if (left > 0) setTimeout(waitForCooldown, Math.min(65000, Math.ceil(left)));
  else console.log('Ready for one image');
}
if (process.argv[2] === '--finish') {
  fs.mkdirSync(path.dirname(stamp), {recursive: true});
  fs.writeFileSync(stamp, new Date().toISOString() + '\n');
} else if (process.argv[2] === '--wait') waitForCooldown();
else if (process.argv[2]) update(process.argv[2]).catch(e => { console.error(e); process.exitCode = 1; });
else pending();
