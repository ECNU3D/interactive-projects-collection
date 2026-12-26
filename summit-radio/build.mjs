// node build.mjs         the Toy package in dist/toy, with fingerprints on every file
// import { pack }        used by the local test server
import { build } from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
const SDK = '//s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js'
export async function pack(root, { dev = false, sdk = true, rule } = {}) {
  fs.rmSync(root, { recursive: true, force: true }); for (const d of ['img', 'sound']) fs.mkdirSync(`${root}/${d}`, { recursive: true })
  const stamp = (name, data) => { if (dev) return name; const e = path.extname(name); return name.slice(0, -e.length) + '-' + crypto.createHash('sha256').update(data).digest('hex').slice(0, 8) + e }
  const names = {}
  for (const dir of ['img', 'sound']) for (const f of fs.readdirSync('assets/' + dir)) { const d = fs.readFileSync(`assets/${dir}/${f}`), n = `${dir}/${stamp(f, d)}`; fs.writeFileSync(`${root}/${n}`, d); names[`${dir}/${f}`] = n }
  const js = await build({ absWorkingDir: process.cwd(), entryPoints: ['src/main.js'], bundle: true, minify: !dev, write: false, target: 'es2020', define: { DEV: String(dev), NAMES: JSON.stringify(names), RULE: JSON.stringify(rule || null) } })
  const swap = t => Object.entries(names).reduce((s, [k, v]) => s.split('./' + k).join('./' + v), t), code = js.outputFiles[0].text, css = swap(fs.readFileSync('src/style.css', 'utf8'))
  const j = stamp('app.js', code), c = stamp('style.css', css); fs.writeFileSync(`${root}/${j}`, code); fs.writeFileSync(`${root}/${c}`, css)
  let html = swap(fs.readFileSync('src/index.html', 'utf8')).replace('./app.js', './' + j).replace('./style.css', './' + c)
  if (sdk) html = html.replace('</head>', `<script async id="toy-sdk" src="${SDK}"></script>\n</head>`)
  fs.writeFileSync(root + '/index.html', html); return names
}
if (process.argv[1]?.endsWith('build.mjs')) { await pack('dist/toy'); const all = fs.readdirSync('dist/toy', { recursive: true, withFileTypes: true }).filter(f => f.isFile()); console.log(all.length + ' files', (all.reduce((n, f) => n + fs.statSync(path.join(f.parentPath, f.name)).size, 0) / 1048576).toFixed(2) + ' MB') }
