'use strict';

// An ordinary lowercase spelling, with a macron for a long vowel. An
// asterisk attaches a small, silent letter to the preceding sound button.
const reading = (() => {
  const long = {ā:'longA',ē:'longE',ī:'longI',ō:'longO',ū:'longU'};
  const quick = new Set(['b','c','d','g','j','k','p','t','ch','qu','x']);
  const letters = ['m','s','a','ē','t','r','d','i','f','n','o','u','l','h','b',
    'c','e','g','j','k','p','qu','v','w','x','y','z','ā','ī','ō','ū','sh','ch','th','ng'];
  const words = {
    am:    ['am', 'dance', 'I am a ballerina! Can you twirl?'],
    me:    ['mē', 'look', 'Can you see me? Make binoculars!'],
    sat:   ['sat', 'sit', 'Plop! Mimi sat. Can you sit too?'],
    see:   ['sē*e', 'look', 'I see a princess! What do you see?'],
    at:    ['at', 'look', 'Point at the castle!'],
    eat:   ['ē*at', 'eat', 'Time to eat! Crunch with me!'],
    ram:   ['ram', 'dance', 'Make two curly horns!'],
    rat:   ['rat', 'look', 'Wiggle your little rat nose!'],
    sam:   ['sam', 'look', 'Where is Sam? Call out his name!'],
    mad:   ['mad', 'sit', 'Show me your mad face!'],
    sad:   ['sad', 'sit', 'Can you cheer Mimi up?'],
    mat:   ['mat', 'sit', 'Sit on an invisible mat!'],
    it:    ['it', 'dance', 'Tag! You’re it!'],
    in:    ['in', 'sit', 'Curl up in a little ball!'],
    sit:   ['sit', 'sit', 'Sit down like Mimi!'],
    if:    ['if', 'dance', 'Clap if you like pink!'],
    fit:   ['fit', 'sit', 'Can you fit under my arms?'],
    fin:   ['fin', 'dance', 'Make a fin and swim!'],
    fan:   ['fan', 'dance', 'Fan your face with your hand!'],
    run:   ['run', 'dance', 'Run on the spot with me!'],
    sun:   ['sun', 'look', 'Reach up to the sun!'],
    mom:   ['mom', 'eat', 'Save a cookie for Mom!'],
    cat:   ['cat', 'sit', 'Purr like a cat!'],
    dog:   ['dog', 'sit', 'Sit and wag your tail!'],
    map:   ['map', 'look', 'Look for hidden treasure!'],
    pig:   ['pig', 'eat', 'Oink like a little pig!'],
    red:   ['red', 'look', 'Can you find something red?'],
    hop:   ['hop', 'dance', 'Hop like a bunny!'],
    log:   ['log', 'sit', 'Pretend to sit on a log!'],
    nap:   ['nap', 'sit', 'Let me hear a silly snore!']
  };
  const defaults = {letters:['m','s','a'], words:['am','me','sat']};
  const choices = {letters,words:Object.keys(words)};
  const poses=['sit','look','dance','eat'];
  function units(mode,id) {
    const groups=mode==='words' ? words[id][0].match(/.([*].)?/gu) : [id];
    return groups.map(group=>{
      const [text,quiet='']=group.split('*');
      return {text,quiet,key:long[text] || (text==='qu'?'q':text),quick:quick.has(text)};
    });
  }
  function deck(mode,picks,visit=0) {
    return picks.map((id,i)=>{
      const parts=units(mode,id);
      if (mode==='words') {
        const [,pose,line]=words[id];
        return {id,parts,pose,line,word:id==='sam'?'Sam':id};
      }
      const key=parts[0].key;
      const pose=poses[(visit+i)%poses.length];
      const line={sit:'Plop! Sit with me!', look:'Make binoculars!',dance:'Twirl with me!',eat:'Take a pretend bite!'}[pose];
      return {id,parts,pose,line,key};
    });
  }
  function validPicks(mode,values) {
    return Array.isArray(values) && values.length>0 && values.length<=3 &&
      new Set(values).size===values.length && values.every(x=>choices[mode].includes(x));
  }

  // Remove the isolated clips' safety padding and join neighboring sounds
  // in one buffer. Keep quick releases intact. Offsets drive the star.
  function blend(clips,rate) {
    const ms=frames=>frames*1000/rate;
    const frames=time=>Math.round(time*rate/1000);
    const tracks=clips.map(samples=>{
      let start=0,end=samples.length;
      while (start<end && Math.abs(samples[start])<.002) start++;
      while (end>start && Math.abs(samples[end-1])<.002) end--;
      return samples.subarray(Math.max(start-frames(2),0),Math.min(samples.length,end+frames(2)));
    });
    const offsets=[];
    let length=0;
    const spans=tracks.map((wave,i)=>{
      const overlap=i===0?0:Math.min(frames(43),Math.floor(Math.min(wave.length,tracks[i-1].length)*.21));
      length-=overlap;
      const offset=length;
      offsets.push(ms(offset+overlap*.5));
      length+=wave.length;
      return {offset,overlap};
    });
    const samples=new Float32Array(length);
    tracks.forEach((wave,i)=>{
      const {offset,overlap}=spans[i];
      for(let j=0;j<wave.length;j++){
        const angle=j<overlap ? (j+1)/overlap*Math.PI/2 : Math.PI/2;
        samples[offset+j]=j<overlap ? samples[offset+j]*Math.cos(angle)+wave[j]*Math.sin(angle) : wave[j];
      }
    });
    return {samples,offsets,duration:ms(length)};
  }
  return {choices,defaults,units,deck,validPicks,blend};
})();
if(typeof module!=='undefined') module.exports=reading;
