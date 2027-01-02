import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

function run(...args) {
  const cmd = fileURLToPath(new URL('./neweffects.mjs', import.meta.url));
  const result = spawnSync(process.execPath, [cmd, ...args], {
    encoding: 'utf8', timeout: 15000,
    env: { ...process.env, SDL_AUDIODRIVER: 'dummy', NO_COLOR: '1' }
  });
  assert.ifError(result.error);
  return result;
}

test('search uses public track numbers, titles and artists', () => {
  const result = run('search', 'reason why');
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /306.*Love\? Reason why!!.*鈴木このみ/);
});

test('a seek plays the two matching bilingual lines in order without replaying the intro', () => {
  const result = run('play', '306', '--from', '0:11', '--duration', '1.8', '--volume', '0');
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /光が走った.*一道光閃過.*始まりの合図だったの.*是開始的信號嗎/s);
  assert.doesNotMatch(result.stdout, /稲妻|\x1b/);
});

test('CLI rejects invalid numbers, excessive volume and times outside the song before starting FFplay', () => {
  for (const args of [['play','0'], ['play','1','--from','100:00'], ['play','1','--volume','120'], ['play','1','--duration','0']]) {
    const result = run(...args, ...args.includes('--duration') ? [] : ['--duration', '0.1']);
    assert.notEqual(result.status, 0, args.join(' '));
  }
});

test('catalog and captions cover every recording, with a 250 ms pre-roll and no early switch over vocals', async () => {
  const {songs, lyrics} = await import('./source.mjs');
  const {currentCue, sungText} = await import('./view.mjs');
  const lines = lyrics(songs[305]);
  assert.equal(currentCue(lines,10.8), null);
  assert.equal(sungText(currentCue(lines,11), 11), '光');
  assert.equal(sungText(currentCue(lines,11.50), 11.50), '光が');
  assert.equal(currentCue(lines,12.07).text, '光が走った');
  assert.equal(currentCue(lines,12.09).text, '始まりの合図だったの');
  assert.equal(songs.length, 427);
  let total = 0;
  for (const [i, song] of songs.entries()) {
    assert.equal(song.number, i + 1);
    assert.ok(song.duration > 0);
    const captions = lyrics(song);
    total += captions.length;
    for (const cue of captions) {
      assert.equal(currentCue(captions, cue.start), cue);
      assert.ok(cue.starts.length > 0);
    }
  }
  assert.equal(total, 18973);
});

test('running without a terminal gives usable help, list works without audio hardware', () => {
  const help = run().stdout;
  assert.match(help, /neweffects play 305/);
  assert.match(help, /--volume 0–100（預設 100%）/);
  assert.match(run('list').stdout, /355 +\d+:\d\d/);
  assert.match(run('--version').stdout, /\d+\.\d+\.\d+/);
});

test('both theater menus preserve web order, dialogue and simultaneous song captions', async () => {
  const {music, story} = await import('./source.mjs');
  assert.equal(music.length, 16);
  assert.equal(story.length, 7);
  assert.match(run('music').stdout, /請叫我的名字/);
  assert.match(run('story').stdout, /退婚流/);
  assert.match(run('music', '1', '--duration', '1', '--volume', '0').stdout, /接下來這兩位/);
  assert.match(run('story', 'exam', '--duration', '1', '--volume', '0').stdout, /越野拉力賽/);
  assert.match(run('story', 'tori', '--duration', '1.4', '--volume', '0').stdout, /焼き鳥/);
});

test('arrow keys navigate categories and scroll the list, Enter chooses the highlighted row', async () => {
  const {PassThrough} = await import('node:stream');
  const {selectSong} = await import('./menu.mjs');
  const {songs, music, story} = await import('./source.mjs');
  const input = new PassThrough();
  input.setRawMode = value => { input.isRaw = value; };
  const output = new PassThrough();
  output.rows = 12;
  output.columns = 72;
  let screen = '';
  output.on('data', chunk => { screen = chunk.toString(); });
  const sections = [['歌詞 PV', songs], ['鋒兄音樂劇場', music], ['鋒兄劇場', story]];
  const down = '\x1b[B', up = '\x1b[A';
  const selected = selectSong(sections, null, input, output);
  input.write(down + down + up + '\r');
  assert.match(screen, /請叫我的名字/);
  input.write(down.repeat(12) + up);
  assert.match(screen, /水電進化/);
  input.write('\r');
  assert.equal((await selected).song.id, 'plumbing');
  assert.equal(input.isRaw, false);
  const result = selectSong(sections, null, input, output);
  input.write('\r306\r');
  assert.equal((await result).song.title, 'Love? Reason why!!');
});

test('PV menu drills into the five main categories, their works and the original track numbers', async () => {
  const {songs, music, story} = await import('./source.mjs');
  const {selectSong, categories} = await import('./menu.mjs');
  const kinds = categories(songs);
  assert.deepEqual(kinds.map(k => [k.title, k.items.length, k.children.length]), [
    ['動畫',285,114], ['遊戲',33,15], ['廣播',1,1], ['歌手',72,42], ['獨立歌曲',36,9]
  ]);
  const numbers = kinds.flatMap(k => k.children.flatMap(work => work.items.map(s => s.number)));
  assert.deepEqual(numbers.sort((a,b) => a-b), Array.from(songs, s => s.number));

  const {PassThrough} = await import('node:stream');
  const input = new PassThrough(), output = new PassThrough();
  input.setRawMode = () => {};
  const sections = [['歌詞 PV', songs], ['鋒兄音樂劇場', music], ['鋒兄劇場', story]];
  const down = '\x1b[B', left = '\x1b[D';
  let screen = '';
  output.on('data', data => { screen = data.toString(); });
  const first = selectSong(sections, null, input, output);
  input.write('\r');
  assert.match(screen, /主分類.*全部分類.*動畫.*遊戲.*廣播.*歌手.*獨立歌曲/s);
  input.write('\r');
  assert.match(screen, /次分類.*全部動畫.*01–04 +Extreme Hearts.*06–07 +グロウアップショウ/s);
  input.write('\r' + down);
  assert.match(screen, /歌曲.*SUNRISE.*› +2 +4:43 +HELLO HERO/s);
  input.write('\r');
  const choice = await first;
  assert.equal(choice.song.number, 2);
  assert.deepEqual(Array.from(choice.items, s => s.number), [1,2,3,4]);
  const next = selectSong(sections, choice, input, output);
  assert.match(screen, /› +2 +4:43 +HELLO HERO/);
  input.write(left + left + down.repeat(3) + '\r' + down.repeat(2) + '\r');
  assert.match(screen, /Dannie May.*174.*未完成婚姻論/s);
  input.write('\r');
  assert.equal((await next).song.number, 174);

  const allAnime = selectSong(sections, null, input, output);
  input.write('\r\r\x1b[A\r' + down.repeat(4) + '\r');
  const anime = await allAnime;
  assert.equal(anime.items.length, 285);
  assert.equal(anime.song.number, 6); // #5 is a game, not an anime.

  const searched = selectSong(sections, null, input, output);
  input.write('\rさばげぶ');
  assert.match(screen, /339.*ぴてぃぱてぃサバイバード/);
  input.write('\r');
  assert.equal((await searched).song.number, 339);
});

test('a raw Esc returns from the theater before the next arrow key', async () => {
  const {PassThrough} = await import('node:stream');
  const {setTimeout: wait} = await import('node:timers/promises');
  const {selectSong} = await import('./menu.mjs');
  const {songs, music, story} = await import('./source.mjs');
  const input = new PassThrough(), output = new PassThrough();
  input.setRawMode = value => { input.isRaw = value; };
  let screen = '';
  output.on('data', data => { screen = data.toString(); });
  const menu = selectSong([['歌詞 PV',songs],['鋒兄音樂劇場',music],['鋒兄劇場',story]], null, input, output);
  try {
    input.write('3\r');
    assert.match(screen, /作品.*1 \/ 7.*鋒兄劇場/s);
    // The leading Esc in a split arrow sequence must stay part of that key.
    input.write('\x1b');
    input.write('[B');
    assert.match(screen, /作品.*2 \/ 7/s);
    input.write('\x1b');
    await wait(150);
    input.write('\x1b[A');
    assert.match(screen, /選擇專區.*2 \/ 3.*› 2 +鋒兄音樂劇場/s);
    input.write('\r1');
    assert.match(screen, /搜尋  1/);
    input.write('\x1b');
    await wait(150);
    assert.doesNotMatch(screen, /搜尋  1/);
    assert.match(screen, /作品.*鋒兄音樂劇場/s);
  } finally {
    input.write('q');
    await menu;
  }
});

test('Esc goes up one level, Q exits from any screen', async () => {
  const {songs, music, story} = await import('./source.mjs');
  const {selectSong} = await import('./menu.mjs');
  const {PassThrough} = await import('node:stream');
  const input = new PassThrough(), output = new PassThrough();
  input.setRawMode = value => { input.isRaw = value; };
  let screen = '';
  output.on('data', data => { screen = data.toString(); });
  const menu = selectSong([['歌詞 PV',songs],['鋒兄音樂劇場',music],['鋒兄劇場',story]], null, input, output);
  const esc = () => input.emit('keypress', '\x1b', {name:'escape'});
  esc();
  assert.match(screen, /選擇專區.*Q 離開/s);
  input.write('\r\r\r');
  assert.match(screen, /SUNRISE.*Esc 回上一層.*Q 離開/s);
  esc();
  assert.match(screen, /次分類/);
  esc();
  assert.match(screen, /主分類/);
  input.write('305');
  esc();
  assert.match(screen, /獨立歌曲/);
  esc();
  assert.match(screen, /選擇專區/);
  input.write('q');
  assert.equal(await menu, null);
  assert.equal(input.isRaw, false);

  const nested = selectSong([['歌詞 PV', songs]], null, input, output);
  input.write('\r\r\rQ');
  assert.equal(await nested, null);
  assert.equal(input.isRaw, false);
});

test('wraps 1 ↔ 427, 1 ↔ 18, and filtered results without changing track numbers', async () => {
  const {PassThrough} = await import('node:stream');
  const {buildSections, selectSong, selectLanguage} = await import('./menu.mjs');
  const lib = await import('./source.mjs');
  const input = new PassThrough(), output = new PassThrough();
  input.setRawMode = value => { input.isRaw = value; };
  let screen;
  output.on('data', data => { screen = data.toString(); });
  const sections = buildSections(lib), up='\x1b[A', down='\x1b[B';
  const songs = selectSong(sections, null, input, output);
  input.write('\r'+up+'\r'+up);
  assert.match(screen, /427 \/ 427.*› 427.*さくらさくら咲く ～あの日君を待つ 空と同じで～/s);
  input.write(down);
  assert.match(screen, /1 \/ 427.*› +1 +4:57 +SUNRISE/s);
  input.write('34'+up);
  assert.match(screen, /› 349 +4:32 +Best FriendS/);
  input.write(down+'\r');
  assert.equal((await songs).song.number, 34);
  const novel = selectSong(sections, null, input, output);
  input.write('3\r2\r2\r'+up);
  assert.match(screen, /18 \/ 18.*退婚流.*› +18 +/s);
  input.write(down);
  assert.match(screen, /1 \/ 18.*› +1 +.*靠窗的空位/s);
  input.write('\r');
  const first = (await novel).song;
  assert.equal(first.number, 1);
  const picker = selectLanguage(first, 'zh-TW', false, input, output);
  input.write(up+'\r');
  assert.equal(await picker, 'yue');
  const comic = selectSong(sections, null, input, output);
  input.write('3\r3\r1\r'+up+'\r');
  assert.equal((await comic).song.number, 16);
  const about = selectSong(sections, null, input, output);
  input.write('4\r7\r');
  assert.match(screen, /程式碼行數.*JavaScript.*Python/s);
  input.write('\x1b[D4\r2\r');
  assert.equal((await about).song.id, 'engagement-cinema');
});

test('theater languages, recorded pages and promotional audio use matching media', async () => {
  const {music, story, books, about, stats} = await import('./source.mjs');
  for (const film of [music[0],story[0],story[5]]) {
    assert.deepEqual(film.editions.map(e=>e.code), ['zh-TW','nan','hak','en','ja','yue']);
    assert.equal(new Set(film.editions.map(e=>e.asset)).size, 6);
  }
  assert.equal(music[0].spokenOnly, true);
  assert.match(story[0].editions[3].cues[0].text, /Welcome back/);
  assert.match(story[5].editions[4].cues[0].text, /婚約破棄/);
  for (const works of Object.values(books)) {
    assert.deepEqual(works.map(b=>b.items.length), [16,18,10]);
    for (const chapter of works.flatMap(b=>b.items)) {
      assert.deepEqual(chapter.editions.map(e=>e.code), ['zh-TW','en','ja','yue']);
      for (const version of chapter.editions) {
        assert.ok(version.asset.endsWith('/'+version.code+'/'+String(chapter.number).padStart(2,'0')+'.mp3'));
        assert.ok(version.cues.every(c=>c.start <= c.end && c.end <= version.duration));
        assert.equal(version.cues[0].text, version.title);
      }
    }
  }
  assert.equal(about.length,6);
  assert.equal(about.flatMap(a=>a.items ?? [a]).length,9);
  assert.equal(stats.languages.reduce((sum,row)=>sum+row.lines,0), stats.code);
  assert.match(run('about','stats').stdout, /JavaScript/);
  assert.notEqual(run('novel','exam','1','--lang','hak').status,0);
  assert.notEqual(run('comic','engagement','19').status,0);
  assert.match(run('story','exam','--lang','en','--duration','1','--volume','0').stdout,/Welcome back/);
  assert.match(run('comic','engagement','1','--lang','yue','--duration','1','--volume','0').stdout,/窗邊個空位/);
  assert.match(run('about','web','--duration','1','--volume','0').stdout,/打開網頁/);
  assert.match(run('about','dvd','engagement','--duration','1','--volume','0').stdout,/高中畢業/);
});

test('list trailers and all book pages without a search term or audio device', () => {
  for (const mode of ['cinema', 'tv', 'dvd']) {
    const result = run('about', mode);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /高考三級.*退婚流/s);
    assert.equal(result.stdout.trim().split('\n').length, 2);
  }
  for (const type of ['novel', 'comic']) {
    for (const [id, count] of [['exam', 16], ['engagement', 18]]) {
      const result = run(type, id);
      assert.equal(result.status, 0, result.stderr);
      assert.equal(result.stdout.trim().split('\n').length, count);
    }
  }
  const english = run('novel', 'exam', '--lang', 'en');
  assert.match(english.stdout, /0:35 +A Hundred Flags/);
  assert.notEqual(run('comic', 'exam', '--lang', 'nan').status, 0);
});

test('full-width numbers work for direct playback and reading as well as search', () => {
  for (const args of [['play','３０４'], ['novel','exam','１'], ['comic','engagement','２']]) {
    const result = run(...args, '--duration', '0.3', '--volume', '0');
    assert.equal(result.status, 0, result.stderr);
  }
  assert.notEqual(run('novel','exam','1e1','--duration','0.1','--volume','0').status, 0);
});

test('search accepts public numbers, full-width input and spacing variations', () => {
  for (const value of ['306', '３０６', 'love?reasonwhy!!']) {
    assert.match(run('search', value).stdout, /^ *306 +3:57 +Love\? Reason why!!/);
  }
  assert.match(run('search','DannieMay').stdout, /174.*未完成婚姻論/);
  assert.match(run('search','65535').stdout, /149.*65535/);
});

test('text search keeps its playback queue and selection, number jumps keep the full queue', async () => {
  const {PassThrough} = await import('node:stream');
  const {buildSections, selectSong} = await import('./menu.mjs');
  const sections = buildSections(await import('./source.mjs'));
  const input = new PassThrough(), output = new PassThrough();
  input.setRawMode = value => { input.isRaw = value; };
  let screen;
  output.on('data', data => { screen = data.toString(); });
  const selection = selectSong(sections, null, input, output);
  input.write('\r水電' + '\x1b[B'.repeat(3) + '\r');
  const choice = await selection;
  assert.equal(choice.song.number, 59);
  assert.deepEqual(Array.from(choice.items, s=>s.number), [56,57,58,59,68,69,70,71]);
  const resume = selectSong(sections, {...choice, song:choice.items[4]}, input, output);
  assert.match(screen, /5 \/ 8.*搜尋  水電.*› +68 /s);
  input.emit('keypress', '\x1b', {name:'escape'});
  assert.match(screen, /主分類/);
  input.write('３０５\r');
  const jump = await resume;
  assert.equal(jump.song.number, 305);
  assert.equal(jump.items.length, 427);
});

test('playback failures support retry, back and quit without leaving stale key listeners', async () => {
  const {PassThrough} = await import('node:stream');
  const {playbackError} = await import('./menu.mjs');
  const input = new PassThrough(), output = new PassThrough();
  input.setRawMode = value => { input.isRaw = value; };
  let screen;
  output.on('data', data => { screen = data.toString(); });
  for (const [key, action] of [['return','retry'], ['escape','menu'], ['q','quit']]) {
    const result = playbackError('測試音軌', '找不到音檔', input, output);
    assert.match(screen, /測試音軌.*找不到音檔.*Enter 重試.*Esc 返回.*Q 離開/s);
    input.emit('keypress', '', {name:key});
    assert.equal(await result, action);
    assert.equal(input.listenerCount('keypress'), 0);
    assert.equal(output.listenerCount('resize'), 0);
    assert.equal(input.isRaw, false);
  }
});

test('a selected reading language also drives chapter titles, durations and search', async () => {
  const {PassThrough} = await import('node:stream');
  const {buildSections, selectSong} = await import('./menu.mjs');
  const lib = await import('./source.mjs');
  const items = lib.books.novel[0].items;
  const input = new PassThrough(), output = new PassThrough();
  input.setRawMode = value => { input.isRaw = value; };
  let screen;
  output.on('data', chunk => { screen = chunk.toString(); });
  const result = selectSong(buildSections(lib), {song: items[0], reading:'en'}, input, output);
  try {
    assert.match(screen, /0:35 +A Hundred Flags/);
    input.write('hundredflags');
    assert.match(screen, /› +1 +0:35 +A Hundred Flags/);
    input.write('\r');
    assert.equal((await result).song, items[0]);
  } finally {
    if (input.isRaw) input.write('q');
  }
});

test('About exports PDF and PowerPoint offline and never overwrites a file', async t => {
  const {mkdtemp, readFile, rm, writeFile} = await import('node:fs/promises');
  const {tmpdir} = await import('node:os');
  const {join} = await import('node:path');
  const dir = await mkdtemp(join(tmpdir(), 'neweffects-about-'));
  t.after(() => rm(dir, {recursive:true, force:true}));
  const list = run('about');
  assert.match(list.stdout, /pdf .*PDF.*ppt .*PowerPoint/s);
  for (const format of ['pdf','ppt','pptx']) {
    const ext = format === 'pdf' ? 'pdf' : 'pptx';
    const target = join(dir, '我的簡介 ' + format + '.' + ext);
    const result = run('about', format, target);
    assert.equal(result.status, 0, result.stderr);
    const doc = await readFile(target);
    assert.equal(doc.subarray(0, 2).toString(), ext === 'pdf' ? '%P' : 'PK');
    assert.deepEqual(doc, await readFile(new URL('../assets/promo/NewEffects-About.' + ext, import.meta.url)));
    await writeFile(target, 'original');
    const again = run('about', format, target);
    assert.notEqual(again.status, 0);
    assert.match(again.stderr, /已存在/);
    assert.equal(await readFile(target, 'utf8'), 'original');
  }
});

test('About menu offers both documents separately from playable tracks', async () => {
  const {PassThrough} = await import('node:stream');
  const {buildSections, selectSong} = await import('./menu.mjs');
  const sections = buildSections(await import('./source.mjs'));
  const input = new PassThrough(), output = new PassThrough();
  input.setRawMode = value => {input.isRaw = value;};
  for (const [key, file] of [['8','NewEffects-About.pdf'],['9','NewEffects-About.pptx']]) {
    const choice = selectSong(sections, null, input, output);
    input.write('4\r' + key + '\r');
    if (input.isRaw) input.emit('keypress', 'q', {name:'q'});
    const result = await choice;
    assert.equal(result?.song.document, file);
    assert.ok(result.items.every(item => item.asset && !item.document));
  }
});
