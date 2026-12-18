// Permanent feats include events that cannot be reconstructed from old saves.
// All other goals also run on import so earlier games receive their medals.
import {starCount} from './season/story.js';
export const medals=[
 ['clock','初次相遇','完成第 1 集',s=>s.story.length,1],
 ['spring','星光启程','完成第一章',s=>s.story.length,13],
 ['summer','盛夏约定','完成第二章',s=>s.story.length,26],
 ['autumn','并肩作战','完成第三章',s=>s.story.length,39],
 ['zodiac','星座收藏家','找齐 13 颗剧情和平星',s=>starCount(s.story.length),13],
 ['snow','友情万岁','通关全部 52 集',s=>s.story.length,52],
 ['mind','独立破局','不看提示通关 5 个不同剧集',s=>s.unassisted.length,5],
 ['shards','寻星王','找齐商店街的 3 枚碎片',s=>s.shards.filter(Boolean).length,3],
 ['swap','最佳搭档','在商店街切换一次伙伴'],
 ['transform','超级登场','亲自完成一次超级变身'],
 ['pass','漂亮传球','在争夺赛持星时传给队友'],
 ['cup','首胜','赢得一场 2V2 争夺赛',s=>s.wins,1],
 ['league','三冠王','累计赢得 3 场 2V2 比赛',s=>s.wins,3],
 ['roof','城市之光','点亮全部三关天台星灯',s=>s.puzzle.best.filter(Boolean).length,3],
 ['optic','光路大师','三关都以最少步数过关',s=>s.puzzle.best.filter((v,i)=>v===[2,4,8][i]).length,3],
 ['reel','镜头之外','发现第一盒隐藏胶片',s=>s.films.length,1],
 ['town','街角摄影师','找齐商店街的 5 盒胶片',s=>s.films.filter(i=>i<5).length,5],
 ['lens','眼尖的观众','找齐小游戏中的 8 盒胶片',s=>s.films.filter(i=>i>=5).length,8],
 ['cast','全员到齐','收齐 13 盒胶片，解锁全家福',s=>s.films.length,13],
 ['all','和平星传奇','获得其余 19 项成就',s=>s.badges.length,19]
];
export const collectionSave=()=>({badges:[],films:[],unassisted:[]});
export function readCollection(save,data){
 const clean=(key,valid)=>Array.isArray(data[key])?[...new Set(data[key].filter(valid))]:[];
 save.badges=clean('badges',id=>medals.some(([key])=>key===id));
 save.films=clean('films',id=>Number.isInteger(id)&&id>=0&&id<13);
 save.unassisted=clean('unassisted',n=>Number.isInteger(n)&&n>=1&&n<=save.story.length);
}
export function award(save,event){
 const gained=[];
 for(const [id,name,,score,max] of medals){
   if(!save.badges.includes(id)&&(score?score(save)>=max:event===id)){
     save.badges.push(id);gained.push(name);
   }
 }
 return gained;
}
