// npm --prefix cli run bundle
// Ship only the read-only catalog, cue timelines and runtime. Never include audio
// or files discovered by walking the working directory.
import {execFileSync} from 'node:child_process';
import {copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {songs, music, story, lyrics} from './source.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const dest = mkdtempSync(join(tmpdir(), 'neweffects-pack-'));
try {
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  delete pkg.scripts;
  const library = {
    songs: songs.map(song => {
      const {subs, fill, ...track} = song;
      return {...track, cues: lyrics(song)};
    }),
    music, story
  };
  writeFileSync(join(dest, 'library.json'), JSON.stringify(library));
  writeFileSync(join(dest, 'package.json'), JSON.stringify(pkg, null, 2) + '\n');
  for (const file of ['neweffects.mjs', 'player.mjs', 'view.mjs', 'menu.mjs']) {
    copyFileSync(join(root, file), join(dest, file));
  }
  execFileSync(process.execPath, [process.env.npm_execpath, 'pack', '--ignore-scripts', '--pack-destination', root],
    {cwd: dest, stdio: 'inherit'});
} finally {
  rmSync(dest, {force: true, recursive: true});
}
