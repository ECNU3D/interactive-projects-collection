import {bill,presets,BONUS} from './gear.js'
import {can} from './toy.js'
// Challenge list: full summit and return, lowest total bill first. Local always,
// the Toy platform list when the game runs there.
const key='everest-board-1',CAP=1000000
export function local(){try{return JSON.parse(localStorage.getItem(key))||[]}catch{return []}}
export function record(r){
 const list=local();const entry={...r,at:new Date().toISOString().slice(0,10)};list.push(entry);list.sort((a,b)=>a.spent-b.spent||a.days-b.days)
 try{localStorage.setItem(key,JSON.stringify(list.slice(0,40)))}catch{}
 return list.filter(e=>e.side===r.side).indexOf(entry)+1
}
// The platform keeps the highest score, so a smaller bill must give a larger number.
export async function submit(r){
 const api=await can('submitScore');if(!api)return ''
 try{await api.submitScore({board:r.side==='S'?1:2,score:Math.round(CAP-r.spent)});return '成绩已经提交到在线挑战榜。'}
 catch(e){return e?.type==='not_logged_in'?'登录哔哩哔哩以后，成绩才能进入在线挑战榜。':e?.type==='user_denied'?'没有授权，成绩只保存在本机。':'在线挑战榜暂时提交不了，成绩已经保存在本机。'}
}
export const par=side=>Object.values(presets).map(p=>({name:p.name,spent:bill({side,...p})+p.crew.length*BONUS})).sort((a,b)=>a.spent-b.spent)
// Kept for a while: opening the list again must not ask the platform again.
const seen={}
export async function online(side){
 const old=seen[side];if(old&&Date.now()-old.at<60000)return old.list
 const api=await can('getRankList');if(!api)return null
 try{
  const list=await api.getRankList({board:side==='S'?1:2,limit:20})
  const out=Array.isArray(list)?list.map(e=>({name:String(e.nickname||'匿名').slice(0,16),spent:CAP-e.score,rank:e.rank})):null
  seen[side]={at:Date.now(),list:out};return out
 }catch{return null}
}
export const forget=side=>{delete seen[side]}
