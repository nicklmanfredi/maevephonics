const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {lessons,pictures,roundsFor,alphabet,extra,teams}=require('../src/lessons.js');
const {clips,sheetSize}=require('../src/clips.js');
const keys=[...alphabet,...extra,...teams];

test('Each lesson has a marked example and three playable picture words',()=>{
  assert.equal(alphabet.join(''),'abcdefghijklmnopqrstuvwxyz');
  assert.deepEqual(Object.keys(lessons).sort(),[...keys,'mix'].sort());
  for(const id of keys){
    const l=lessons[id];
    assert.equal(new Set(l.words).size,3);
    for (const word of [l.example,...l.words]){
      assert.equal(l.marks[word].replace(/[\[\]]/g,''),word);
      assert.match(l.marks[word],/\[[a-z]+\]/i);
      if (l.position==='first') assert.ok(l.marks[word].startsWith('['));
      if (l.position==='last') assert.ok(l.marks[word].endsWith(']'));
    }
    for(const w of l.words)assert.ok(pictures[w]?.action,w);
  }
});
test('Every sprite is contained inside its sheet',()=>{
  for(const {sheet,index} of Object.values(pictures)){
    const image=readFileSync('assets/'+sheet+'.png');
    const [width,height]=sheetSize(sheet);
    assert.equal(image.readUInt32BE(16),width);
    assert.equal(image.readUInt32BE(20),height);
    const [x,y,w,h]=clips[sheet][index];
    assert.ok(x>=0 && x+w<=width && y>=0 && y+h<=height && w>100 && h>100);
  }
});
test('All lesson paths have three distinct hats, choices on both sides and no same-sound foils',()=>{
  for(const id of [...keys,'mix'])for(let i=0;i<120;i++){
    const rounds=roundsFor(id,i%2===0,i%3===0?alphabet:[]);
    assert.equal(rounds.length,3);
    assert.equal(new Set(rounds.map(r=>r.word)).size,3);
    assert.equal(new Set(rounds.map(r=>r.correct)).size,2);
    for(const {word,key,choices,correct,hat} of rounds){
      const other=choices[1-correct];
      assert.ok(pictures[hat]);
      assert.ok(lessons[key].words.includes(word));
      assert.equal(choices[correct],id==='mix'?key:word);
      assert.notEqual(choices[0],choices[1]);
      if(id==='mix'){
        assert.ok(alphabet.includes(other));
        assert.ok(!['ck','kc','gj','jg','cs','sc'].includes(key+other));
      }else{
        assert.ok(!lessons[id].words.includes(other));
        assert.ok(pictures[other]);
        if (alphabet.includes(id) && id!=='x')assert.notEqual(other[0],id);
        if (id==='x')assert.ok(!other.endsWith('x'));
        if (id==='sh')assert.ok(!other.includes('sh'));
        if (id==='softG')assert.ok(!other.startsWith('j'));
        if (id==='softC')assert.ok(!other.startsWith('s'));
        if (id==='k')assert.ok(!other.startsWith('c'));
      }
    }
  }
});
test('Maeve’s first game is predictable while toy positions can vary',()=>{
  const rounds=roundsFor('m',true);
  assert.deepEqual(rounds.map(r=>r.word),['moon','mouse','mitten']);
  assert.equal(rounds[0].hat,'duck');
});
test('The standalone file contains all of its assets',()=>{
  const html=readFileSync('Maeve.html','utf8');
  // Outbound attribution links are allowed. All code and graphics stay local.
  const assets=html.replace(/<a target="_blank" rel="noreferrer" href="https:\/\/(?:creativecommons\.org|commons\.wikimedia\.org)\//g,'');
  assert.equal(assets.match(/\.\.\/assets|<script src=|(?:href=|src=|url\()[\x22\x27]?https?:\/\//)?.[0],undefined);
  assert.equal(html.match(/data:image\/png;base64,/g).length,19);
});
