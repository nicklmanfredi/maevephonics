'use strict';

// Each question has two readings. The adult plays Dolly first and can swap
// to Mommy. Wait for a spoken attempt (or a shared turn) on every card.
const outings = [
  {name:'Beach', stops:[
    {word:'dig', ask:['Mommy, there’s treasure under the sand!', 'Dolly, let’s find the buried treasure!'],
      slow:'Let’s whisper it so the crabs can’t hear.', fast:'Tell the shovel what to do!',
      after:'Dig, dig, dig! We found a treasure box!'},
    {word:'hat', ask:['Mommy, what’s hiding in our box?', 'Dolly, what’s hiding in our box?'],
      slow:'Knock, knock. Let’s read the clue.', fast:'What’s in there?',
      after:'It’s a hat! Let’s try it on. Does it fit?'}
  ]},
  {name:'Greenport Carousel', stops:[
    {word:'sit', ask:['Mommy, help me get on the pony!', 'Dolly, let’s get you on that pony!'],
      slow:'The pony likes a nice slow voice.', fast:'What do we do on a pony?',
      after:'Sit on the pony! Hold on tight!'},
    {word:'go', focus:1, ask:['Mommy, can you start the ride?', 'Dolly, can you make the pony move?'],
      slow:'Tell the pony, as slowly as a snail.', fast:'Now call it out!',
      after:'Round and round we go! Reach for the gold ring!'}
  ]},
  {name:'Airport', stops:[
    {word:'bag', ask:['Mommy, where can Bunny ride?', 'Dolly, where can we tuck Bunny in?'],
      slow:'Bunny’s sleepy. Let’s say it softly.', fast:'Where should Bunny hop?',
      after:'Snug in the bag! Give Bunny a little pat.'},
    {word:'up', ask:['Mommy, help our plane take off!', 'Dolly, which way should we fly?'],
      slow:'Let’s stretch our wings and our sounds.', fast:'Which way do we fly?',
      after:'Up in the clouds! Can you wave to the birds?'}
  ]}
];
const tripWords=outings.flatMap(trip=>trip.stops.map(stop=>stop.word));
const inTrips=()=>scene==='trips'||scene==='outing';
const trips=(()=>{
  let destination=0, stop=0, turn=0, swap=0;
  const phases=['sound','slow','fast','action'];
  const currentStop=()=>outings[destination].stops[stop];
  const adult=()=>swap?'Mommy':'Dolly';
  const child=()=>swap?'Dolly':'Mommy';
  const parts=()=>{
    const {word,focus=0}=currentStop(), all=course.parts(word);
    return turn===0?[all[focus]]:all;
  };
  let getting=false, attempted=false;
  const voiceCount=()=>tripWords.filter(w=>wordKnown(w,false)).length;
  function updateVoices(){
    const control=$('tripVoices'), count=voiceCount();
    if(!control)return;
    const ready=count===tripWords.length;
    control.disabled=getting||ready;
    const label=ready?'Words ready':getting?'Getting words…':attempted?'Retry voices':'Get voices';
    control.innerHTML=icon(ready?'check':'speaker')+label;
    $('tripHelp').textContent=attempted&&!getting&&!ready
      ?count+' of 6 ready. Say missing words together.':'Maeve points. You click a trip.';
  }
  async function getVoices(){
    if(getting)return;
    getting=attempted=true;
    updateVoices();
    try{await voiceBank.download(tripWords,updateVoices);}
    finally{getting=false;updateVoices();}
  }
  function menu(){
    const cards=outings.map(({name,stops},i)=>
      `<button type="button" class="postcard" data-place="${i}" aria-pressed="${destination===i}">
        <canvas width="540" height="404" aria-hidden="true"></canvas>
        <span>${name}</span><small>${stops.map(s=>course.parts(s.word).map(p=>p.text).join('')).join(' · ')}</small>
      </button>`).join('');
    changeScene('trips',`<canvas class="outing-art" aria-hidden="true"></canvas>
      <div class="trip-chooser">
        <h2>Where to, ${child()}?</h2>
        <div class="roles">Maeve is ${child()}. You’re ${adult()}. <button type="button" data-action="swap">Swap roles</button></div>
        <div class="places">${cards}</div>
        <div class="choose-help"><span id="tripHelp" role="status"></span>
          <button type="button" class="pearl" data-action="voices" id="tripVoices"
            title="Get the six spoken words from Wikimedia Commons"></button></div>
      </div>`);
    updateVoices();
    sr(`Maeve is ${child()}. You’re ${adult()}. Choose a trip with the arrow keys, then press Space.`);
    tripStage.start('menu');
  }
  function select(i){
    destination=i;
    stop=turn=0;
    show();
  }
  function show(){
    const {word,ask,slow,fast,after}=currentStop();
    const phase=phases[turn], action=phase==='action';
    const line=[ask[swap],slow,fast,after][turn];
    const title=['What sound?','Say it slowly','Say it fast!'][turn];
    const soundCue=word==='go'?'A bar means a long vowel.':parts()[0].quick?'One quick sound.':'Hold the sound.';
    const help=[soundCue, 'Keep the sounds touching.', 'Say the whole word.'][turn];
    const last=stop===outings[destination].stops.length-1;
    const back=`<button type="button" class="pearl round go-back" aria-label="Previous turn" data-action="back">${icon('arrow')}</button>`;
    const model=turn===0||wordKnown(word,turn===1)||$('computerBackup').checked;
    const panel=action?
      `<div class="trip-finale">
        ${back}<button type="button" class="pearl again-trip" data-action="again">${icon('play')}Again</button>
        <strong>${word}</strong>${button(last?'Trips':'Next')}
      </div>`:
      `<section class="trip-lesson">
        <h2>${title}</h2>
        ${cardFor(parts())}
        <p id="tripHint">${help}</p>
        <div class="trip-buttons">${back}
          <button type="button" class="pearl" data-action="model">${model?icon('speaker')+'Hear it':icon('star')+'Guide'}</button>
          ${button(turn===2?'Play':'Next')}
        </div>
        <p class="trip-space">Press Space after her turn</p>
      </section>`;
    changeScene('outing',`<canvas class="outing-art" aria-hidden="true"></canvas>
      <div class="trip-line"><span>Read as ${adult()}</span><p>${line}</p></div>
      ${panel}<button type="button" class="pearl trips-link" data-action="trips">Trips</button>`);
    app.dataset.task=phase;
    sr(`${adult()} says, ${line} ${action?word:title}`);
    tripStage.start(word,phase);
    if(action) celebrateWord(word);
    else if(turn===1) modelWord(true);
  }
  async function celebrateWord(word){
    if(wordKnown(word,false)&&!await soundPlayer.whole(word,course.parts(word),false))return;
    soundPlayer.play({note:word});
  }
  function modelSound(i){
    const part=parts()[i], id='sound-'+part.text;
    if(voiceBank.has(id)){
      const point=stepPoint();
      return soundPlayer.whole(id,[part],false,(j,ms)=>point(j===0?i:parts().length,ms));
    }
    return soundPlayer.play({key:part.key,focus:'[data-piece="'+i+'"]'});
  }
  function modelWord(silent=false){
    const {word}=currentStop(), slow=turn===1;
    return soundPlayer.whole(word,parts(),slow,stepPoint(),{
      silent,hold:$('longStar').checked?2800:1050,device:$('computerBackup').checked,
      status:how=>{
        if(!silent&&(how==='parent'||how==='silent'))
          $('tripHint').textContent=slow?'Stretch it together in one breath.':'Say it together at normal speed.';
      }});
  }
  function next(){
    if(scene==='trips')return select(destination);
    if(++turn===phases.length){
      turn=0;
      if(++stop===outings[destination].stops.length)return menu();
    }
    show();
  }
  function arrow(right){
    if(scene==='trips'){
      destination=(destination+(right?1:-1)+outings.length)%outings.length;
      stage.querySelectorAll('[data-place]').forEach((el,i)=>el.setAttribute('aria-pressed',i===destination));
      sr(outings[destination].name);
    }else if(right){
      if(turn===3)show();
      else if(turn===0)modelSound(0);
      else modelWord();
    }else{
      if(!turn&&!stop)return menu();
      if(!turn){stop--;turn=phases.length-1;}
      else turn--;
      show();
    }
  }
  function click(el){
    const {piece,action,place}=el.dataset;
    if(place!==undefined)return select(+place);
    if(piece!==undefined)return modelSound(+piece);
    switch(action){
      case 'swap': swap=1-swap;return menu();
      case 'trips': return menu();
      case 'back': return arrow(false);
      case 'again': case 'model': return arrow(true);
      case 'guideStep': return turn===0?modelSound(0):modelWord(true);
      case 'voices': return getVoices();
      case 'next': return next();
    }
  }
  return {menu,next,arrow,click};
})();
if(typeof module!=='undefined')module.exports={outings,tripWords,trips};
