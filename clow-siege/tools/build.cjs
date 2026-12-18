const path=require('node:path')
const locations=[process.cwd(),path.resolve(__dirname,'../../tiangong')]
const engine=require(require.resolve('esbuild',{paths:locations}))
engine.buildSync({entryPoints:['src/app.js'],outfile:'app.js',format:'iife',platform:'browser',target:['es2021'],charset:'utf8',bundle:true,minify:true,legalComments:'none'})
