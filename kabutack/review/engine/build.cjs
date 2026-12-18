// Build once. The resulting classic script also works in a file:// page.
const path = require('node:path');
const fs = require('node:fs');
const roots = [__dirname, path.resolve(__dirname, '../../../tiangong')];
const esbuild = require(require.resolve('esbuild', { paths: roots }));
const three = path.resolve(require.resolve('three', { paths: roots }), '../..');
fs.copyFileSync(path.join(three, 'LICENSE'), path.join(__dirname, 'THREE-LICENSE.txt'));
esbuild.buildSync({
  absWorkingDir: __dirname, entryPoints: ['viewer.js'], outfile: 'preview.js',
  format: 'iife', bundle: true, platform: 'browser', target: 'es2020',
  minify: true, legalComments: 'inline', nodePaths: [path.dirname(three)],
  banner: {js: '/* Bundled with Three.js. See THREE-LICENSE.txt. Source: viewer.js */'}
});
