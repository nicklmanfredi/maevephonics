'use strict';

// A parent controls the pace. The child can answer away from the computer.
let number,visitBook,steps,stepIndex,activeStep,selectedNumber;
function historyOfSounds(){
  try{
    const p=JSON.parse(getSetting('practiceHistory'));
    if(Number.isSafeInteger(p?.count)&&p.count>=0&&p.review&&typeof p.review==='object')return p;
  }catch { /* A new browser can begin at any lesson. */ }
  return {count:0,review:{}};
}
const inCourse=()=>scene==='journey'||scene==='crown';
const safeNumber=v=>Number.isInteger(+v)&&+v>=1&&+v<=100?+v:10;
const recordWords=[...new Set([...course.rows.map(row=>row.word),...reading.choices.words,...tripWords])];
const storyPictures={hide:'Mimi peeks from the roses beside a butterfly.',plop:'Sam the ram lands on a pink cushion.',
  cheese:'The little rat sits on a wedge of cheese.',berry:'Mimi bites into a huge strawberry.'};
const wordKnown=(word,slow)=>voiceBank.has(word)||voiceBank.has('fast-'+word)||(slow&&voiceBank.has('slow-'+word));
const action=(name,title,art='')=>`<button type="button" class="pearl" data-action="${name}">${art?icon(art):''}${title}</button>`;
function lessonSteps(row) {
  const list=[];
  for(const symbol of row.sounds){
    if(row.fresh.includes(symbol))list.push({kind:'learn',symbol,group:0});
    list.push({kind:'recall',symbol,group:0});
  }
  list.push({kind:'hear',group:1},{kind:'copy',group:1},{kind:'snap',group:1},{kind:'earAnswer',group:1});
  if(row.number>=5)list.push({kind:'rhyme',group:2},{kind:'match',group:2});
  if(row.number>=9)list.push({kind:'stretch',group:3},{kind:'fast',group:3},{kind:'wordAnswer',group:3});
  list.push({kind:'story',group:4},{kind:'reveal',group:4});
  return list;
}
function startLesson(n,skipSetup=false){
  number=safeNumber(n);
  setSetting('chapter',String(number));
  if(!skipSetup&&!getSetting('voiceChoice')&&!wordKnown(course.rows[number-1].word)){
    soundPlayer.stop();
    $('listenSetup').showModal();
    return;
  }
  visitBook=course.lesson(number,historyOfSounds());
  steps=lessonSteps(visitBook);stepIndex=0;
  showStep();
}
function advanceLesson() {
  if(scene==='crown')return home();
  if(++stepIndex<steps.length)return showStep();
  const retry=steps.filter(step=>step.review).map(step=>step.symbol);
  setSetting('practiceHistory',JSON.stringify(course.recordVisit(historyOfSounds(),visitBook.sounds,retry)));
  setSetting('done'+number,'yes');
  setSetting('chapter',String(Math.min(100,number+1)));
  changeScene('crown',`<div class="instruction"><h2>Bravo, Maeve!</h2><p>Lesson ${number} · Take a royal bow!</p></div>
    <div class="tile prize crown">${picture(number===100?'queen':['star','unicorn','butterfly','ring','rainbow'][(number-1)%5])}</div>
    <div class="read-buttons">${action('restart','Play again')}${button('All done','check')}</div>`);
  celebrate(true);
  soundPlayer.play({note:'dance'});
  sr('You finished lesson '+number+' together!');
}
function goBack(){
  if(scene==='crown'){stepIndex=steps.length-1;showStep();}
  else if(stepIndex>0){stepIndex--;showStep();}
  else home();
}
function scriptLine(row){
  if(row.number<9)return row.line;
  const re=new RegExp('\\b('+row.word+')\\b','i');
  return row.line.replace(re,'<strong>$1</strong>');
}
function cardFor(parts,plain=false){
  const glyphs=parts.map((part,i)=>
    `<button type="button" data-piece="${i}" class="unit" aria-label="Hear sound ${i+1}">
      <span class="glyph">${plain?part.text.normalize('NFD').replace(/[\u0300-\u036f]/g,'')+part.quiet:printUnit(part)}</span>
      <span class="mark${part.quick?' quick':''}"></span></button>`).join('');
  const wide=parts.some(p=>p.text.length+p.quiet.length>1||p.text==='m');
  return `<div class="tile book${plain?' plain':''}" data-count="${parts.length}">
    <div class="print-line"><div class="units${wide?' spacious':''}">${glyphs}</div>
    <button class="track" type="button" data-action="guideStep" aria-label="Guide without sound"><span class="runner">${icon('star')}</span></button></div>
    </div>`;
}
function speedCard(speed){
  const fast=speed==='fast';
  return `<button class="tile speed ${speed}" type="button" data-action="replay" aria-label="Repeat this turn">
    ${picture(fast?'rabbit':'turtle')}<span class="trail"><span>${icon('star')}</span></span></button>`;
}
function makeStory(row){
  const {art}=row;
  if(Object.hasOwn(storyPictures,art))return `<div role="img" aria-label="${storyPictures[art]}" class="tile tale ${art}"></div>`;
  return `<div class="tile prize tale-object" role="img" aria-label="${art}">${picture(art)}</div>`;
}
function showStep() {
  activeStep=steps[stepIndex];
  const row=visitBook, {kind,symbol}=activeStep;
  const [prompt,match,foil]=row.rhyme;
  let heading='',cue='',middle='',extra='',label='Next',pose='';
  const hint=action('replay','Hear it','speaker');
  const guideButton=action('guideStep','Guide','star');
  if(symbol){
    const key=course.keyOf(symbol),quick=course.quick.has(symbol);
    activeStep.parts=[{key,text:symbol,quiet:'',quick}];
    middle=cardFor(activeStep.parts);
    if(kind==='learn'||kind==='support'){
      heading=kind==='support'?'Let’s try together':'Meet a sound';
      cue='Model the '+(quick?'quick ':'')+'sound in “'+(course.examples[symbol]||lessons[key].example)+'”.';
      if(symbol==='ing')cue='Say the ending of “sing” in one breath.';
      extra=hint;label='Maeve’s turn';
    }else{
      heading=activeStep.review?'One more time!':'What sound?';
      cue='Let Maeve teach Mimi. '+(quick?'Keep it quick!':'Hold it together.');
      extra=action('review','Again soon');label='Got it';
    }
  }else if(['hear','copy','snap','earAnswer'].includes(kind)){
    const ear=row.ear;
    const slow=kind==='hear'||kind==='copy';
    middle=speedCard(slow?'slow':'fast');
    heading={hear:'Listen to Mimi',copy:'Say it slowly',snap:'Say it fast!',earAnswer:'Did you hear it?'}[kind];
    cue={hear:'Listen for one long word.',copy:'Stretch it like the turtle. Keep going!',snap:'Your turn, Maeve! What was the word?',earAnswer:'Say “'+ear.word+'” together. Hop like a bunny!'}[kind];
    label={hear:'Our turn',copy:'Speed up',snap:'Hear it',earAnswer:'Next'}[kind];
    extra=(kind==='snap'||kind==='copy'||kind==='earAnswer')?action('hearSlow','Hear slow','speaker'):hint;
    if(kind==='earAnswer')pose='dance';
  }else if(kind==='rhyme'||kind==='match'){
    const order=number%2?[match,foil]:[foil,match];
    heading=kind==='rhyme'?'Rhyme time!':'They rhyme!';
    cue=kind==='rhyme'?'What rhymes with '+prompt+'? '+cap(order[0])+' or '+order[1]+'?':
      cap(prompt)+' and '+match+'! Say them together.';
    middle=`<div class="choices rhyme">${order.map(w=>`<button type="button" data-rhyme="${w}" class="tile pick ${kind==='match'?(w===match?'hint':'other'):''}" aria-label="${w}">${picture(w)}</button>`).join('')}</div>`;
    label=kind==='rhyme'?'Show me':'Next';
  }else if(['stretch','fast','wordAnswer'].includes(kind)){
    activeStep.parts=row.parts;
    middle=cardFor(row.parts,number>=74);
    heading={stretch:'Say it slowly',fast:'Say it fast!',wordAnswer:'Together!'}[kind];
    cue={stretch:'Slide the sounds together. No gaps!',fast:'One whole word, Maeve!',wordAnswer:'Mimi says it slowly, then fast.'}[kind];
    extra=kind==='wordAnswer'?action('wordRetry','My turn'):kind==='stretch'?guideButton:action('hearSlow','Hear slow','speaker');
    label={stretch:'Now fast',fast:'Hear Mimi',wordAnswer:'Story time'}[kind];
  }else if(kind==='story'){
    heading='Story time';
    cue=number<9?'Read it aloud and let Maeve imagine it.':'Read together. Leave the pink word for Maeve.';
    middle=`<button type="button" class="tile story-line" data-action="next"><span>${scriptLine(row)}</span></button>`;
    label='Peek inside';
  }else{
    heading=number<9?'Look!':'What happened?';
    cue=row.ask;
    middle=makeStory(row);
    label='Take a bow';extra=action('back','Read again');
  }
  const back=stepIndex?'<button type="button" class="prev pearl round" aria-label="Back one turn" data-action="back">‹</button>':'';
  changeScene('journey',`<div class="instruction"><h2>${heading}</h2><p id="coach">${cue}</p></div>
    ${middle}<div class="read-buttons">${back}${extra}${button(label)}</div>`);
  app.dataset.task=kind;
  const groups=[...new Set(steps.map(s=>s.group))];
  $('progress').innerHTML='<b>Lesson '+number+'</b>'+groups.map(g=>`<span class="${g<=activeStep.group?'filled':''}">${icon('heart')}</span>`).join('');
  sr(heading+'. '+cue);
  if(pose)app.dataset.pose=pose;
  if(kind==='match'||kind==='reveal'||kind==='earAnswer'){
    sparkle(kind==='match'?stage.querySelector('.hint'):mimi,14);
    if(kind!=='earAnswer')soundPlayer.play({note:kind==='match'?'win':'wand'});
  }
  if(['hear','learn','support','earAnswer','wordAnswer'].includes(kind))repeatStep();
  else if(['copy','snap','stretch','fast'].includes(kind))guideStep();
}
function stepPoint(){
  const units=stage.querySelectorAll('.unit'),track=stage.querySelector('.track');
  return (i,delay)=>{
    units.forEach((el,j)=>el.classList.toggle('speaking',i===j));
    if(track){
      track.style.setProperty('--travel',Math.min(155,delay*.48)+'ms');
      track.style.setProperty('--place',i===units.length?'100%':100*(i+.5)/units.length+'%');
    }
  };
}
function lessonWord(){return ['hear','copy','snap','earAnswer'].includes(activeStep.kind)?visitBook.ear:visitBook;}
function speakCard(slow,silent=false){
  const {word,parts}=lessonWord();
  const point=stepPoint(), target=stage.querySelector('.trail span');
  if(target){
    target.style.transition='none';target.style.left='0%';void target.offsetWidth;
  }
  return soundPlayer.whole(word,parts,slow,(i,ms)=>{
    point(i,ms);
    if(target){
      target.style.transition='left '+ms+'ms linear';
      target.style.left=Math.min(100,(i+1)*100/parts.length)+'%';
    }
  },{silent,hold:$('longStar').checked?2800:1050,device:$('computerBackup').checked,
    status:how=>{
      if(silent||!$('coach'))return;
      if(how==='parent'||how==='silent'){
        if(activeStep.kind==='hear')stage.querySelector('h2').textContent='Listen closely';
        $('coach').textContent='Grown-up, say “'+word+'” '+(slow?'slowly in one breath.':'at normal speed.');
      }
      if(how==='device')$('coach').textContent='Device voice · “'+word+'” '+(slow?'slowly':'at normal speed');
    }});
}
function soundHint(i=0) {
  const part=activeStep.parts?.[i];
  if(!part)return;
  const id='sound-'+(activeStep.symbol||part.text);
  if(voiceBank.has(id))return soundPlayer.whole(id,[part],false,stepPoint());
  if(activeStep.symbol==='ing'){
    $('coach').textContent='Say “sing” and then just its ending, “ing”.';
    return soundPlayer.whole('sing',course.parts('sing'),false);
  }
  soundPlayer.play({key:part.key,focus:'[data-piece="'+i+'"]'});
}
function guideStep(){
  if(activeStep.symbol)return soundHint();
  return speakCard(!['fast','snap'].includes(activeStep.kind),true);
}
async function repeatStep(){
  if(scene==='crown')return soundPlayer.play({note:'dance'});
  const {kind}=activeStep;
  if(activeStep.symbol)return soundHint();
  if(kind==='wordAnswer'){
    if(await speakCard(true))await speakCard(false);
  }else if(['hear','copy','stretch'].includes(kind))speakCard(true);
  else if(['fast','snap','earAnswer'].includes(kind))speakCard(false);
  else if(kind==='story'||kind==='reveal')speakCard(false);
  else soundPlayer.play({note:'wand'});
}
function pickRhyme(el){
  if(activeStep.kind==='match')return advanceLesson();
  if(el.dataset.rhyme===visitBook.rhyme[1])return advanceLesson();
  el.classList.add('other');
  $('coach').textContent='Listen together. '+cap(visitBook.rhyme[0])+' … '+visitBook.rhyme[1]+'! Can you point?';
  stage.querySelector('[data-rhyme="'+visitBook.rhyme[1]+'"]').classList.add('hint');
}
function courseClick(el){
  if(el.dataset.piece!==undefined)return soundHint(+el.dataset.piece);
  if(el.dataset.rhyme)return pickRhyme(el);
  switch(el.dataset.action){
    case 'back':return goBack();
    case 'restart':return startLesson(number,true);
    case 'review':{
      const repeatSymbol=activeStep.symbol;
      if(!steps.some(s=>s.review&&s.symbol===repeatSymbol))steps.splice(steps.findIndex(s=>s.kind==='story'),0,
        {kind:'recall',symbol:repeatSymbol,review:true,group:4});
      if(!activeStep.review&&!activeStep.practiced){
        activeStep.practiced=true;
        steps.splice(stepIndex+1,0,{...activeStep,kind:'support'},{...activeStep});
      }
      return advanceLesson();
    }
    case 'hearSlow':return speakCard(true);
    case 'wordRetry':stepIndex=steps.findIndex(s=>s.kind==='stretch');return showStep();
    case 'guideStep':return guideStep();
    case 'replay':return repeatStep();
    case 'next':return advanceLesson();
  }
}

function paintLessonSettings(n) {
  selectedNumber=safeNumber(n);
  const row=course.lesson(selectedNumber,historyOfSounds());
  $('lessonNumber').value=selectedNumber;
  $('earlier').disabled=selectedNumber===1;
  $('later').disabled=selectedNumber===100;
  $('lessonOverview').innerHTML='<b>'+row.sounds.join(' · ')+'</b> &nbsp; '+(row.number>=9?'Listen for “'+row.ear.word+'” and read “'+row.word+'”.':'Listen for “'+row.word+'”.')+'<br>Story &nbsp; <em>'+row.line+'</em>';
  $('go').disabled=false;
  $('go').innerHTML=icon('play')+'Play lesson '+selectedNumber;
  $('recordSelect').value=row.word;
  showRecordings();
  paintBank();
}
function paintBank(){
  const word=guideMode==='course'?course.rows[selectedNumber-1].word:guideMode==='words'?draft.words[0]:'am';
  $('preview').innerHTML=word?`<b>${word}</b> ${['slow','fast'].map(speed=>`<button type="button" data-word="${word}" data-speed="${speed}" ${wordKnown(word,speed==='slow')?'':'disabled'}>${icon('speaker')}${cap(speed)}</button>`).join('')}`:'';
  $('wordCount').textContent=packCount();
}
const bankList=()=>recordWords.filter(w=>Object.hasOwn(recordings,w));
function packCount(){
  const all=bankList(),n=all.filter(voiceBank.has).length;
  return n+' of '+all.length+' word recordings available.'+(voiceBank.sessionOnly?' Some clips are here until the tab closes.':'');
}
async function downloadVoices(start){
  const priority=course.lesson(start?number:selectedNumber||10);
  const words=[...(inTrips()?tripWords:[]),'me','sat','am','see','eat',...bankList()];
  $('getWords').disabled=$('downloadStart').disabled=true;
  $('playNow').textContent='Play now';
  let launched=false;
  const begin=()=>{
    if(start&&!launched&&$('listenSetup').open){
      launched=true;$('listenSetup').close();startLesson(number,true);
    }
  };
  const abc=alphabetVoice.installed?Promise.resolve():alphabetVoice.download().then(packLabel).catch(()=>{});
  try{
    await voiceBank.download(words,({processed,total,ready})=>{
      const msg='Getting voices… '+processed+' / '+total+' · '+ready+' ready';
      $('wordCount').textContent=$('setupStatus').textContent=msg;
      if(wordKnown(priority.ear.word)&&wordKnown(priority.word)){
        setSetting('voiceChoice','recorded');begin();
      }
    });
    if(!launched&&start&&$('listenSetup').open){
      $('setupStatus').textContent=packCount()+' Play now and model missing words, or try Prepare offline voices.command on your Mac.';
      $('downloadStart').textContent='Retry';
    }
    await abc;
  }finally{
    $('getWords').disabled=$('downloadStart').disabled=false;
    if(guide.open)paintBank();
  }
}
let recording=null;
function showRecordings(){
  const word=$('recordSelect').value;
  const single=word.startsWith('sound-');
  $('recordControls').innerHTML=(single?['sound']:['slow','fast']).map(speed=>{
    const id=single?word:speed+'-'+word;
    return `<div><b>${cap(speed)}</b><button type="button" data-rec="${id}">${voiceBank.has(id)?'Re-record':'Record'}</button>
      <button type="button" data-hear="${id}" ${voiceBank.has(id)?'':'disabled'}>Listen</button>
      <button type="button" data-remove="${id}" ${voiceBank.has(id)?'':'disabled'}>Delete</button></div>`;
  }).join('');
}
function stopRecording(cancel){
  if(!recording)return;
  const rec=recording;
  rec.cancel=cancel;
  clearTimeout(rec.timer);
  if(rec.media?.state==='recording')rec.media.stop();
  rec.stream?.getTracks().forEach(t=>t.stop());
  if(cancel){recording=null;recordLocks(false);}
}
function recordLocks(locked,except){
  $('go').disabled=$('recordSelect').disabled=locked;
  if(locked)$('recordControls').querySelectorAll('button').forEach(b=>b.disabled=b!==except);
  else showRecordings();
}
async function beginRecording(el){
  if(recording)return stopRecording(!recording.media);
  soundPlayer.stop();
  const token=recording={};
  const id=el.dataset.rec;
  recordLocks(true,el);
  $('recordInfo').textContent='Waiting for microphone access…';
  try{
    token.stream=await navigator.mediaDevices.getUserMedia({audio:true});
    if(token.cancel||!guide.open||token!==recording){token.stream.getTracks().forEach(t=>t.stop());return;}
    const media=token.media=new MediaRecorder(token.stream);
    const chunks=[];
    media.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
    media.onstop=async()=>{
      token.stream.getTracks().forEach(t=>t.stop());
      if(token.cancel)return;
      try{
        const bytes=await new Blob(chunks,{type:media.mimeType}).arrayBuffer();
        if(token.cancel)return;
        await voiceBank.keep(id,bytes);
        $('recordInfo').textContent=voiceBank.sessionOnly?'Saved for this tab.':'Saved here. Click Listen to check it.';
        paintBank();
      }catch{$('recordInfo').textContent='Couldn’t save that. Try a longer, clearer reading.';}
      finally{if(recording===token){recording=null;recordLocks(false);}}
    };
    media.start();el.textContent='Stop';
    $('recordInfo').textContent=id.startsWith('sound-')?'Recording… make just the sound for '+id.slice(6)+'.':
      'Recording… say “'+$('recordSelect').value+'” '+(id.startsWith('slow')?'slowly in one breath.':'at normal speed.');
    token.timer=setTimeout(()=>stopRecording(false),6000);
  }catch{
    stopRecording(true);
    $('recordInfo').textContent='Microphone unavailable. Read along live or use the downloaded words.';
  }
}
function setupCourse(){
  const options=recordWords.sort().map(w=>'<option>'+w+'</option>');
  $('recordSelect').innerHTML='<optgroup label="Words">'+options.join('')+'</optgroup><optgroup label="Sounds">'+
    course.taught(100).map(s=>`<option value="sound-${s}">${s} · ${course.examples[s]||lessons[course.keyOf(s)].example}</option>`).join('')+'</optgroup>';
  $('lessonNumber').onchange=e=>paintLessonSettings(e.target.value);
  $('earlier').onclick=()=>paintLessonSettings(selectedNumber-1);
  $('later').onclick=()=>paintLessonSettings(selectedNumber+1);
  $('longStar').checked=getSetting('longStar')==='yes';
  $('longStar').onchange=()=>setSetting('longStar',$('longStar').checked?'yes':'no');
  $('computerBackup').checked=getSetting('deviceBackup')==='yes';
  $('computerBackup').onchange=()=>setSetting('deviceBackup',$('computerBackup').checked?'yes':'no');
  $('recordSelect').onchange=()=>{soundPlayer.stop();$('recordInfo').textContent='';showRecordings();};
  $('recordControls').onclick=e=>{
    const el=e.target, d=el.dataset;
    if(d.rec)return beginRecording(el);
    if(d.remove){soundPlayer.stop();voiceBank.remove(d.remove);showRecordings();paintBank();}
    if(d.hear){
      if(d.hear.startsWith('sound-'))return soundPlayer.whole(d.hear,[{quick:false}],false);
      const [speed,word]=d.hear.split('-');
      soundPlayer.whole(word,course.parts(word),speed==='slow');
    }
  };
  $('recordBox').ontoggle=()=>{if(!$('recordBox').open)stopRecording(true);};
  guide.addEventListener('close',()=>{stopRecording(true);});
  $('closeGuide').onclick=()=>{soundPlayer.stop();guide.close();};
  $('preview').onclick=e=>{
    const d=e.target.closest('button')?.dataset;
    if(d)soundPlayer.whole(d.word,course.parts(d.word),d.speed==='slow');
  };
  $('getWords').onclick=()=>downloadVoices(false);
  $('closeListen').onclick=()=>$('listenSetup').close();
  $('downloadStart').onclick=()=>downloadVoices(true);
  $('playNow').onclick=()=>{
    if(!getSetting('voiceChoice'))setSetting('voiceChoice','family');
    $('listenSetup').close();startLesson(number,true);
  };
  document.querySelector('.speed-demo').innerHTML=picture('turtle')+'<b>Slow</b>'+icon('arrow')+picture('rabbit')+'<b>Fast</b>';
  $('attribution').innerHTML='<p>Whole-word recordings from Wikimedia Commons. Each recording and its pitch-preserving slow version retain the listed license. <a target="_blank" rel="noreferrer" href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a> · PD means public domain.</p>'+
    bankList().map(w=>{
      const [,name='Dvortygirl',license='CC BY-SA 3.0']=recordings[w];
      return '<a target="_blank" rel="noreferrer" href="https://commons.wikimedia.org/wiki/File:'+voiceBank.filename(w)+'">'+w+'</a> · '+name+' · '+license;
    }).join('<br>');
}
function lessonChooser(){
  $('lessonNumber').innerHTML=course.rows.map(r=>`<option value="${r.number}">Lesson ${r.number} · ${r.word}${getSetting('done'+r.number)?' ✓':''}</option>`).join('');
  paintLessonSettings(inCourse()?number:safeNumber(getSetting('chapter')));
}
