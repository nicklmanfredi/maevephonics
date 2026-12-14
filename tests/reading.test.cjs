const {test} = require('node:test');
const assert = require('node:assert/strict');
const reading = require('../src/reading.js');
const phonemes = require('../src/phonemes.js');
const {alphabet,lessons} = require('../src/lessons.js');

test('First reading turns use am, marked me and sat with a quick t',()=>{
  const [am,me,sat]=reading.deck('words',reading.defaults.words);
  assert.deepEqual([am.word,me.word,sat.word],['am','me','sat']);
  assert.deepEqual(am.parts.map(p=>p.key),['a','m']);
  assert.deepEqual(me.parts.map(p=>p.key),['m','longE']);
  assert.equal(me.parts[1].text,'ē');
  assert.deepEqual(sat.parts.map(p=>p.quick),[false,false,true]);
  assert.equal(sat.pose,'sit');
  for(const id of ['see','eat']){
    const parts=reading.units('words',id);
    assert.equal(parts.length,2);
    const long=parts.find(p=>p.text==='ē');
    assert.equal(long.key,'longE');
    assert.equal(long.quiet,id==='eat'?'a':'e');
  }
});

test('Every letter and word has working sounds, matching spelling, and an activity',()=>{
  const singles=reading.deck('letters',reading.choices.letters);
  const letters=singles.map(item=>item.key);
  assert.ok(alphabet.every(id=>letters.includes(id)));
  for (const mode of Object.keys(reading.choices)) {
    const items=reading.deck(mode,reading.choices[mode]);
    assert.equal(new Set(items.map(item=>item.id)).size,items.length);
    for(const {id,parts,word,pose,line} of items) {
      assert.ok(['sit','dance','look','eat'].includes(pose) && line.length);
      if(word){
        assert.ok([2,3].includes(word.length));
        assert.equal(word.toLowerCase(),id);
        const print=parts.map(p=>p.text+p.quiet).join('');
        assert.equal(print.normalize('NFD').replaceAll('\u0304',''),id);
      }else assert.equal(parts.length,1);
      assert.ok(parts.every(p=>lessons[p.key]));
      const clips=parts.map(p=>phonemes.render(p.key));
      const {samples,offsets,duration}=reading.blend(clips,phonemes.rate);
      assert.ok(samples.every(s=>Number.isFinite(s)&&Math.abs(s)<1),id);
      assert.equal(offsets[0],0);
      assert.equal(offsets.length,parts.length);
      for(const [i,t] of offsets.entries()) {
        const end=offsets[i+1]??duration;
        assert.ok(t<end);
        const segment=samples.slice(t*phonemes.rate/1000,end*phonemes.rate/1000);
        assert.ok(segment.some(s=>Math.abs(s)>.05),id);
        if(i>0){
          const k=Math.round(t*phonemes.rate/1000);
          assert.ok(samples.slice(k-240,k+240).some(s=>Math.abs(s)>.002),id+' join');
        }
      }
    }
  }
});

test('Parent picks are one to three valid, unique cards in the chosen order',()=>{
  for(const picks of [null,{},[],['am','am'],['unknown'],['am','me','sat','it']]){
    assert.ok(!reading.validPicks('words',picks));
  }
  assert.ok(reading.validPicks('letters',['m']));
  assert.ok(!reading.validPicks('letters',['am']));
  assert.ok(reading.validPicks('words',['me','am']));
  assert.deepEqual(reading.deck('words',['me','am']).map(x=>x.word),['me','am']);
});
