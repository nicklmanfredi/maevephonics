const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const {tripWords,outings}=require('../src/trips.js');
const course=require('../src/course.js');
const recordings=require('../src/recordings.js');
const {lessons}=require('../src/lessons.js');

test('The six action words have letter cues, sound models and whole-word recordings',()=>{
  assert.deepEqual(tripWords,['dig','hat','sit','go','bag','up']);
  for(const trip of outings){
    assert.equal(trip.stops.length,2);
    for(const {word,ask,focus=0,slow,fast,after} of trip.stops){
      const parts=course.parts(word);
      assert.ok(recordings[word]);
      assert.ok(parts[focus]);
      assert.ok(parts.every(p=>lessons[p.key]));
      assert.equal(ask.length,2);
      assert.ok(ask[0].includes('Mommy'));
      assert.ok(ask[1].includes('Dolly'));
      assert.ok(slow&&fast&&after.toLowerCase().includes(word));
    }
  }
  assert.equal(course.parts('go')[outings[1].stops[1].focus].text,'ō');
});

function openGame(){
  const cues=[],calls=[];
  const game={
    app:{dataset:{}},course,icon:()=>'',button:()=>'',sr:()=>{},
    $:()=>({checked:false}),stepPoint:()=>()=>{},
    cardFor:parts=>parts.map(p=>p.text).join(''),
    changeScene:(name,html)=>{game.scene=name;game.html=html;},
    tripStage:{start:(...args)=>cues.push(args)},
    wordKnown:()=>true, voiceBank:{has:()=>false},
    soundPlayer:{
      play:cue=>calls.push(cue.note||cue.key),
      whole:async(word,parts,slow,point,opts)=>{
        calls.push(opts?.silent?'silent':(slow?'slow ':'fast ')+word);
        return true;
      }
    }
  };
  game.trips=vm.runInNewContext(readFileSync('src/trips.js','utf8')+'\ntrips',game);
  return {game,cues,calls};
}

test('Every trip waits for a parent, withholds the word, and lets them retry and swap roles',async()=>{
  const {game,cues,calls}=openGame(),trips=game.trips;
  trips.menu();
  trips.click({dataset:{action:'swap'}});
  assert.match(game.html,/Maeve is Dolly/);
  for(const [place,outing] of outings.entries()){
    trips.click({dataset:{place}});
    for(const {word,focus=0} of outing.stops){
      const start=calls.length;
      const check=turn=>assert.deepEqual(cues.at(-1),[word,turn]);
      check('sound');
      assert.match(game.html,/Read as Mommy/);
      trips.arrow(true);
      trips.next(); check('slow');
      assert.deepEqual(calls.slice(start),[course.parts(word)[focus].key,'silent']);
      trips.arrow(true);
      trips.next(); check('fast');
      assert.equal(calls.at(-1),'slow '+word);
      trips.next(); check('action');
      await new Promise(done=>setImmediate(done));
      assert.deepEqual(calls.slice(-2),['fast '+word,word]);
      trips.arrow(false); check('fast');
      trips.next(); check('action');
      await new Promise(done=>setImmediate(done));
      trips.next();
    }
    assert.equal(game.scene,'trips');
  }
});
