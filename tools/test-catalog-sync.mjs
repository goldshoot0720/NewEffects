// Exercise both players' subtitle readers and the PV shot list for every playable recording.
// Pass --audio to derive section levels from local music instead of stressing each song at two tempos.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = name => fs.readFileSync(root + name, 'utf8');
const pv = read('pv.js'), v2 = read('v2.html');
function between(source, start, end){
  const a = source.indexOf(start), b = source.indexOf(end, a);
  assert.ok(a >= 0 && b > a, start);
  return source.slice(a, b);
}
const context = {window:{}};
for(const file of ['lyric-text.js','playlist-order.js','track-durations.js']) vm.runInNewContext(read(file), context);
const {LyricText,SongOrder} = context.window;
const registry = (source, key) => vm.runInNewContext(between(source, 'const '+key+' = [', '\n];')+'\n];'+key);
const tracks = SongOrder.categories(registry(pv,'SONGS')).flatMap(group => group.items);
const alt = new Map(registry(v2,'DEFAULT_SONGS').map(s => [s.subs, s]));
const unitTimes = vm.runInNewContext(between(v2,'function tokenize(text)','const plainText')+';(text,t)=>unitTimes(tokenize(text),t)');
const play = vm.runInNewContext(`(song,srt,fillData,A)=>{
  const FPS=30, CHARACTER_PV=false, TJ=[], TZ=[], pad=String;
  const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
  let cues,sections,shots,songScript;
  ${between(pv,'const MEMBERS = song.cast','const BASE_CHARACTER_GROUPS')}
  ${between(pv,'const sample = (arr, t)','/* ---------------- 預先繪製的素材')}
  ${between(pv,'cues = parseSrt(srt);','prepare(cover);')}
  return {cues,sections,shots,activeCue,shotAt,prog};
}`, {LyricText});
const real = process.argv.includes('--audio');
function levels(song,duration){
  if(!real) return Float32Array.from({length:Math.ceil(duration*30)},(_,i)=>Math.sin(i/97)+1);
  const bytes=execFileSync('ffmpeg',['-v','error','-i',root+'audio/'+(song.audio||song.file+'.mp3'),
    '-ac','1','-ar','12000','-f','f32le','-'],{maxBuffer:64*1024*1024});
  const x=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4);
  return Float32Array.from({length:Math.ceil(x.length/400)},(_,i)=>{
    let sum=0;
    for(let j=i*400;j<Math.min(x.length,(i+1)*400);j++) sum+=x[j]*x[j];
    return Math.sqrt(sum/400);
  });
}
const failures=new Map();
let lines=0, cuts=0;
for(const song of tracks){
  const check=(ok,problem,i)=>{
    if(ok) return;
    if(!failures.has(problem)) failures.set(problem,new Set());
    failures.get(problem).add(song.file+' #'+(i+1));
  };
  const dur=SongOrder.durationOf(song), srt=read('subtitles/'+song.subs);
  const data=song.fill && JSON.parse(read(song.fill));
  check(song.fill && alt.get(song.subs)?.fill===song.fill,'missing or different timing files',0);
  const rms=levels(song,dur);
  for(const spb of (real?[.5]:[.31,.79])){
    const {cues,shots,activeCue,shotAt,prog}=play(song,srt,data,{dur,rms,spb,beat0:.17});
    if(spb!==.79){lines+=cues.length;cuts+=shots.length;}
    check(data?.lines.length===cues.length,'incomplete cue list',0);
    for(const [i,sh] of shots.entries()){
      check(Math.abs(sh.start-(shots[i-1]?.end??0))<1e-6 && sh.end>sh.start,'gap or overlap in scenes',i);
      check(sh.type!=='typo'||song.cast[sh.member],'missing featured member',i);
      check(sh.type!=='windows'||song.cast.length>=3,'too few performers',i);
      check(!song.noBike||sh.type!=='bike','unexpected bicycle',i);
    }
    check(Math.abs(shots.at(-1).end-dur)<1e-6,'uncovered ending',shots.length-1);
    for(const [i,c] of cues.entries()){
      const line=data?.lines[i];
      const next=cues[i+1]?.start??dur;
      check(c.start>=0 && c.end<=next+.001,'overlapping captions',i);
      for(const t of [c.start, Math.min(c.end,next)-.001]){
        const sh=shotAt(t);
        check(activeCue(t)===c && sh.cue===c && sh.start<=t && t<sh.end,'wrong scene during vocals',i);
      }
      if(c.start-(cues[i-1]?.end??0)>=.25)
        check(activeCue(c.start-.2)===c && shotAt(c.start-.2).cue===c,'missed lyric pre-roll',i);
      if(!line || line.i!==i || !c.fill){check(false,'missing character timings',i);continue;}
      check(c.jp===LyricText.clean(line.jp) && unitTimes(c.jp,line.t),'unusable lyric mapping',i);
      check([...line.t,...(line.z||[])].every(([a,b])=>a>=line.start-.0001 && b<=line.end+.0001),'character outside fill interval',i);
      check(line.t.every(([a,b],j)=>a>=Math.max(c.start,line.t[j-1]?.[1]??0)-.0001 && a<b && b<=c.end+.0001),'invalid character time',i);
      check(prog(c,c.start)===0 && prog(c,c.end)>.9999,'incorrect fill at boundary',i);
    }
  }
}
for(const [issue,rows] of failures) console.error(issue,rows.size,Array.from(rows).slice(0,3).join(', '));
console.log(tracks.length,'recordings,',lines,'captions,',cuts,'scenes');
if(failures.size)process.exitCode=1;
