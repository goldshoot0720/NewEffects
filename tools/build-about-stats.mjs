// Run from any directory with cloc on PATH, or set CLOC to the standalone Perl script.
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const cwd = fileURLToPath(new URL('../', import.meta.url));
const read = name => fs.readFileSync(cwd + name, 'utf8');
const files = execFileSync('git', ['ls-files','-z','--cached','--others','--exclude-standard'], {cwd,encoding:'utf8'})
  .split('\0').filter(f => /\.(m?js|cjs|py|html|sh|css|hpp|mm|cpp|metal|command|swift|java|cs)$/.test(f) && fs.existsSync(cwd + f) && !f.split('/').some(part => part.startsWith('._')));
const args = ['--json','--skip-uniqueness','--force-lang=Bourne Shell,command','--force-lang=C++,metal', ...files];
const {CLOC} = process.env;
const {header, SUM, ...result} = JSON.parse(execFileSync(CLOC ? 'perl' : 'cloc', CLOC ? [CLOC,...args] : args, {cwd,encoding:'utf8'}));
if (SUM.nFiles !== files.length) throw new Error('cloc skipped source files');
const languages = Object.entries(result).map(([name,stats]) => ({
  name: name === 'Bourne Shell' ? 'Shell' : name, lines: stats.code
})).sort((a,b) => b.lines - a.lines);

const pv = read('pv.js'), start = pv.indexOf('const SONGS = [');
const songs = vm.runInNewContext(pv.slice(start,pv.indexOf('\n];',start)+3)+';SONGS');
const box = {window:{}};
for (const file of ['track-durations.js','playlist-order.js']) vm.runInNewContext(read(file),box);
const order = box.window.SongOrder;
const duration = order.formatDuration(songs.reduce((t,s) => t + order.durationOf(s), 0));
const stats = {tracks:songs.length, duration, files:SUM.nFiles, code:SUM.code, languages};
fs.writeFileSync(cwd+'about-stats.json', JSON.stringify(stats,null,2)+'\n');
console.log('cloc',header.cloc_version, stats);
