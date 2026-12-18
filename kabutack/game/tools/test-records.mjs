import assert from 'node:assert/strict';
import {controllers,preferences} from '../src/devices.js';
import {readLeague,options,settle} from '../src/league.js';
import {highlights} from '../src/highlights.js';

const corrupted=readLeague({mode:'toString',level:'__proto__',tactic:42,cups:-1,stage:44,
  records:{'classic-easy':{played:3,wins:52,best:NaN,streak:-4}}});
assert.deepEqual(options(corrupted,'cup'),{mode:'classic',level:'easy',cup:true,versus:false,tactic:'balance'});
assert.deepEqual(corrupted.records['classic-easy'],{played:3,wins:3,best:0,streak:0});
assert.deepEqual(preferences({music:2,effects:-1,quality:'max',shake:'false',sky:0}),
  {music:1,effects:0,quality:'auto',shake:'system',view:'follow',sky:'day',seal:'on'});

const book=readLeague();
const play=(format,winner=0,time=20,score=[3,1])=>{
  const spec=options(book,format);
  return settle(book,{...spec,winner,time,score},spec.cup);
};
assert.equal(play('solo').best,20000);
assert.equal(play('solo',0,26).improved,false);
assert.equal(play('solo',0,12.736).best,12736);
assert.equal(play('solo',1).streak,0);
assert.equal(play('cup').stage,0);
assert.equal(play('cup',1).stage,1);
assert.equal(options(book,'cup').mode,'relay');
assert.equal(play('cup').stage,1);
assert.equal(options(book,'cup').mode,'rush');
assert.equal(play('cup',0,60,[7,4]).champion,true);
assert.equal(book.cups,1);assert.equal(book.stage,0);
book.mode='rush';book.level='hard';
assert.equal(play('solo',0,60,[6,2]).best,7);
const before=structuredClone(book);
play('versus');assert.deepEqual(before,book);
assert.deepEqual(readLeague(JSON.parse(JSON.stringify(book))),book);

const record=highlights();
const match={players:[{x:0,y:0,z:0,yaw:0}],score:[0,0],star:{x:0},claw:{},time:0};
for(let i=0;i<500;i++){
  match.time+=1/60;
  match.players[0].x+=.1;
  record.capture(match);
}
match.score[0]=1;
record.capture(match,0);
const clip=record.play(0);
assert.ok(clip.frames.length<140 && clip.frames.length>130);
match.score[0]=2;match.players[0].x=100;
const {frame}=record.advance(.25);
assert.ok(frame.players[0].x<50);assert.deepEqual(frame.score,[0,0]);
const end=record.advance(8);
assert.deepEqual(end.frame.score,[1,0]);assert.equal(end.done,true);
assert.equal(record.play(0),clip);assert.equal(record.advance(0).progress,0);

const events=[],pads=controllers(code=>events.push(code));
const pad=index=>({index,mapping:'standard',connected:true,axes:[.18,0],
  buttons:Array.from({length:16},()=>({pressed:false}))});
let gamepads=[pad(0)];
Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>gamepads});
gamepads[0].buttons[0].pressed=true;
pads.poll(false,false);pads.poll(false,false);
assert.deepEqual(events,['Space']);assert.equal(pads.axes[0].x,0);
gamepads[0].axes=[-.7,.94];gamepads[0].buttons[2].pressed=true;
pads.poll(true,false);
assert.deepEqual(pads.axes[1],{x:-.7,z:.94});assert.equal(events.at(-1),'KeyK');
gamepads.push(pad(1));gamepads[1].buttons[4].pressed=true;
pads.poll(true,false);
assert.equal(events.at(-1),'KeyI');assert.equal(pads.axes[0].x,-.7);
gamepads=[];pads.poll(true,false);
assert.deepEqual(pads.axes,[{x:0,z:0},{x:0,z:0}]);
console.log('PASS competition records, invalid saves, independent highlights and simulated gamepad mapping');
