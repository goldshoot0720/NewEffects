// npm --prefix cli run bundle
// Ship only the read-only catalog, cue timelines, About documents and runtime. Never include audio
// or files discovered by walking the working directory.
import {execFileSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {songs, music, story, lyrics, about, books, stats} from './source.mjs';
import {aboutDocuments} from './menu.mjs';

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
    music, story, about, books, stats
  };
  writeFileSync(join(dest, 'library.json'), JSON.stringify(library));
  writeFileSync(join(dest, 'package.json'), JSON.stringify(pkg, null, 2) + '\n');
  for (const file of ['neweffects.mjs', 'player.mjs', 'view.mjs', 'menu.mjs']) {
    // Keep the Unix shebang executable even when packaging on Windows.
    writeFileSync(join(dest, file), readFileSync(join(root, file), 'utf8').replaceAll('\r\n', '\n'), {mode: file === 'neweffects.mjs' ? 0o755 : 0o644});
  }
  for (const {document} of aboutDocuments) {
    writeFileSync(join(dest, document), readFileSync(join(root, '../assets/promo', document)), {mode: 0o644});
  }
  execFileSync(process.execPath, [process.env.npm_execpath, 'pack', '--ignore-scripts', '--pack-destination', root],
    {cwd: dest, stdio: 'inherit'});
} finally {
  rmSync(dest, {force: true, recursive: true});
}
