const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const course=require('../src/course');
const {pictures,lessons}=require('../src/lessons');
const recordings=require('../src/recordings');
const timing=require('../src/voicebank');

test('100 visits cover the guide’s sound order, pictured rhymes, shared words, and stories',()=>{
  assert.equal(course.rows.length,100);
  assert.equal(course.taught(100).length,44);
  assert.deepEqual(course.taught(9),['m','s','a','ē','t','r']);
  assert.deepEqual(course.lesson(10).sounds,['s','a','t']);
  for(const {number} of course.rows){
    const {parts,word,line,art,ask,sounds,rhyme,ear,fresh}=course.lesson(number);
    assert.ok(ask.endsWith('?') || ask.length>10);
    assert.ok(pictures[art]||['hide','plop','cheese','berry'].includes(art),art);
    assert.ok(pictures[rhyme[1]]&&pictures[rhyme[2]]);
    assert.notEqual(rhyme[2],rhyme[1]);
    assert.ok(line.toLowerCase().split(/[^a-z]/).includes(word),word);
    assert.ok(recordings[word] && recordings[ear.word],word);
    assert.ok(fresh.every(symbol=>sounds.includes(symbol)));
    assert.ok(sounds.every(symbol=>lessons[course.keyOf(symbol)]&&course.taught(number).includes(symbol)));
    assert.ok(parts.every(p=>lessons[p.key]),word);
    if(number>=9 && number<74){
      const known=course.taught(number).map(course.keyOf);
      assert.ok(parts.every(p=>known.includes(p.key)),word+' introduces a sound too early');
    }
    assert.equal(parts.map(p=>p.text+p.quiet).join('').normalize('NFD').replaceAll('\u0304',''),word);
  }
});

test('Review adapts to completed visits and retries, and never brings in untaught letters',()=>{
  let state=course.recordVisit(null,['s','a','t'],['t']);
  assert.ok(course.lesson(11,state).sounds.includes('t'));
  assert.equal(state.review.t.due,2);
  assert.equal(state.review.a.due,3);
  state=course.recordVisit(state,['s','a','t'],[]);
  assert.equal(state.review.s.due,6);
  assert.ok(!course.lesson(1,state).sounds.includes('t'));
});

test('A single waveform stretches with stable pitch and an intact quick ending',()=>{
  const rate=24000;
  const samples=Float32Array.from({length:rate*.68},(_,i)=>.53*Math.sin(2*Math.PI*210*i/rate));
  samples.fill(0,0,900);samples.fill(0,samples.length-990);
  const clip=timing.trim(samples,rate);
  const parts=course.parts('sat');
  const out=timing.lengthen(clip,parts).samples;
  assert.ok(out.length>clip.samples.length*1.7);
  assert.ok(out.every(n=>Number.isFinite(n)&&Math.abs(n)<1));
  assert.deepEqual(out.slice(-2200),clip.samples.slice(-2200));
  const slice=out.slice(4000,-4000);
  const crossings=slice.reduce((s,x,i)=>s+(x>0&&slice[i-1]<=0),0);
  assert.ok(Math.abs(crossings*rate/slice.length-210)<3);
  const times=timing.delays(parts,1500);
  assert.equal(times[0],times[1]);
  assert.ok(times[2]<=155);
  assert.equal(times.reduce((a,b)=>a+b),1500);
  assert.throws(()=>timing.trim(new Float32Array(rate),rate));
});

test('Every recording points to the exact original filename in Wikimedia storage',()=>{
  for(const [word,[hash]] of Object.entries(recordings)){
    const name='En-us-'+word+'.ogg';
    assert.equal(createHash('md5').update(name).digest('hex').slice(0,2),hash);
  }
});

test('A failed encoding retries, caches locally and reopens without network access',async()=>{
  const wav=readFileSync('assets/sounds/m.wav');
  const requests=[],store=new Map();
  const globals={
    atob,btoa,AbortController,setTimeout,clearTimeout,recordings,alphabet:[],
    localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},
    document:{createElement:()=>({canPlayType:()=>true})},
    fetch:async(url,options)=>{
      requests.push(url);
      assert.equal(options.credentials,'omit');
      assert.equal(options.referrerPolicy,'no-referrer');
      return {ok:url.endsWith('.mp3'),arrayBuffer:async()=>Uint8Array.from(wav).buffer};
    }
  };
  const open=()=>vm.runInNewContext(readFileSync('src/alphabet-voice.js','utf8')+'\n'+readFileSync('src/voicebank.js','utf8')+'\nvoiceBank',{...globals});
  let bank=open();
  assert.equal(requests.length,0);
  await bank.download(['sat','unsupported','sat'],()=>{});
  assert.equal(requests.length,2);
  assert.equal(requests[0],'https://upload.wikimedia.org/wikipedia/commons/d/d6/En-us-sat.ogg');
  assert.ok(requests[1].endsWith('En-us-sat.ogg/En-us-sat.ogg.mp3'));
  bank=open();
  const normal=await bank.get('sat',course.parts('sat'),false);
  const slow=await bank.get('sat',course.parts('sat'),true);
  assert.ok(slow.samples.length>normal.samples.length);
  await bank.download(['sat'],()=>{});
  assert.equal(requests.length,2);
});
