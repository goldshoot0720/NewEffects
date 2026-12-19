#!/usr/bin/env node
// 依 pv.js 的 SONGS 與 playlist-order.js 算出播放器真正的曲號，
// 用來核對 README／SONGS.md 的編號有沒有跟畫面一致。
// 用法：node tools/track-order.mjs [--list]
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = fs.readFileSync(path.join(ROOT, 'pv.js'), 'utf8');
const start = src.indexOf('const SONGS = [');
const end = src.indexOf('\n];', start);
const songs = vm.runInNewContext(`(${src.slice(start + 'const SONGS = '.length, end + 2)})`, {window: {}});

const box = {window: {}};
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'playlist-order.js'), 'utf8'), box);
const SongOrder = box.window.SongOrder;

const groups = SongOrder.categories(songs.map((s, index) => ({...s, index})));
const playback = groups.flatMap(group => group.items);
let n = 0;
for(const group of groups){
  for(const item of group.items){
    n += 1;
    const song = songs[item.index];
    console.log(`${String(n).padStart(3, ' ')}\t${group.kind}:${group.label}\t${song.title}\t${song.ver ?? ''}`);
  }
}
console.log(`total ${playback.length} / categories ${groups.length}`);
