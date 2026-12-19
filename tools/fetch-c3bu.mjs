#!/usr/bin/env node
// TVアニメ『ステラ女学院高等科C3部』官方角色立繪與主視覺下載。
//
// 角色總覽 https://www.tbs.co.jp/anime/stella/chara/
// 每張角色卡（chara_img01.jpg ～ chara_img07.jpg，800×600）裡面有：
//   ・左下的大頭半身像
//   ・右側的全身立繪（格線紙背景，白底，約 100×510）
//   ・左上的武器插畫（與立繪不相連，切圖時會被丢掉）
// 卡上還印著官方姓名與聲優。
//
// 主視覺用官方 ED 動畫（ポニーキャニオン）YouTube 頻道的縮圖：那是 ED 的
// 主視覺原畫（六人站在草地上揮旗），縮圖左右有黑邊，要裁掉。
//
// 輸出： assets/ref/c3bu/chara_img01..07.jpg   官方角色卡
//        assets/ref/c3bu/keyvisual.jpg          官方 ED 主視覺
//
// 用法：node tools/fetch-c3bu.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(root, 'assets/ref/c3bu');
const CARDS = 'https://www.tbs.co.jp/anime/stella/chara/images';
const KEYVISUAL = 'https://img.youtube.com/vi/zf6uvngHrQg/maxresdefault.jpg';

fs.mkdirSync(OUT, {recursive: true});

async function grab(url) {
  const res = await fetch(url, {headers: {'user-agent': 'Mozilla/5.0'}});
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

for (let i = 1; i <= 7; i++) {
  const no = String(i).padStart(2, '0');
  const buf = await grab(`${CARDS}/chara_img${no}.jpg`);
  fs.writeFileSync(path.join(OUT, `chara_img${no}.jpg`), buf);
  console.log(`→ assets/ref/c3bu/chara_img${no}.jpg（${buf.length} bytes）`);
}

const key = await grab(KEYVISUAL);
fs.writeFileSync(path.join(OUT, 'keyvisual.jpg'), key);
console.log(`→ assets/ref/c3bu/keyvisual.jpg（${key.length} bytes）`);
