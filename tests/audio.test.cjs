const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const {readFileSync} = require('node:fs');
const {lessons} = require('../src/lessons.js');

function instrument(voices,wait=false) {
  const speech=[],buffers=[],classes=new Set();
  const elem={classList:{add:x=>classes.add(x),remove:x=>classes.delete(x),toggle:(x,on)=>on?classes.add(x):classes.delete(x)}};
  const node=()=>({connect(){},disconnect(){},start(){},stop(){}});
  const voiceEngine={
    getVoices:()=>voices, cancel(){}, speak(line){speech.push(line);if(!wait)line.onend();}
  };
  class Audio {
    sampleRate=48000;
    state='running';
    currentTime=0;
    createBuffer(c,n,rate) {
      const wave=new Float32Array(n);
      buffers.push(wave);
      return {sampleRate:rate,duration:n/rate,getChannelData:()=>wave};
    }
    createGain(){return node();}
    createBufferSource(){return node();}
  }
  const sandbox={
    alphabetVoice:{get:()=>null},
    reading:require("../src/reading.js"),
    phonemes:require("../src/phonemes.js"),
    window:{speechSynthesis:voiceEngine,AudioContext:Audio},
    document:{getElementById:()=>elem,querySelector:()=>elem,querySelectorAll:()=>[]},
    SpeechSynthesisUtterance:class {constructor(text){this.text=text;}},
    setTimeout(fn,delay){if(delay<2000)queueMicrotask(fn);}, clearTimeout(){}
  };
  const player=vm.runInNewContext(readFileSync('src/audio.js','utf8')+'\nsoundPlayer',sandbox);
  return {player,speech,buffers,classes};
}
const local={localService:true,lang:'en-US',name:'Samantha'};

test('All spoken examples and picture words use local English speech',async()=>{
  const {player,speech}=instrument([{...local,localService:false},local]);
  for(const lesson of Object.values(lessons)){
    if(!lesson.words)continue;
    for(const word of [lesson.example,...lesson.words]){
      await player.play({name:word,slow:true});
      assert.equal(speech.at(-1).text,word);
      assert.equal(speech.at(-1).voice,local);
    }
  }
});
test('No voice, muted playback and sustained sound buffers',async()=>{
  const {player,speech,buffers,classes}=instrument([{...local,localService:false}]);
  await player.play('A word',{key:'m'},{key:'s'},{key:'f'});
  assert.equal(speech.length,0);
  assert.ok(classes.has('read-along'));
  assert.equal(buffers.length,3);
  for(const wave of buffers) {
    assert.ok(wave.every(n=>Number.isFinite(n)&&Math.abs(n)<.5));
    assert.ok(wave.some(n=>n>.05));
    assert.ok(Math.abs(wave[0])<.001 && Math.abs(wave.at(-1))<.001);
  }
  player.mute(true);
  await player.play('No voice');
  assert.equal(speech.length,0);
});
test('Home or a new tap cancels all remaining lines',async()=>{
  const {player,speech}=instrument([local],true);
  const first=player.play('one','two');
  const second=player.play('three','four');
  player.stop();
  await Promise.all([first,second]);
  assert.deepEqual(speech.map(u=>u.text),['one','three']);
});

test('All 52 lessons play without a speech engine, including repeated taps',async()=>{
  const {player,buffers,speech}=instrument([]);
  player.narrate(false);
  const ids=Object.keys(lessons).filter(k=>k!=='mix');
  for (const key of ids) {
    await player.play({key},{key});
    const wave=buffers.at(-1);
    assert.ok(wave.length>2400 && wave.length<24000,key);
    assert.ok(wave.every(n=>Number.isFinite(n) && Math.abs(n)<.5),key);
    assert.equal(wave[0],0);
    assert.equal(wave.at(-1),0);
    const rms=Math.sqrt(wave.reduce((total,x)=>total+x*x,0)/wave.length);
    assert.ok(rms>.025 && rms<.16,key);
    const wav=readFileSync('assets/sounds/'+key+'.wav');
    assert.equal(wav.toString('ascii',8,12),'WAVE');
    assert.equal(wav.readUInt32LE(24),24000);
    assert.equal(wav.readUInt32LE(40),wave.length*2);
    assert.ok(wave.every((n,i)=>Math.round(n*32767)===wav.readInt16LE(44+i*2)),key);
  }
  assert.equal(buffers.length,52);
  assert.equal(speech.length,0);
});

test('Only equivalent phonemes share a waveform and stop sounds stay short',()=>{
  const {render,rate}=require('../src/phonemes.js');
  const equivalents={c:'k',softC:'s',softG:'j',endY:'longE',highY:'longI'};
  const waves=new Set();
  for (const id of Object.keys(lessons)) {
    if (id==='mix') continue;
    const wave=render(id);
    if ('bcdgkpt'.includes(id)) assert.ok(wave.length/rate<.2);
    if(equivalents[id])assert.deepEqual(wave,render(equivalents[id]));
    else waves.add(require('node:crypto').createHash('sha256').update(wave).digest('hex'));
  }
  assert.equal(waves.size,47);
});

function library(storage,fetch) {
  const sandbox={
    alphabet:[...'abcdefghijklmnopqrstuvwxyz'],fetch,
    localStorage:{getItem:key=>storage.get(key),setItem:(key,data)=>storage.set(key,data)},
    atob,btoa,AbortController,clearTimeout,setTimeout
  };
  return vm.runInNewContext(readFileSync('src/alphabet-voice.js','utf8')+'\nalphabetVoice',sandbox);
}

test('Optional voice pack only downloads on request and reopens offline',async()=>{
  const storage=new Map(), requested=[];
  const pack=library(storage,async(url,options)=>{
    assert.equal(options.credentials,'omit');
    assert.equal(options.referrerPolicy,'no-referrer');
    const file=url.split('/').at(-1);
    requested.push(file);
    const data=readFileSync('assets/sounds/'+file);
    return {ok:true,arrayBuffer:async()=>Uint8Array.from(data).buffer};
  });
  assert.equal(pack.installed,false);
  assert.equal(requested.length,0);
  await pack.download();
  assert.equal(new Set(requested).size,26);
  assert.equal(pack.active,true);
  assert.equal(pack.get('softG'),pack.get('j'));
  assert.equal(pack.get('softC'),pack.get('s'));
  assert.ok(!pack.get('ar'));
  const cached=library(storage);
  assert.equal(cached.get('x').rate,24000);
  cached.toggle();
  assert.equal(library(storage).active,false);
});

test('Missing or invalid recordings leave the offline sounds intact',async()=>{
  const storage=new Map();
  for (const ok of [true,false]) {
    const pack=library(storage,async()=>({ok,arrayBuffer:async()=>new ArrayBuffer(45)}));
    await assert.rejects(pack.download());
    assert.equal(pack.installed,false);
    assert.equal(pack.active,false);
  }
  assert.equal(storage.size,0);
});

test('The silent guide withholds sounds. The model uses one joined buffer. Leaving cancels it.',async()=>{
  const reading=require('../src/reading.js');
  const phonemes=require('../src/phonemes.js');
  const {player,speech,buffers}=instrument([local]);
  const sat=reading.units('words','sat');
  const guide=[];
  assert.equal(await player.sweep(sat,(i,delay)=>guide.push([i,delay]),true),true);
  assert.deepEqual(guide,[[0,1100],[1,1100],[2,300],[3,0]]);
  assert.equal(speech.length,0);
  assert.equal(buffers.length,0);
  const steps=[];
  await player.sweep(sat,(i,delay)=>steps.push([i,delay]));
  const joined=reading.blend(sat.map(p=>phonemes.render(p.key)),phonemes.rate);
  assert.deepEqual(buffers.at(-1),joined.samples);
  assert.deepEqual(steps.map(x=>x[0]),[0,1,2,3]);
  assert.ok(steps[2][1]<140);
  assert.ok(Math.abs(steps.reduce((s,x)=>s+x[1],0)-joined.duration)<1);
  const calls=[];
  const sweep=player.sweep(sat,i=>calls.push(i));
  player.stop();
  assert.equal(await sweep,false);
  assert.deepEqual(calls,[0]);
});
