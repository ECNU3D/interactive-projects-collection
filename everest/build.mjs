import {build} from 'esbuild'
import fs from 'node:fs'
import crypto from 'node:crypto'
import {credits} from './tools/credits.mjs'
const root='dist/'
fs.mkdirSync(root,{recursive:true})
const result=await build({entryPoints:['src/main.js'],bundle:true,minify:true,write:false,target:'es2020',loader:{'.glb':'binary','.bin':'binary','.jpg':'dataurl','.jpeg':'dataurl','.webp':'dataurl'}})
let html=fs.readFileSync('src/index.html','utf8')
for (const [ext,data] of [['js',result.outputFiles[0].contents],['css',fs.readFileSync('src/game.css')]]){
 let hash=crypto.createHash('sha256').update(data).digest('hex').slice(0,10)
 let name='game-'+hash+'.'+ext
 fs.writeFileSync(root+name,data)
 html=html.replace('game.'+ext,name)
}
fs.writeFileSync(root+'index.html',html)
fs.mkdirSync(root+'voice',{recursive:true})
for(const f of fs.readdirSync('assets/voice'))if(f.endsWith('.mp3'))fs.copyFileSync('assets/voice/'+f,root+'voice/'+f)
fs.writeFileSync(root+'credits.html',credits())
for(const file of fs.readdirSync(root)) if(/^game-[a-f0-9]{10}\.(js|css)$/.test(file)&&!html.includes(file)) fs.unlinkSync(root+file)
console.log('Built',result.outputFiles[0].contents.length,'bytes')
