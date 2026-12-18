#!/usr/bin/env node
// 依 pv.js 的 SONGS 與 playlist-order.js 重新產生 README.md／SONGS.md 的曲目表與統計。
//
// 用法：node tools/build-song-tables.mjs [--check]
//   --check 只比對，不寫檔（差異印在畫面上）
//
// 曲號＝播放器播放清單的順序（分類依照先後出現，分类内依 playlist-order 的排序），
// 所以新增歌曲時表格要重跑一次，避免文件與畫面不一致。
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');

const src = fs.readFileSync(path.join(ROOT, 'pv.js'), 'utf8');
const start = src.indexOf('const SONGS = [');
const end = src.indexOf('\n];', start);
const songs = vm.runInNewContext(`(${src.slice(start + 'const SONGS = '.length, end + 2)})`, {window: {}});

const box = {window: {}};
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'playlist-order.js'), 'utf8'), box);
// durationOf() 讀 window.TrackSeconds，時長表要放進同一個 window 才算得到。
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'track-durations.js'), 'utf8'), box);
const SongOrder = box.window.SongOrder;

const groups = SongOrder.categories(songs.map((s, index) => ({...s, index})));
const playback = groups.flatMap(group => group.items);

const tableRegex = /\| 曲號 \| 歌曲 \| 演唱或版本 \|\n\| ---: \| --- \| --- \|\n([\s\S]*?)(?:\n\n|$)/;
const existing = [];
for(const file of ['README.md', 'SONGS.md']){
  const text = fs.readFileSync(path.join(ROOT, file), 'utf8');
  const m = text.match(tableRegex);
  if(!m) throw new Error(`${file} 找不到曲目表`);
  for(const line of m[1].split('\n')){
    const hit = line.match(/^\| \d+ \| \[([^\]]*)\]\([^)]*\) \| (.*) \|$/);
    if(hit) existing.push({title: hit[1], ver: hit[2]});
  }
}
// 沿用既有表格的版本寫法（例如「（原唱：…）」），新歌才用 pv.js 的 ver
const verPool = new Map();
for(const row of existing){
  if(!verPool.has(row.title)) verPool.set(row.title, []);
  verPool.get(row.title).push(row.ver);
}
const used = new Map();
function verFor(song){
  const pool = verPool.get(song.title);
  if(!pool || !pool.length) return `${song.ver ?? ''}`;
  const take = used.get(song.title) ?? 0;
  used.set(song.title, take + 1);
  const candidate = pool[take] ?? pool[pool.length - 1];
  return candidate.startsWith(song.ver ?? '') ? candidate : `${song.ver ?? ''}`;
}

const rows = [];
let n = 0;
for(const group of groups){
  for(const item of group.items){
    const song = songs[item.index];
    n += 1;
    rows.push(`| ${String(n).padStart(2, '0')} | [${song.title}](https://neweffects.vercel.app/pv.html?track=${n}) | ${verFor(song)} |`);
  }
}

const bases = new Set(playback.map(item => songs[item.index].title));

const durations = {window: {}};
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'track-durations.js'), 'utf8'), durations);
// 總時長要和播放器一致：pv-ui.js 是把「播放清單上顯示出來的每一首」的時長加總，
// 不是把 audio/ 裡所有檔案加總（有些素材檔不在清單裡）。
const seconds = playback.reduce((sum, item) => sum + (SongOrder.durationOf(songs[item.index]) || 0), 0);
const hh = String(Math.floor(seconds / 3600)).padStart(2, '0');
const mm = String(Math.floor(seconds / 60) % 60).padStart(2, '0');
const ss = String(Math.round(seconds) % 60).padStart(2, '0');
const total = `${hh}:${mm}:${ss}`;

const table = rows.join('\n');
const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
const songsDoc = fs.readFileSync(path.join(ROOT, 'SONGS.md'), 'utf8');

const readmeCount = `**共 ${playback.length} 個可播放版本，涵蓋 ${bases.size} 個不同曲名，總時長 ${total}。** 各版本按播放器的分類與曲目順序編為 01–${playback.length}，點選歌名即可播放。`;
const songsCount = `歌詞 PV 共收錄 ${bases.size} 個不同曲名、${playback.length} 個可播放版本，總時長 ${total}。曲號依播放器的分類與曲目順序連續排列。點選歌名即可播放該版本。`;

function replaceTable(text, startMarker, endMarker){
  const i = text.indexOf(startMarker);
  if(i < 0) throw new Error(`找不到表格起點：${startMarker}`);
  const j = text.indexOf(endMarker, i);
  if(j < 0) throw new Error(`找不到表格終點：${endMarker}`);
  return text.slice(0, i + startMarker.length) + '\n' + table + '\n' + text.slice(j);
}

let nextReadme = readme
  .replace(/^\*\*共 \d+ 個可播放版本.*$/m, readmeCount)
  .replace(/\| 曲號 \| 歌曲 \| 演唱或版本 \|\n\| ---: \| --- \| --- \|\n[\s\S]*?\n\n/, `| 曲號 | 歌曲 | 演唱或版本 |\n| ---: | --- | --- |\n${table}\n\n`);
let nextSongs = songsDoc
  .replace(/^歌詞 PV 共收錄.*$/m, songsCount)
  .replace(/\| 曲號 \| 歌曲 \| 演唱或版本 \|\n\| ---: \| --- \| --- \|\n[\s\S]*$/, `| 曲號 | 歌曲 | 演唱或版本 |\n| ---: | --- | --- |\n${table}\n`);

if(check){
  const diff = [];
  if(nextReadme !== readme) diff.push('README.md');
  if(nextSongs !== songsDoc) diff.push('SONGS.md');
  console.log(diff.length ? `有差異：${diff.join(', ')}` : '表格與播放器一致');
  process.exit(diff.length ? 1 : 0);
}

fs.writeFileSync(path.join(ROOT, 'README.md'), nextReadme);
fs.writeFileSync(path.join(ROOT, 'SONGS.md'), nextSongs);
console.log(`已更新表格：${playback.length} 個版本 / ${bases.size} 個曲名 / 總時長 ${total}`);
