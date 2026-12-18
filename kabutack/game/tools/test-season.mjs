import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {games} from '../src/season/index.js';
import {stories,stars,starCount,cast,robotId} from '../src/season/story.js';
import early from './season/early.js';
import middle from './season/middle.js';
import late from './season/late.js';
import finals from './season/finals.js';
const routes={...early,...middle,...late,...finals};
assert.equal(stories.length,52);
assert.equal(Object.keys(games).length,52);
assert.equal(new Set(Object.values(games).map(g=>g.name)).size,52);
assert.equal(starCount(52),13);
assert.equal(new Set(Object.values(stars)).size,13);
assert.equal(starCount(41),9);
assert.equal(starCount(50),12);
assert.equal(Object.keys(cast).length,20);
const checkRobot=key=>assert(cast[robotId(key)]&&existsSync(new URL('../assets/actors/'+robotId(key)+'.js',import.meta.url)),key);
for(const id of Object.keys(cast))checkRobot(id);
const motions=new Set('idle run jump kick throw punch brace clap cheer wave point nod dance swing bend reach hit skate'.split(' '));
const drawNothing=()=>{};
const ctx=new Proxy({measureText:s=>({width:String(s).length*20})},{get:(obj,key)=>obj[key]??drawNothing});
async function tryEpisode(n,fps){
  const definition=games[n];
  let time=0,won=false,steps=0,actions=0;
  const g=new Proxy({ctx,win(){won=true},robot(key,x,y,h,flip,motion){
    checkRobot(key);assert([x,y,h].every(Number.isFinite)&&h>0);
    if(motion)assert(motions.has(motion),motion);
  },control:checkRobot,act(key,motion,duration=.62){
    if(key)checkRobot(key);
    assert(motions.has(motion)&&duration>0,n+' '+motion);
    actions++;
  },overlay:draw=>draw()},{get:(o,k)=>o[k]??drawNothing});
  const play=definition.create(g);
  const advance=t=>{
    assert(Number.isFinite(t)&&t<200);
    while(time<t&&!won){
      time+=1/fps;play.draw(time,1/fps);
    }
  };
  const a={
    tap(x,y){
      assert(0<=x&&x<=960&&0<=y&&y<=540);
      if(won)return;
      steps++;
      play.tap(x,y);if(!won)play.up?.(x,y);
      advance(time+.045);
    },
    wait:ms=>advance(time+ms/1000),at:advance,time:()=>time,done:()=>won
  };
  play.draw(0,0);await routes[n](a);advance(time+2);
  assert(won,'mission '+n+' '+definition.name+' not won at '+fps+'Hz');
  assert(actions>0,'No character responses in episode '+n);
  return steps;
}
for(const fps of [20,60]){
  let taps=0;
  for(const s of stories){
    const game=games[s.no];
    assert(game?.name&&game.rule&&game.hint&&s.title&&s.before&&s.after);
    checkRobot(s.lead);checkRobot(s.partner);
    taps+=await tryEpisode(s.no,fps);
  }
  console.log('PASS',fps+'Hz','52 different games, 13 stars,',taps,'player actions');
}

import {collectionSave,award,readCollection,medals} from '../src/medals.js';
import {episodeFilm} from '../src/season/hiddenFilm.js';
assert.equal(new Set(episodeFilm.map(f=>f.no)).size,8);
for(let i=0;i<4;i++)assert.equal(episodeFilm.filter(f=>Math.floor((f.no-1)/13)===i).length,2);
const fresh=()=>({...collectionSave(),shards:[false,false,false],story:[],puzzle:{best:[0,0,0]},wins:0});
const legacy=fresh();
assert.deepEqual(award(legacy),[]);
legacy.wins=3;legacy.shards.fill(true);legacy.puzzle.best=[2,4,8];
legacy.story=stories.map(()=>1000);
award(legacy);
assert.equal(legacy.badges.length,11);
assert.deepEqual(award(legacy),[]);
assert.equal(new Set(medals.map(m=>m[0])).size,20);
for(const e of ['pass','swap','transform']){
 assert.equal(award(legacy,e).length,1);
 assert.equal(award(legacy,e).length,0);
}
legacy.unassisted=[1,2,3,4,8];
legacy.films=Array.from({length:13},(_,i)=>i);
award(legacy);
assert.equal(legacy.badges.length,20);
const migrated=fresh();
readCollection(migrated,{badges:['cup','cup','bogus'],films:[-1,0,2,2,12,13,'5'],unassisted:[1,'2']});
assert.deepEqual(migrated.badges,['cup']);assert.deepEqual(migrated.films,[0,2,12]);
assert.deepEqual(migrated.unassisted,[]);
assert.deepEqual(fresh().films,[]);
console.log('PASS unique medals, retroactive rewards, 8 hidden episode reels and collection reset');

