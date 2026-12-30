#!/usr/bin/env node
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const pv=fs.readFileSync(path.join(root,'pv.js'),'utf8'),v2=fs.readFileSync(path.join(root,'v2.html'),'utf8');
const registry=(s,key)=>{const a=s.indexOf(`const ${key} = [`),b=s.indexOf('\n];',a);return vm.runInNewContext(s.slice(a,b+3)+`;${key}`);};
const SONGS=registry(pv,'SONGS'),DEFAULT_SONGS=registry(v2,'DEFAULT_SONGS');
// 舊的 v2 瀏覽器只需清理一次。已刪除、自建及同 ID 的 YouTube 項目不受影響。
{
  const merge=v2.slice(v2.indexOf("let songs = store.get('lyricfx:songs')"),v2.indexOf('const orderedSongs='));
  const defaults=[{id:'keep',audio:'keep.mp3'},{id:'removed',audio:'removed.mp3'}];
  const retired=['DriveInToriFranchouchou','h6RL0kYScRg','DeadOrRapFranchouchou','SagaArcadeRappers'];
  const keep=[defaults[0],{id:'custom'}];
  const store=new Map([['lyricfx:songs',[...keep,...retired.map(id=>({id,audio:id+'.mp3'}))]],['lyricfx:removed',['removed']]]);
  const load=()=>vm.runInNewContext(merge+';songs',{store,DEFAULT_SONGS:defaults,cfgOf:id=>defaults.find(d=>d.id===id)||{}});
  assert.deepEqual(Array.from(load()),keep);
  assert.deepEqual(Array.from(store.get('lyricfx:songs')),keep);
  assert.deepEqual(store.get('lyricfx:removed'),['removed']);
  const custom=[...keep,{id:'h6RL0kYScRg',title:'YouTube h6RL0kYScRg'}];
  store.set('lyricfx:songs',custom);
  assert.deepEqual(Array.from(load()),custom);
  assert.equal(store.get('lyricfx:songs'),custom);
}
const box={window:{}};
for(const script of ['track-durations.js','playlist-order.js'])vm.runInNewContext(fs.readFileSync(path.join(root,script),'utf8'),box);
const {SongOrder}=box.window;
const entries=SONGS.map((s,index)=>({...s,index})),groups=SongOrder.categories(entries);
const playback=groups.flatMap(g=>g.items);
assert.deepEqual(Array.from(playback.slice(0,5),s=>s.title),['SUNRISE','HELLO HERO','大好きだよって叫ぶんだ','明日へのBreakShoot','Forever＆ever']);
assert.equal(SongOrder.categoryLabel(groups[0]),'01–04　Extreme Hearts');
const v2Playback=SongOrder.categories(DEFAULT_SONGS).flatMap(g=>g.items);
assert.equal(playback[0].title,'SUNRISE');
assert.deepEqual(Array.from(v2Playback,s=>s.audio),Array.from(playback,s=>s.audio||s.file+'.mp3'));
assert.deepEqual(Array.from(v2Playback,s=>s.subs),Array.from(playback,s=>s.subs));
const durations=Array.from(playback,SongOrder.durationOf);
// 曲號會隨新增曲目移動，累加時間改用歌名當錨點，避免每加一首歌就要重算索引。
const at=title=>playback.findIndex(s=>s.title===title);
assert.equal(SongOrder.formatDuration(durations[at('純情エモーショナル')]),'4:05');
assert.equal(SongOrder.formatDuration(durations.slice(0,at('ふしぎなきみ')).reduce((a,b)=>a+b,0)),'8:30:31');
assert.equal(SongOrder.formatDuration(durations.slice(0,at('黄昏ラビリンス')).reduce((a,b)=>a+b,0)),'10:38:58');
const konin=at('未完成婚姻論');
assert.ok(konin>0);
assert.equal(playback[konin].ver,'Dannie May');
assert.equal(groups.find(g=>g.items.includes(playback[konin])).label,'Dannie May');
assert.equal(playback[konin].cast.length,7);
assert.equal(playback[konin].tv,undefined);
assert.equal(SongOrder.formatDuration(durations[konin]),'3:10');
assert.equal(SongOrder.formatDuration(durations.slice(0,konin).reduce((a,b)=>a+b,0)),'10:53:13');
assert.deepEqual(Array.from(v2Playback,SongOrder.durationOf),durations);
assert.equal(SongOrder.durationOf({id:'custom'}),undefined);
assert.equal(SongOrder.formatDuration(undefined),'—');
assert.equal(SongOrder.formatDuration(59.9),'1:00');
assert.equal(SongOrder.formatDuration(3599.9),'1:00:00');
for(const song of DEFAULT_SONGS){
  assert.ok(SongOrder.durationOf(song)>0,`Missing duration for ${song.audio}. Run node tools/build-track-durations.mjs`);
  assert.equal(SongOrder.durationOf({audio:song.audio.normalize('NFD')}),SongOrder.durationOf(song));
  assert.ok(fs.statSync(path.join(root,'audio',song.audio)).isFile(),song.audio);
  assert.ok(fs.statSync(path.join(root,'subtitles',song.subs)).isFile(),song.subs);
}
for (const filename of ['README.md','SONGS.md']){
  const catalog=fs.readFileSync(path.join(root,filename),'utf8');
  const rows=Array.from(catalog.matchAll(/^\| (\d+) \| \[(.*?)\]\(https:\/\/neweffects\.vercel\.app\/pv\.html\?track=(\d+)\)/gm),m=>[m[1],m[2],Number(m[3])]);
  assert.deepEqual(rows,Array.from(playback,(song,i)=>[String(i+1).padStart(2,'0'),song.title,i+1]),filename);
}
const startup=pv.slice(pv.indexOf('const LAST_SONG_KEY'),pv.indexOf('const msg = s =>'));
function openSong(query='',stored=null){
  const location={pathname:'/pv.html',search:query,hash:'#here'};
  let url,remembered;
  const context={SONGS,SongOrder,params:new URLSearchParams(query),URLSearchParams,location,RENDER:false,
    clamp:(v,a,b)=>Math.min(b,Math.max(v,a)),localStorage:{getItem:()=>stored,setItem:(_,v)=>remembered=v},
    history:{replaceState:(_,__,v)=>url=v}};
  const songIndex=vm.runInNewContext(startup+';songIndex',context);
  return {songIndex,remembered,url:url||location.pathname+location.search+location.hash};
}
// Verify every gallery deep link against the same cast and song order as the player.
const gallery=JSON.parse(fs.readFileSync(path.join(root,'assets/ref/cast/cast.json'),'utf8'));
const galleryPage=fs.readFileSync(path.join(root,'cast.html'),'utf8');
const galleryOnly=JSON.parse(galleryPage.match(/const galleryOnly = new Set\((\[.*?\])\)/)[1].replaceAll("'",'"'));
const unused=Object.keys(gallery).filter(key=>!['rooftop','stage','mirai'].includes(key) &&
  !SONGS.some(s=>s.cast.some(([sheet])=>sheet===key)));
assert.deepEqual(galleryOnly.sort(),unused.sort(),'only unassigned gallery groups may lack PV links');
assert.match(galleryPage,/if \(galleryOnly.has\(key\)\) pv.remove\(\)/);
const sprites=fs.readFileSync(path.join(root,'dance-sprites.js'),'utf8');
const sets=vm.runInNewContext(sprites.slice(sprites.indexOf('const SETS = '),sprites.indexOf('\n  };',sprites.indexOf('const SETS = '))+5)+';SETS');
const dancers=key=>Array.from(sets[key].idx,i=>gallery[sets[key].sheet][i]);
const seikaRoster=child=>gallery.seika.filter((_,i)=>i===(child?1:0)||(i>=2 && i<=8));
const portraits=new Set();
for(const [key,members] of Object.entries(gallery)){
  if(key==='mirai') continue;
  const entry=SONGS[openSong('?mode=characters&cast='+key).songIndex];
  if(key==='stage'||key==='rooftop')assert.equal(entry.art,'rooftop');
  else assert.equal(entry.cast.some(([sheet])=>sheet===key),!galleryOnly.includes(key),key);
  for(const member of members){
    assert.ok(Number.isInteger(member.portrait),member.file);
    assert.ok(!portraits.has(member.portrait),member.file);
    portraits.add(member.portrait);
  }
}
assert.equal(new Set(portraits).size,portraits.size);
for(const song of SONGS)for(const [key,i] of song.cast)assert.ok(gallery[key]?.[i]?.file,song.title);
for(const [stored,expected] of [[null,1],['',1],['bad',1],['999',1],['0',0],['76',76]]){
  assert.equal(openSong('',stored).songIndex,expected);
}
for(const [i,s] of playback.entries()){
  const track=i+1;
  for(const query of ['?track='+track,'?song='+s.index]){
    const visit=openSong(query+'&speed=1.5','0');
    assert.equal(visit.songIndex,s.index);assert.equal(visit.remembered,String(s.index));
    const url=new URL(visit.url,'http://localhost');
    assert.equal(url.searchParams.get('track'),String(track));assert.ok(!url.searchParams.has('song'));
    assert.equal(url.searchParams.get('speed'),'1.5');assert.equal(url.hash,'#here');
  }
}
assert.equal(openSong('?track=999','0').songIndex,0);
assert.equal(openSong('?track=0&song=2').songIndex,2);
assert.equal(openSong('?track=1&song=0').songIndex,playback[0].index);
assert.equal(vm.runInNewContext(startup+';songIndex',{SONGS,SongOrder,params:new URLSearchParams(),RENDER:true}),playback[0].index);
const flat=groups.flatMap(g=>g.items.map(s=>s.index));
assert.equal(flat.length,SONGS.length);assert.equal(new Set(flat).size,SONGS.length);
for(const [label,count] of [['ローリング☆ガールズ',10],['逆境無頼カイジ',4],['Extreme Hearts',4],['グロウアップショウ ～ひまわりのサーカス団～',2]])assert.equal(groups.find(g=>g.label===label).items.length,count,label);
assert.ok(!groups.some(g=>g.label==='[C] THE MONEY OF SOUL AND POSSIBILITY CONTROL'));
assert.ok(!groups.some(g=>g.label==='ウィッチウォッチ'));
assert.equal(playback.length,404);
const growup=groups.find(g=>g.label==='グロウアップショウ ～ひまわりのサーカス団～');
assert.deepEqual(Array.from(growup.items,s=>s.index).sort((a,b)=>a-b),[8,52]);
assert.ok(!groups.some(g=>g.id==='song:yurariyureru'),'romanized audio filenames must not create their own category');
const memories=groups.find(g=>g.items.some(s=>s.index===46));
for(const [label,key,size,n] of [['Lapis Re:LiGHTs','lights',5,3],['ばっどがーる','tenro',4,2],['異世界はスマートフォンとともに。','isesuma',7,2],['ミリプロ','mil',12,4],['RIOT MUSIC','riot',13,13],['俺は星間国家の悪徳領主！','seika',10,2],['宇宙人ムームー','mumu',10,4],
  ['プラオレ！～PRIDE OF ORANGE～','puraore',7,1],['地獄先生ぬ〜べ〜','nube',15,5],
  ['16bitセンセーション ANOTHER LAYER','bit',7,2],['トリリオンゲーム','trillion',16,5],
  ['LIAR GAME','liar',34,1],['ホテル・インヒューマンズ','hotel',23,1],['誰ソ彼ホテル','taso',7,4]]){
  const group=groups.find(g=>g.label===label);
  assert.equal(group.items.length,n);
  assert.equal(gallery[key].length,size);
  for(const song of group.items){
    const alt=DEFAULT_SONGS.find(s=>s.subs===song.subs);
    const subgroups={'happy-material':'blitzwing','世界に一つだけの花':'blitzwing',identity:'nagase','climax-jump':'cocoa',nantonaku:'seikaChild'};
    assert.equal(alt.cast,subgroups[song.file] || key);
    assert.ok(song.featureVocals && song.outroMontage && song.noBike, song.title);
    assert.equal(song.photoAspect, 1.36, song.title);
    assert.ok(!song.roster, song.title);
    assert.equal(alt.lead,song.lead);
    const members=key==='seika' ? seikaRoster(alt.cast==='seikaChild') : dancers(alt.cast);
    assert.deepEqual(Array.from(song.cast,m=>m[2]),members.map(m=>m.name));
    if(group.kind==='artist') assert.equal(members[song.lead].name,song.ver.split('・')[0].replace(/ カバー$/,''));
  }
}
// Full-body covers must also fit with dancing turned off. Reserve the middle for the vocalist(s).
const dance=fs.readFileSync(path.join(root,'dance.js'),'utf8');
const spriteSlots=vm.runInNewContext(dance.slice(dance.indexOf('function spriteSlots('),dance.indexOf('function backSlots('))+';spriteSlots');
const coverClasses=new Set();
const showCover=vm.runInNewContext(v2.slice(v2.indexOf('function showCover('),v2.indexOf("$('#srcSeg').addEventListener"))+';showCover',{
  cfgOf:id=>DEFAULT_SONGS.find(s=>s.id===id)||{},
  $:()=>({style:{setProperty(){}},classList:{toggle:(name,on)=>on?coverClasses.add(name):coverClasses.delete(name)}})
});
for(const song of v2Playback.slice(112)){
  showCover(song.id);
  // 立繪封面才會顯示全身像；群像封面維持原樣。
  const cover=song.cover||'';
  assert.equal(coverClasses.has('portrait'),cover.startsWith('assets/ref/cast/'),song.title);
  const roster=dancers(song.cast);
  const entry=playback.find(s=>s.subs===song.subs);
  assert.deepEqual(Array.from(entry.cast,([sheet,index])=>gallery[sheet][index].file),roster.map(m=>m.file),song.title);
  assert.deepEqual(Array.from(entry.cast,m=>m[2]),roster.map(m=>m.name),song.title);
  assert.equal(song.lead,entry.lead);
  const centers=song.centers || [song.lead || 0];
  const others=roster.map((_,i)=>i).filter(i=>!centers.includes(i));
  const slots=spriteSlots(others,centers);
  assert.equal(new Set(slots.map(String)).size,roster.length);
  for(const [i,[x,y,width]] of slots.entries()){
    assert.ok(width>0 && x-width/2>=-1e-6 && x+width/2<=1+1e-6 && y>0 && y<.56,song.title);
    if(roster.length>=10 && !centers.includes(i)){
      assert.ok(Math.abs(x-.5)>Math.max(.12,.08*centers.length),song.title);
    }
  }
}
// 群像封面的歌不會顯示全身像。
const groupCover=v2Playback.map(song=>({song,index:v2Playback.indexOf(song)})).filter(({song})=>!(song.cover||'').startsWith('assets/ref/cast/')).pop();
showCover(groupCover.song.id);
assert.ok(!coverClasses.has('portrait'));
const hatsuboshi=groups.find(g=>g.label==='学園アイドルマスター');
assert.equal(hatsuboshi.kind,'game');
assert.deepEqual(Array.from(hatsuboshi.items,s=>s.title),['メタモルフォーゼ','自己肯定感爆上げ↑↑しゅきしゅきソング','Agitato','世界一可愛い私','Love & Joy']);
for(const s of hatsuboshi.items){
  const v=DEFAULT_SONGS.find(track=>track.subs===s.subs);
  assert.equal(Array.from(s.centers,i=>s.cast[i][2]).join('・'),s.ver);
  assert.equal(Array.from(v.centers,i=>gallery[v.cast][i].name).join('・'),s.ver);
}
assert.equal(memories.kind,'game');
assert.equal(memories.label,'ゲーム「メモリーズオフ 双想 Break out of my shell」');
assert.equal(SongOrder.optionLabel(memories.items[0],memories),'Forever＆ever（彩音）');
assert.equal(SONGS[46].kicker,'ゲーム「メモリーズオフ 双想 Break out of my shell」オープニングテーマ');
assert.equal(SONGS[46].tv,undefined);
assert.equal(SongOrder.categories([{title:'Forever&ever'}])[0].kind,'game');
const major=groups.find(g=>g.label==='メジャー');
assert.deepEqual(Array.from(major.items,s=>s.index).sort((a,b)=>a-b),[13,69,70]);
assert.equal(groups.find(g=>g.items.some(s=>s.index===71)).label,'Memories Offシリーズ');
const ace=groups.find(g=>g.label==='逆転裁判');
assert.deepEqual(Array.from(ace.items,s=>[s.index,s.title,s.ver]),[[72,'逆転Winner','WEST.'],[73,'人生は素晴らしい','WEST.']]);
const million=groups.find(g=>g.items.some(s=>s.index===74));
assert.equal(million.kind,'radio');
assert.equal(million.label,'アイドルマスター ミリオンライブ！');
const vwest=DEFAULT_SONGS.find(s=>s.id==='GGWhqMmOC3E');
assert.equal(SONGS[13].title,'さらば碧き面影');
assert.equal(SONGS[13].tv,'メジャー');
assert.equal(SONGS[13].kicker,'第2シリーズ OP');
assert.equal(SONGS[13].originalArtist,'ロードオブメジャー');
assert.equal(vwest.originalArtist,SONGS[13].originalArtist);
for(const song of [SONGS[13],vwest]){
  const [category]=SongOrder.categories([song]);
  assert.equal(category.kind,'anime');
  assert.equal(category.label,'メジャー');
  assert.equal(SongOrder.optionLabel(song,category),'さらば碧き面影（原唱：ロードオブメジャー）');
}
const family=groups.find(g=>g.items.some(s=>s.index===18));
assert.equal(family.items.length,4);
assert.deepEqual(Array.from(family.items,s=>SongOrder.optionLabel(s,family)),['中文','英文','日文','粵文']);
const v2groups=SongOrder.categories(DEFAULT_SONGS,DEFAULT_SONGS);
for(const g of groups){
  const other=v2groups.find(x=>x.id===g.id);assert.ok(other,g.label);
  assert.equal(other.items.length,g.items.length,g.label);
}
assert.equal(SongOrder.categories([]).length,0);
assert.equal(SongOrder.categories([{id:'custom',title:'My own song'}])[0].items.length,1);
assert.ok(!SongOrder.categories(DEFAULT_SONGS,DEFAULT_SONGS).some(g=>g.label.startsWith('[C]')));
// Walk the second player's live list in both directions, including edited libraries.
{
  const nav=v2.slice(v2.indexOf('const orderedSongs='),v2.indexOf('let selectedSongCategory='))+
    v2.slice(v2.indexOf('function neighborSong('),v2.indexOf('function updateNeighborTitles()'));
  const state={SongOrder,DEFAULT_SONGS,songs:DEFAULT_SONGS,curSong:null};
  vm.runInNewContext(nav,state);
  for(const [i,song] of v2Playback.entries()){
    state.curSong=song.id;
    assert.equal(state.neighborSong(1).id,v2Playback[(i+1)%v2Playback.length].id);
    assert.equal(state.neighborSong(-1).id,v2Playback[(i-1+v2Playback.length)%v2Playback.length].id);
  }
  state.songs=[v2Playback[0],{id:'custom',title:'My song'}];
  state.curSong=v2Playback[0].id;
  assert.equal(state.neighborSong(1).id,'custom');
  assert.equal(SongOrder.categories(state.songs,DEFAULT_SONGS)[1].firstNumber,2);
}
// Previously saved defaults must receive the new cast and default lead;
// custom records and explicitly removed defaults must be preserved.
{
  const stale={id:'mirai-bokura',title:'old',cast:'mirai',lead:0};
  const custom={id:'custom',title:'My song',cast:'custom-art'};
  let saves=0;
  const a=v2.indexOf('const theaterIds = '),b=v2.indexOf('const orderedSongs=',a);
  const state={DEFAULT_SONGS,songs:[stale,custom],removedSongs:['across-my-world'],saveSongs:()=>saves++};
  vm.runInNewContext(v2.slice(a,b),state);
  assert.equal(stale.cast,'kaiji');assert.equal(stale.lead,4);assert.equal(saves,1);
  assert.equal(custom.cast,'custom-art');assert.ok(!state.songs.some(s=>s.id==='across-my-world'));
}
// YouTube supplies the cover video's upload title when playback starts.
{
  const saved={...vwest};
  const state={songs:[saved],songTitle:saved.title,mediaKey:'yt:'+saved.id,cfgOf:()=>vwest,
    media:{kind:'yt',ready:true,yt:{getVideoData:()=>({video_id:saved.id,title:'後はやるだけ！'})}}};
  const start=v2.indexOf('function updateTitleFromYt()');
  vm.runInNewContext(v2.slice(start,v2.indexOf('function setTitle()',start))+';updateTitleFromYt();',state);
  assert.equal(state.songTitle,vwest.title);
  assert.equal(saved.title,vwest.title);
}
class Option{constructor(text,value,_default=false,selected=false){this.text=text;this.value=String(value);this.selected=selected;}}
class Element{
  constructor(){this.options=[];this.children=[];this.dataset={};this.classList={toggle(){}};this._value=undefined;}
  set innerHTML(_){this.options=[];this.children=[];this._value=undefined;}
  get value(){return this._value??this.options.find(o=>o.selected)?.value??this.options[0]?.value??'';}
  get selectedOptions(){return this.options.filter(o=>o.value===this.value);}
  set value(v){this._value=String(v);}
  setAttribute(name,value){this[name]=value;}
  add(o){this.options.push(o);if(o.selected)this._value=o.value;}
  appendChild(e){this.children.push(e);}
  querySelector(){return {classList:{toggle(){}}};}
}
// Exercise the actual two-stage PV controls at every existing song URL.
const a=pv.indexOf("  const sel = $('#song');",pv.indexOf('async function init()'));
const b=pv.indexOf("  const speed = $('#speed');",a);
for(let songIndex=0;songIndex<SONGS.length;songIndex++){
  const els=new Map();const $=id=>{if(!els.has(id))els.set(id,new Element());return els.get(id);};const calls=[];
  const pos=playback.findIndex(s=>s.index===songIndex);
  const context={SongOrder,SONGS,songIndex,songGroups:groups,playback,position:pos,$,Option,changeSong:i=>calls.push(i)};
  vm.runInNewContext(pv.slice(pv.indexOf('function nextSongIndex()'),pv.indexOf('async function init()'))+pv.slice(a,b),context);
  assert.equal(+$('#song').value,songIndex);
  const group=groups.find(g=>g.id===$('#category').value);
  assert.equal($('#categoryText').textContent,SongOrder.categoryLabel(group));
  assert.equal($('#songText').textContent,SongOrder.numberLabel(pos+1)+'　'+SongOrder.optionLabel(SONGS[songIndex],group));
  assert.equal($('#song').options.length,group.items.length);
  assert.equal($('#song').options.find(o=>+o.value===songIndex).text,SongOrder.numberLabel(pos+1)+'　'+SongOrder.optionLabel(SONGS[songIndex],group));
  $('#nextSong').onclick();assert.equal(calls.pop(),playback[(pos+1)%playback.length].index);
  assert.equal(context.nextSongIndex(),playback[(pos+1)%playback.length].index);
  $('#prevSong').onclick();assert.equal(calls.pop(),playback[(pos-1+playback.length)%playback.length].index);
  const other=groups.find(g=>g.id!==group.id);$('#category').value=other.id;$('#category').onchange();
  assert.equal(+$('#song').value,other.items[0].index);
  assert.equal($('#categoryText').textContent,SongOrder.categoryLabel(other));
  assert.equal($('#songText').textContent,SongOrder.numberedOption(other,0));
  assert.equal(calls.pop(),other.items[0].index,'switching PV categories plays the first song');
  $('#song').value=other.items[0].index;$('#song').onchange();assert.equal(calls.pop(),other.items[0].index);
}
// The second player filters its list and picker using the same category model.
{
 const els=new Map();const $=id=>{if(!els.has(id))els.set(id,new Element());return els.get(id);};const calls=[];
 const context={SongOrder,DEFAULT_SONGS,songs:DEFAULT_SONGS,curSong:'rolling-girls-friendly',selectedSongCategory:null,$,Option,document:{createElement:()=>new Element()},getLyricsData:()=>null,parse:()=>[],mediaKey:'yt:rolling-girls-friendly',cfgOf:id=>DEFAULT_SONGS.find(s=>s.id===id)||{},playSong:id=>calls.push(id),updateNeighborTitles(){}};
 const a=v2.indexOf('function renderSongs(){'),b=v2.indexOf("$('#songs').addEventListener",a);vm.createContext(context);vm.runInContext(v2.slice(a,b)+';renderSongs();',context);
 assert.equal($('#songChoice').options.length,10);assert.equal($('#songs').children.length,10);
 $('#songCategory').value=family.id;$('#songCategory').onchange();assert.equal($('#songs').children.length,4);assert.equal($('#songChoice').value,'');assert.equal(calls.length,0);
 assert.ok($('#songChoice').options[1].text.startsWith(SongOrder.numberLabel(family.firstNumber)+'　'));
 const id=$('#songChoice').options[1].value;$('#songChoice').value=id;$('#songChoice').onchange();assert.equal(calls.pop(),id);
 context.songs=[];vm.runInContext('renderSongs()',context);assert.equal($('#songChoice').disabled,true);
}
console.log(`PASS: ${SONGS.length} song URLs, ${groups.length} categories, both two-stage pickers, language ordering and empty lists`);
