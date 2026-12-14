'use strict';

// Maeve gets the first turn. There is no timeout, recording, or scoring.
let readMode, guideMode, picks, draft, visit = 0;
const inReading = () => ['read','echo','finish'].includes(scene);
const printUnit = ({text,quiet}) => text + (quiet ? '<small>'+quiet+'</small>' : '');
function loadReading() {
  readMode = getSetting('readMode') === 'letters' ? 'letters' : 'words';
  $('slowGuide').checked = getSetting('slowGuide') === 'on';
  $('slowGuide').onchange = () => setSetting('slowGuide',$('slowGuide').checked?'on':'off');
  picks = {};
  for (const mode of Object.keys(reading.choices)) {
    let saved;
    try { saved = JSON.parse(getSetting(mode)); } catch { /* Reset malformed preferences. */ }
    picks[mode] = reading.validPicks(mode,saved) ? saved : reading.defaults[mode];
  }
}
function startReading() {
  index=0;
  rounds=reading.deck(readMode,picks[readMode],visit++);
  showReading(false);
}
function showReading(answer) {
  const {parts,word,line,pose}=current();
  const last=index===rounds.length-1;
  const cue=word ? 'Sound it out. Then say it fast!' : 'What sound does this make?';
  const units=parts.map((part,i)=>
    `<button type="button" class="unit" data-unit="${i}" aria-label="Hear sound ${i+1}">
      <span class="glyph">${printUnit(part)}</span>
      <span class="mark${part.quick?' quick':''}"></span>
    </button>`).join('');
  const controls=answer
    ? '<button type="button" class="pearl" data-action="retry">My turn</button>'+button(last?'Dance!':'Next')
    : `<button type="button" class="pearl" data-action="guide" title="Follow the star without sound">${icon('star')}Guide</button>`+button('Mimi’s turn','speaker');
  changeScene(answer?'echo':'read',`
    <div class="instruction"><h2>${answer?'Mimi’s turn!':'Your turn, Maeve!'}</h2>
      <p>${answer?line:cue}</p></div>
    <div class="tile book" data-count="${parts.length}">
      <div class="print-line">
        <div class="units${parts.some(p=>p.text==='m')?' wide':''}">${units}</div>
        <button type="button" class="track" data-action="${answer?'replay':'guide'}"
          aria-label="${answer?'Hear Mimi again':'Follow the star without sound'}">
          <span class="runner">${icon('star')}</span>
        </button>
      </div>
    </div>
    <div class="read-buttons">${controls}</div>`);
  if (answer) {
    app.dataset.pose=pose;
    sparkle(mimi,16);
    sr('Mimi’s turn! '+line);
  } else {
    princess.setAttribute('aria-label','Follow the star without sound');
    sr('Your turn, Maeve! '+cue);
  }
  replay();
}
async function readAlong(silent) {
  const {parts,word,line}=current();
  const units=stage.querySelectorAll('.unit');
  const track=stage.querySelector('.track');
  const point=(i,delay)=>{
    units.forEach((unit,j)=>unit.classList.toggle('speaking',i===j));
    // Pause under each mark, then head straight to the next one.
    track.style.setProperty('--travel',Math.min(190,delay*.45)+'ms');
    track.style.setProperty('--place',i===parts.length?'100%':(100*(i+.5)/parts.length)+'%');
  };
  const done=word
    ? await soundPlayer.whole(word,parts,true,point,{silent,hold:$('slowGuide').checked?3000:1100,device:$('computerBackup').checked,
      status:how=>{if(how==='parent')stage.querySelector('.instruction p').textContent='Say “'+word+'” together, slowly and then fast.';}})
    : await soundPlayer.sweep(parts,point,silent,$('slowGuide').checked?3000:1100);
  if (!done || silent || scene!=='echo') return;
  if(word) {
    if(!await soundPlayer.whole(word,parts,false,()=>{},{device:$('computerBackup').checked}))return;
  }
  soundPlayer.play(240,line);
}
function readReplay() {
  if (scene==='finish') return soundPlayer.play({note:'dance'},470,'Thank you, Maeve! Let’s dance!');
  if (scene==='echo') return readAlong(false);
  const ask=current().word ? 'Sound it out. Then say it fast!' : 'What sound does this make?';
  soundPlayer.play((index===0?'Maeve, can you teach me? ':'Your turn! ')+ask);
}
function finishReading() {
  changeScene('finish',`<div class="instruction"><h2>You taught Mimi!</h2>
    <p>Take a bow, Princess Maeve!</p></div>
    <div class="read-buttons"><button type="button" class="pearl" data-action="again">Play again</button>
    ${button('Home','home')}</div>`);
  celebrate(true);
  sr('You taught Mimi! Take a bow, Princess Maeve!');
  replay();
}

function selectMode(mode) {
  stopRecording(true);
  soundPlayer.stop();
  guideMode=mode;
  const hats=mode==='hats';
  $('readingSettings').hidden=hats||mode==='course';
  $('lessonSettings').hidden=mode!=='course';
  $('hatSettings').hidden=!hats;
  $('printBtn').hidden=!hats;
  guide.querySelectorAll('[data-mode]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.mode===mode)));
  if (!hats && mode!=='course') {
    const prompt=mode==='words'?'Maeve says the sounds together, then the whole word.':'Let Maeve see the letter and make its sound.';
    $('readTip').innerHTML=prompt+' Use <kbd>←</kbd> to guide her silently or click a letter for a hint. Press <kbd>Space</kbd> for Mimi’s turn, then again to move on.';
    $('spellings').className=mode;
    $('spellings').innerHTML=reading.choices[mode].map(id=>
      `<button type="button" data-card="${id}"><span>${reading.units(mode,id).map(printUnit).join('')}</span></button>`
    ).join('');
  }
  updateGuide();
  paintBank();
}
function updateReadingGuide() {
  const values=draft[guideMode];
  $('spellings').querySelectorAll('button').forEach(el=>
    el.setAttribute('aria-pressed',String(values.includes(el.dataset.card))));
  $('sequence').innerHTML=values.length
    ? values.map(id=>reading.units(guideMode,id).map(printUnit).join('')).join(' &nbsp;→&nbsp; ')
    : 'Choose a card to start.';
  $('go').disabled=!values.length;
  $('go').innerHTML=icon('play')+'Teach Mimi';
  paintBank();
}
function toggleCard(id) {
  const values=draft[guideMode];
  if (values.includes(id)) values.splice(values.indexOf(id),1);
  else {
    if (values.length===3) values.shift();
    values.push(id);
  }
  updateReadingGuide();
}
function playSelection() {
  readMode=guideMode;
  setSetting('readMode',readMode);
  for (const mode of Object.keys(draft)) {
    if (reading.validPicks(mode,draft[mode])) {
      picks[mode]=draft[mode];
      setSetting(mode,JSON.stringify(picks[mode]));
    }
  }
  startReading();
}
