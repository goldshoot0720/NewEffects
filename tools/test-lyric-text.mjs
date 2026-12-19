#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const box={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(root,'lyric-text.js'),'utf8'),box);
const LyricText=box.window.LyricText;
assert.equal(LyricText.clean('「你好，世界！」🔥♪'),'你好世界');
assert.equal(LyricText.clean("Don't—stop! Thirty-seven"),'Dont stop Thirty seven');
assert.equal(LyricText.clean('祝(いわ)う！ [hey]'),'祝(いわ)う hey');
assert.equal(LyricText.clean('全部(しゅきっ）肯定!(しゅきっ）'),'全部 しゅきっ肯定しゅきっ');
assert.equal(LyricText.plain('祝(いわ)う！ [hey]'),'祝う hey');
assert.equal(LyricText.clean('20,250,000'),'20250000');
assert.equal(LyricText.clean('1/2の確率 8:07 50/50'),'1/2の確率 8:07 50/50');
assert.equal(LyricText.clean('世界-ここ-には輝石-キセキ-を'),'世界(ここ)には輝石(キセキ)を');
assert.equal(LyricText.clean('700,000,000,000,000,000,000,000(セブンハンドレッドセクスティリオン)の空で'),'セブンハンドレッドセクスティリオンの空で');
assert.equal(LyricText.clean('0.7%　祈って'),'0.7%　祈って');
assert.equal(LyricText.clean('LIKE YOU o(＞＜ = ＞＜)o LOVE YOU？'),'LIKE YOU o(＞＜ = ＞＜)o LOVE YOU');
assert.equal(LyricText.clean('DRe:am START⇒'),'DRe:am START⇒');
assert.equal(LyricText.clean('「…！？—」🔥♪'),'');
assert.equal(LyricText.clean('Forever＆ever'),'Forever ever');
assert.equal(LyricText.clean('Story－旅路－は続く'),'Story 旅路 は続く');
assert.equal(LyricText.clean('Storyー旅路ーは続く'),'Storyー旅路ーは続く');
assert.equal(LyricText.mainIsEnOrJa('Keep your eyes on me'), true);
assert.equal(LyricText.mainIsEnOrJa('雨(あめ)が降る'), true);
assert.equal(LyricText.mainIsEnOrJa('招財喵布布送嚟祝福'), false);
assert.equal(LyricText.translationSize('Keep your eyes on me right now', 32, 36), 28.8);
assert.equal(LyricText.translationSize('Keep your eyes on me', 66, 36), 36);
assert.equal(LyricText.translationSize('雨(あめ)', 40, 46), 36);
assert.equal(LyricText.translationSize('招財喵布布', 30, 36), 36);
const parser=(file,end)=>{
  const code=fs.readFileSync(path.join(root,file),'utf8'),start=code.indexOf('function parseSrt(text)');
  return vm.runInNewContext(code.slice(start,code.indexOf(end,start))+';parseSrt',{LyricText});
};
const pv=parser('pv.js','const PUNCT'),v2=parser('v2.html','function parse(text)');
const sample='1\n00:00:01,000 --> 00:00:02,500\nHello, world!\n你好，世界！\n\n2\n00:00:03,000 --> 00:00:04,000\n雨(あめ)！\n下雨！\n';
const a=pv(sample),b=v2(sample).filter(c=>c.text);
assert.equal(a[0].jp,'Hello world');
assert.equal(a[0].zh,'你好世界');
assert.equal(a[0].start,1);assert.equal(a[0].end,2.5);assert.equal(b[0].end,2.5);
assert.equal(a[1].jp,'雨(あめ)');
const call='1\n00:00:01,000 --> 00:00:01,360\nHey!\n\n2\n00:00:01,380 --> 00:00:02,000\nGo!\n';
assert.equal(Math.round(pv(call)[0].end*1000),1360);
assert.equal(JSON.stringify(a.map(c=>[c.jp,c.zh])),JSON.stringify(b.map(c=>[c.text,c.zh])));
const subtitleDir=path.join(root,'subtitles');
let count=0;
for(const name of fs.readdirSync(subtitleDir).filter(f=>f.endsWith('.srt'))){
  const text=fs.readFileSync(path.join(subtitleDir,name),'utf8');
  const p=pv(text),q=v2(text).filter(c=>c.text);
  assert.equal(p.length,q.length,name);
  for(let i=0;i<p.length;i++){
    assert.equal(p[i].jp,q[i].text,name);
    assert.equal(p[i].zh,q[i].zh||'',name);
    assert.equal(p[i].end,q[i].end,name);
    const visible=(LyricText.plain(p[i].jp)+p[i].zh).replace(/\d+(?:\.\d+)?[%％]|\d+[\/:]\d+|o\(＞＜ = ＞＜\)o|DRe:am START⇒/gu,'');
    assert.ok(!/[\p{P}\p{S}]/u.test(visible),name);
    count++;
  }
}
// 同一句重唱時各自使用原定收尾。打點或改詞後，不能沿用舊的逐字時間。
{
  const code=fs.readFileSync(path.join(root,'v2.html'),'utf8');
  const first={t:1,text:'あー',end:8,fill:[[1,2],[2,8]]};
  const repeat={t:10,text:'あー',end:14,fill:[[10,11],[11,14]]};
  const player={
    mediaKey:'yt:demo', timed:[first,repeat],
    fileLrc:{demo:{byStart:new Map([[100,first],[1000,repeat]])}},
    tokenize:text=>[...text],clamp:(v,min,max)=>Math.max(min,Math.min(v,max))
  };
  vm.runInNewContext(code.slice(code.indexOf('function sourceCue('),code.indexOf('// 把一句拆成')),player);
  assert.equal(player.lineSpan(first),7);
  assert.equal(player.lineSpan(repeat),4);
  assert.equal(player.sourceCue({...repeat}).fill,repeat.fill);
  player.timed=[first,{t:5,text:'下一句'}];
  assert.equal(player.lineSpan(first),4);
  assert.equal(player.sourceCue({...first,t:2}),null);
  assert.equal(player.sourceCue({...first,text:'新詞'}),null);
  player.mediaKey='local:custom';
  assert.equal(player.sourceCue(first),null);
  assert.equal(player.lineSpan(first),1.44);
}
// v2 把含假名的複合詞畫在同一個元素內，整詞和逐字兩種時間軸都要保留。
{
  const code=fs.readFileSync(path.join(root,'v2.html'),'utf8');
  const player={};
  const start=code.indexOf('function tokenize(text)');
  vm.runInNewContext(code.slice(start,code.indexOf('const plainText',start)),player);
  const units=player.tokenize('頭領(かしら)　に');
  const expected=[[1,3],null,[3,4]];
  for(const times of [[[1,2],[2,3],[3,4]],[[1,3],[3,4]]]){
    assert.deepEqual(JSON.parse(JSON.stringify(player.unitTimes(units,times))),expected);
  }
  assert.equal(player.unitTimes(units,[[1,2]]),null);
  for(const file of ['katsushika','ohayo']){
    const data=JSON.parse(fs.readFileSync(path.join(root,'assets/ref/gnosina',file+'.json'),'utf8'));
    const cues=v2(fs.readFileSync(path.join(subtitleDir,data.song+'.srt'),'utf8')).filter(c=>c.text);
    assert.equal(data.lines.length,cues.length);
    for(const line of data.lines){
      const cue=cues[line.i];
      assert.equal(cue.text,LyricText.clean(line.jp));
      assert.equal(cue.t,line.start);
      assert.equal(cue.end,line.end);
      assert.ok(player.unitTimes(player.tokenize(cue.text),line.t),cue.text);
    }
  }
}
// Forever＆ever 的逐字填色時間：每個字要對得上 tokenize() 切出來的字母數，時間也不能倒退。
{
  const code=fs.readFileSync(path.join(root,'pv.js'),'utf8');
  const tokStart=code.indexOf('function tokenize(text)'),tokEnd=code.indexOf('// 片頭膠卷用',tokStart);
  const box={};
  vm.runInNewContext(`const PUNCT='、。・「」『』…,.';\n${code.slice(tokStart,tokEnd)}\n__out={tokenize}`,box);
  const {tokenize}=box.__out;
  const fill=JSON.parse(fs.readFileSync(path.join(root,'assets/ref/forever/fill-ja.json'),'utf8'));
  const srtText=fs.readFileSync(path.join(subtitleDir,'Forever＆ever.srt'),'utf8');
  const cues=pv(srtText);
  assert.equal(fill.lines.length,cues.length,'逐字填色的句數');
  cues.forEach((c,i)=>{
    const line=fill.lines[i];
    assert.equal(line.jp,fill.lines[i].jp,`第 ${i+1} 句歌詞`);
    let k=0,prev=-1;
    for(const u of tokenize(c.jp)){
      if(u.sp) continue;
      const n=[...u.t].length;
      assert.ok(k+n<=line.t.length,`第 ${i+1} 句字數`);
      for(let j=0;j<n;j++){
        const [s,e]=line.t[k++];
        assert.ok(s<=e,`第 ${i+1} 句每個字要有起訖時間`);
        assert.ok(e>=prev,`第 ${i+1} 句時間要往前走`);
        prev=e;
      }
    }
    assert.equal(k,line.t.length,`第 ${i+1} 句每個字都有時間`);
    assert.ok(prev<=c.end+0.2,`第 ${i+1} 句填色要在字幕結束前收完`);
  });
}
console.log(`PASS: punctuation, ruby, numbers, bilingual parsing and ${count} local subtitle cues`);
