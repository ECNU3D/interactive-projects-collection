// Rebuild the game HTML from the readable script (game.read.js) by restoring the
// base64 literals that were stubbed out for reading, in their original order.
const fs = require('fs');
const path = require('path');
const dir = __dirname;
const out = process.argv[2] || path.join(dir, 'serve', 'new.html');

const pretty = fs.readFileSync(path.join(dir, 'game.pretty.js'), 'utf8');
const blobs = pretty.match(/"[A-Za-z0-9+\/=]{2000,}"/g);
let read = fs.readFileSync(path.join(dir, 'game.read.js'), 'utf8');
let i = 0;
read = read.replace(/"<B64 (\d+)>"/g, (m, n) => {
  const b = blobs[i++];
  if (!b || b.length !== +n) throw new Error('placeholder mismatch at ' + i);
  return b;
});
if (i !== blobs.length) throw new Error('used ' + i + ' of ' + blobs.length + ' blobs');

if (process.env.DEBUG) {
  // Test-only hook so a script can drive the battle without waiting for animation frames.
  const tail = 'requestAnimationFrame(Ds);\n})();';
  if (!read.trimEnd().endsWith(tail)) throw new Error('tail not found');
  read = read.trimEnd().slice(0, -tail.length) +
    'window.__dbg = { get R() { return R; }, get jA() { return jA; }, get d() { return d; }, get kA() { return kA; }, frame: (t) => Ds(t), cast: (...a) => Fs(...a), UA, AIM, CA, G, act: (a) => IQ(a), get U() { return U; }, get SA() { return SA; } };\n' + tail;
}
// Syntax check before writing.
new Function(read);

const html = fs.readFileSync(path.join(dir, 'serve', 'orig.html'), 'utf8').split('\n');
// Original layout: line 481 opens the game script, line 650 closes it.
if (!html[480].startsWith('<script>(()=>{') || html[649].trimEnd() !== '</script>') throw new Error('unexpected layout');
// Add the extra styles at the end of the main style block (line 414 is its closing tag).
const head = html.slice(0, 480);
if (head[413].trimEnd() !== '</style>') throw new Error('style block moved');
head[413] = fs.readFileSync(path.join(dir, 'extra.css'), 'utf8').trimEnd() + '\n</style>';
const result = [...head, '<script>' + read.trimEnd(), ...html.slice(649)].join('\n');
fs.writeFileSync(out, result);
console.log('wrote', out, result.length, 'bytes; blobs restored', i);
