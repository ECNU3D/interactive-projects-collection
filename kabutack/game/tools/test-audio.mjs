// Exercise the score at high speed, then measure actual Web Audio output in
// a temporary browser. No build, audio device, network, or saved game needed.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {arenaMusic} from '../src/arenaMusic.js';

for(const mode of ['classic','rush','relay']){
  const match={mode,score:[0,0],star:{owner:-1},remaining:60};
  const count=[];
  const voice=(time,type,freq,...params)=>{
    assert.ok(freq>0&&freq<24000&&[time,...params].every(Number.isFinite));
    count[count.length-1]++;
  };
  const score=arenaMusic(voice,voice);
  const duration=[];
  for(let section=0;section<3;section++){
    count.push(0);
    match.score=[section?2:0,section===2?2:0];
    match.remaining=[60,15,5][section];
    let t=0;
    for(let beat=0;beat<32*8;beat++){
      match.star.owner=beat%5-1;
      match.relayReady=beat%4>1;
      t+=score.play(t,beat,match,false);
    }
    duration.push(t);
  }
  assert.ok(duration[0]>duration[1]&&duration[1]>duration[2]);
  assert.ok(count[0]<count[1]&&count[1]<count[2]);
  assert.ok(count[2]<32*8*12,'voice budget exceeded');
  console.log(mode,'32 bars in seconds',duration.map(Math.round),'voices',count);
}

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright',{paths:[import.meta.dirname,import.meta.dirname+'/../../../tiangong']}));
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
  const page=await browser.newPage({hasTouch:true,isMobile:true});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  const files={
    '/':'<button id="begin">Start</button>',
    '/sound.js':readFileSync(new URL('../src/sound.js',import.meta.url)),
    '/arenaMusic.js':readFileSync(new URL('../src/arenaMusic.js',import.meta.url))
  };
  await page.route('**/*',route=>{
    const path=new URL(route.request().url()).pathname;
    return files[path]?route.fulfill({body:files[path],contentType:path==='/'?'text/html':'text/javascript'}):route.abort();
  });
  await page.goto('http://localhost/');
  const embedded={};
  for(const id of ['B01','B02'])for(const stem of ['bgm','foley']){
    const path='assets/sound/'+id+'-'+stem+'.m4a';
    embedded[path]='data:audio/mp4;base64,'+readFileSync(new URL('../'+path,import.meta.url),'base64');
  }
  await page.evaluate(async data=>{
    window.peaceFiles=data;
    window.decoded=0;
    window.AudioContext=class extends AudioContext{
      createDynamicsCompressor(){
        window.context=this;
        window.meter=this.createAnalyser();
        meter.fftSize=2048;
        const node=super.createDynamicsCompressor();
        node.connect(meter);
        return node;
      }
      async decodeAudioData(bytes){
        const buffer=await super.decodeAudioData(bytes);decoded++;return buffer;
      }
    };
    const {createSound}=await import('/sound.js');
    window.s=createSound();
    s.setVolumes(.78,0);
    document.querySelector('button').addEventListener('pointerdown',s.unlock);
    window.peak=()=>{
      const data=new Float32Array(meter.fftSize);
      meter.getFloatTimeDomainData(data);
      return Math.max(...data.map(Math.abs));
    };
  },embedded);
  await page.tap('#begin');
  const audible=()=>page.waitForFunction(()=>peak()>.002,null,{timeout:2400});
  const silent=async()=>{
    await page.waitForTimeout(210);
    assert.ok(await page.evaluate(()=>peak()<.00001));
  };
  await audible();
  await page.evaluate(()=>s.setVolumes(0,0));
  await silent();
  await page.evaluate(()=>{s.play('heavyHit');s.play('win')});
  await silent();
  await page.evaluate(()=>s.setVolumes(0,.88));
  await page.waitForTimeout(85);
  await page.evaluate(()=>s.play('guard'));
  await audible();
  await page.evaluate(()=>{s.setVolumes(.78,.88);s.pause(true)});
  await page.waitForFunction(()=>context.state==='suspended');
  await page.evaluate(()=>s.pause(false));
  await page.waitForFunction(()=>context.state==='running');
  await page.evaluate(()=>{
    window.match={mode:'relay',star:{owner:0},score:[1,2],winner:-1,relayReady:true};
    s.setMode('match');s.setMatch(match);s.play('count');
  });
  await audible();
  await page.evaluate(()=>{s.play('go');s.setVolumes(.78,0)});
  await page.waitForTimeout(210);await audible();
  await page.evaluate(()=>s.mute(true));await silent();
  await page.evaluate(()=>s.mute(false));await audible();
  for(const id of ['B01','B02']){
    await page.evaluate(id=>{s.setVolumes(0,.88);s.transform(id,3)},id);
    await page.waitForFunction(n=>decoded===n,id==='B01'?2:4,{timeout:4000});
    await page.waitForTimeout(160);await audible();
    await page.evaluate(()=>s.setVolumes(0,0));await silent();
    await page.evaluate(()=>s.setVolumes(.78,0));await audible();
    await page.evaluate(()=>s.endTransform());
  }
  await page.evaluate(()=>{
    s.setVolumes(.78,.88);
    for(const key of ['link','tactic','needPass','timeout','overtime','score','replay'])s.play(key);
    match.winner=0;s.play('win');
    s.setMode('puzzle');s.play('song4');s.play('puzzleWin');
    s.setMode('town');s.dispose();
  });
  await page.waitForFunction(()=>context.state==='closed');
  assert.deepEqual(errors,[]);
  console.log('Chrome Web Audio output, touch, volume buses, pause, transforms, cues and disposal OK');
}finally{
  await browser.close();
}
