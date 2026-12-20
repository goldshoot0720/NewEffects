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
  assert.match(result.stdout, /299.*Love\? Reason why!!.*鈴木このみ/);
});

test('a seek plays the two matching bilingual lines in order without replaying the intro', () => {
  const result = run('play', '299', '--from', '0:11', '--duration', '1.8', '--volume', '0');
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
  const lines = lyrics(songs[298]);
  assert.equal(currentCue(lines,10.8), null);
  assert.equal(sungText(currentCue(lines,11), 11), '光');
  assert.equal(sungText(currentCue(lines,11.50), 11.50), '光が');
  assert.equal(currentCue(lines,12.07).text, '光が走った');
  assert.equal(currentCue(lines,12.09).text, '始まりの合図だったの');
  assert.equal(songs.length, 333);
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
  assert.equal(total, 14627);
});

test('running without a terminal gives usable help, list works without audio hardware', () => {
  assert.match(run().stdout, /neweffects play 299/);
  assert.match(run('list').stdout, /333 +\d+:\d\d/);
  assert.match(run('--version').stdout, /\d+\.\d+\.\d+/);
});

test('both theater menus preserve web order, dialogue and simultaneous song captions', async () => {
  const {music, story} = await import('./source.mjs');
  assert.equal(music.length, 16);
  assert.equal(story.length, 6);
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
  input.write('\r299\r');
  assert.equal((await result).song.title, 'Love? Reason why!!');
});

test('PV menu drills into the five main categories, their works and the original track numbers', async () => {
  const {songs, music, story} = await import('./source.mjs');
  const {selectSong, categories} = await import('./menu.mjs');
  const kinds = categories(songs);
  assert.deepEqual(kinds.map(k => [k.title, k.items.length, k.children.length]), [
    ['動畫',229,89], ['遊戲',16,5], ['廣播',1,1], ['歌手',51,24], ['獨立歌曲',36,9]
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
  assert.match(screen, /Dannie May.*169.*未完成婚姻論/s);
  input.write('\r');
  assert.equal((await next).song.number, 169);

  const allAnime = selectSong(sections, null, input, output);
  input.write('\r\r\x1b[A\r' + down.repeat(4) + '\r');
  const anime = await allAnime;
  assert.equal(anime.items.length, 229);
  assert.equal(anime.song.number, 6); // #5 is a game, not an anime.

  const searched = selectSong(sections, null, input, output);
  input.write('\rさばげぶ');
  assert.match(screen, /326.*ぴてぃぱてぃサバイバード/);
  input.write('\r');
  assert.equal((await searched).song.number, 326);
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
  input.write('299');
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
