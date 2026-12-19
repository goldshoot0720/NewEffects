// Verify the cutouts used by all three playback modes, including gallery links.
// A file's aspect ratio cannot establish that a pose is complete. Pin the reviewed
// replacements so rebuilding from old headshots or badges is a test failure.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const cast = JSON.parse(read('assets/ref/cast/cast.json'));
const pv = read('pv.js'), v2 = read('v2.html');
function between(text, start, end) {
  const i = text.indexOf(start), j = text.indexOf(end, i);
  assert.ok(i >= 0 && j > i, start);
  return text.slice(i, j);
}
const songs = vm.runInNewContext(between(pv, 'const SONGS = [', '\n];') + '\n];SONGS');
const art = vm.runInNewContext(between(pv, 'const ARTS = {', '\n};') + '\n};ARTS');
const defaults = vm.runInNewContext(between(v2, 'const DEFAULT_SONGS = [', '\n];') + '\n];DEFAULT_SONGS');
const sets = vm.runInNewContext(between(read('dance-sprites.js'), 'const SETS = {', 'const actors = ') + ';SETS');
const names = vm.runInNewContext(between(v2, 'const LEAD_NAMES = {', 'function syncLeadMenu') + ';LEAD_NAMES');
const {groups, galleryOnly} = vm.runInNewContext(between(read('cast.html'), 'const galleryOnly', 'const $ = ') + ';({groups,galleryOnly})');
const lineup = vm.runInNewContext('(song)=>{' +
  between(pv, 'const MEMBERS = song.cast', 'let A = null, cues = []') +
  between(pv, 'function characterEntries(', 'function shotCharacters(') +
  ';return CHARACTER_GROUPS.flatMap(group=>characterEntries(group, cast))}',
  {cast, pad:String, clamp:(v,a,b)=>Math.max(a,Math.min(b,v)), T:{}, ART:{}});
const env = {window:{}};
for (const file of ['track-durations.js', 'playlist-order.js']) vm.runInNewContext(read(file), env);
const playback = env.window.SongOrder.categories(songs.map((s,index)=>({...s,index}))).flatMap(g=>g.items);
const route = vm.runInNewContext('(params)=>{' +
  between(pv, 'const trackParam =', 'const songIndex = initialSongIndex()') +
  ';return initialSongIndex()}', {playback, savedSong:()=>-1});

assert.ok(!cast.songPins, 'Badges are not full-body performers');
for (const [sheet, ids] of Object.entries({flirtflirt:25,toshokan:6,c3bu:6,kamisama:[1,6]})) {
  for (const i of Array.isArray(ids) ? ids : Array.from({length:ids}, (_,n)=>n)) {
    const member = cast[sheet][i];
    assert.equal(member.file, sheet+'-'+i+'-full.png');
    assert.ok(member.intact, member.file);
  }
}
cast.ansatsu.forEach((m,i)=>assert.equal(cast.anpk[i].file, m.file, m.name));
for (const [key,,size] of groups) assert.equal(cast[key].length, size, key);
const files = new Set();
for (const [key, entries] of Object.entries(cast)) {
  if (key === 'mirai') continue; // Retired composite
  if (!galleryOnly.has(key)) {
    const song = songs[route(new URLSearchParams({mode:'characters',cast:key}))];
    assert.ok(song && lineup(song).some(m=>entries.includes(m)), key+' gallery link');
  }
  for (const {file,w,h} of entries) {
    if (files.has(file)) continue;
    const png = fs.readFileSync(path.join(root,'assets/ref/cast',file));
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)], [w,h], file);
    files.add(file);
  }
}
const alt = new Map(defaults.map(s=>[s.subs,s]));
assert.equal(alt.size, songs.length);
for (const song of songs) {
  const track = alt.get(song.subs), set = track.cast || 'best4u';
  const {sheet,idx} = sets[set];
  const actors = Array.from(song.cast, ([key,i])=>cast[key][i]);
  const dancers = Array.from(idx, i=>cast[sheet][i]);
  const ids = list => list.map(m=>m.file).sort();
  assert.deepEqual(ids(actors), ids(dancers), song.title);
  assert.equal(actors[song.lead || 0].file, dancers[track.lead || 0].file, song.title);
  assert.equal(names[set].length, dancers.length, set);
  const live = new Set(lineup(song).map(m=>m.file));
  for (const {file} of actors) assert.ok(live.has(file) && files.has(file), song.title+' / '+file);
  const {src,crop} = art[song.art];
  for (const url of [src,track.cover]) {
    if (!url?.startsWith('assets/ref/cast/')) continue;
    const actor = actors.find(m=>m.file===path.basename(url));
    assert.ok(actor, song.title+' / '+url);
    if (url === src) assert.deepEqual(Array.from(crop), [0,0,actor.w,actor.h], src);
  }
}
console.log(songs.length, 'songs across PV, character PV and dance,', files.size, 'unique gallery cutouts');
