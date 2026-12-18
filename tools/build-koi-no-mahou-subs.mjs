#!/usr/bin/env node
// 「恋の魔法」的中日對照字幕：時間直接沿用逐字填色時間軸（assets/ref/koegoto/koi-no-mahou.json），
// 畫面上的那一句就是正在唱的那一句。
//
// 用法：node tools/build-koi-no-mahou-subs.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FILL = path.join(root, 'assets/ref/koegoto/koi-no-mahou.json');
const OUT = path.join(root, 'subtitles/koi-no-mahou.srt');

// 每句的中文翻譯（與日文一行一句，中文那行不能有假名）
const ZH = [
  '好燙好燙快要融化了　胸口胸口好難受',
  '甜中帶苦的這種心情　還是第一次呢',
  '上課時也好　做夢時也好　腦子裡都只有你　會不會?!',
  '就算泡在浴缸裡　不管做著什麼　不行...都在想著你',
  '好害羞　心好跳　你開心的時候我也好舒服',
  '還想再多看一點　那樣的笑容　這就是☆戀愛的魔法?',
  '轉呀轉呀　地球之上',
  '從遇見你的那一天起',
  '戀愛的存在　一天天變大',
  '已經不能再多了　已經真的不行了',
  '要是再更喜歡你　我會變成什麼樣子?',
  '我的聲音　拜託回答我',
  '你的聲音　拜託告訴我',
  '把手交給你　☆拜託了　你的願望是　什麼呢?',
  '我的是「秘密喔」　等哪天我成了你的女主角',
  '就算快哭出來　就算覺得難受　只要你在身邊就會變得溫暖',
  '想要有一樣的心動　來吧☆戀愛的魔法!',
  '在同一個次元裡　能和你待在這裡',
  '如果可以　我想一直一直　像這樣待著',
  '好燙好燙快要融化了　胸口這裡變得好奇怪',
  '變得這麼溫柔的心情　還是第一次呢',
  '喜歡!　就用這個聲音對你',
  '喜歡!　如果能傳到你那裡',
  '轉呀轉呀　季節之中',
  '從遇見你的那一天起',
  '戀愛的存在　一天天變大',
  '再深一點再深一點　兩個人緊緊相連的話',
  '心與心能一直說話　到這種程度',
  '我的聲音　拜託傳達給你',
  '你的聲音　拜託教我',
  '好燙好燙快要融化了　胸口胸口好難受',
  '甜中帶苦的這種心情　還是第一次呢',
];

const stamp = s => {
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, sec = Math.floor(s % 60);
  const ms = Math.round((s - Math.floor(s)) * 1000);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
};

const fill = JSON.parse(fs.readFileSync(FILL, 'utf8'));
if (fill.lines.length !== ZH.length) throw Error(`歌詞 ${fill.lines.length} 行，中文 ${ZH.length} 行，對不起來`);
if (ZH.some(z => /[ぁ-ゖゝ-ゟァ-ヺヽ-ヿ]/.test(z))) throw Error('中文那行不能有假名');

const blocks = fill.lines.map((line, i) => [
  String(i + 1),
  `${stamp(line.start)} --> ${stamp(line.end)}`,
  line.jp,
  ZH[i],
].join('\n'));

fs.writeFileSync(OUT, blocks.join('\n\n') + '\n');
console.log(`→ ${path.relative(root, OUT)}（${blocks.length} 條）`);
