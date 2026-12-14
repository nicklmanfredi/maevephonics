'use strict';

const $ = id => document.getElementById(id);
const app = $('app'), stage = $('stage'), guide = $('parents');
const princess = $('princess'), mimi = $('mimi');
const icon = name => `<svg class="icon" aria-hidden="true"><use href="#${name}"/></svg>`;
const button = (label, suffix = 'arrow', cls = 'primary') =>
  `<button type="button" class="${cls}" data-action="next">${label}${icon(suffix)}</button>`;
function picture(name) {
  const {sheet,index} = pictures[name];
  const [x,y,w,h] = clips[sheet][index], [width,height] = sheetSize(sheet);
  const scale = 100 / Math.max(w,h);
  return `<span aria-hidden="true" class="picture"><span class="sprite sheet-${sheet}" style="
    width:${scale*w}%;height:${scale*h}%;background-size:${100*width/w}% ${100*height/h}%;
    background-position:${100*x/(width-w)}% ${100*y/(height-h)}%"></span></span>`;
}
const sr = words => { $('announcer').textContent = words; };
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const session = new Map();
function getSetting(name) {
  if (session.has(name)) return session.get(name);
  try { return localStorage.getItem('castle.' + name); } catch { return null; }
}
function setSetting(name, value) {
  session.set(name,value);
  try { localStorage.setItem('castle.' + name, value); } catch { /* Optional on file URLs */ }
}

let lesson = getSetting('lesson');
if (!Object.hasOwn(lessons, lesson)) lesson = 'm';
let scene, rounds, index, hinted, favorite, lockedUntil = 0, poseTimer;
let spoken = getSetting('voice') !== 'off', muted = false;
soundPlayer.narrate(spoken);
const current = () => rounds[index];
const mix = () => lesson === 'mix';
const cap = text => text[0].toUpperCase()+text.slice(1);
const played = id => getSetting(id+'-played')==='yes';
const familiar = () => alphabet.filter(played);
const marked = (l,word) => l.marks[word].replace(/\[([^\]]+)\]/g,'<strong class="sound-key">$1</strong>');
const letter = id => {
  const label = lessons[id].label;
  return `<span class="letter${label.length>1?' pair':''}">${label}</span>`;
};
function promptFor(key, html=false) {
  const l=lessons[key];
  const example=html?marked(l,l.example):l.example;
  if (l.sound) return 'Which starts with '+(html?`<strong class="sound-key">${l.sound}</strong>`:l.sound)+'?';
  if (l.position==='last') return 'Which ends like '+example+'?';
  if (l.position==='inside') return 'Find the pink sound in '+example;
  return 'Which starts like '+example+'?';
}
function addMagic(x, y, count = 12, shower = false) {
  if (reduced.matches || !Element.prototype.animate) return;
  for (let i=0; i<count; i++) {
    const el = document.createElement('span');
    el.innerHTML = icon(i % 3 ? 'star' : 'heart');
    const angle = Math.random()*Math.PI*2;
    const r = (0.08+Math.random()*.23)*Math.min(innerWidth,innerHeight);
    const dx = shower ? Math.random()*160-80 : r*Math.cos(angle);
    const dy = shower ? innerHeight+90 : r*Math.sin(angle)-30;
    el.style.cssText = `left:${shower ? Math.random()*innerWidth : x}px;top:${shower ? -48 : y}px;
      color:${['#ff458a','#fff9da','#ffcc32','#bf77f7'][i%4]};font-size:${16+Math.random()*21}px`;
    $('magic').append(el);
    const anim = el.animate([
      {transform:'translate(0,0) scale(.35)', opacity:0},
      {opacity:1, offset:.16}, {opacity:1, offset:.62},
      {transform:`translate(${dx}px,${dy}px) rotate(${Math.random()*260-130}deg)`,opacity:0}
    ],{duration:shower ? 1700+Math.random()*1100 : 780, delay:Math.random()*(shower?670:100), easing:shower?'ease-in':'ease-out'});
    anim.onfinish = () => el.remove();
  }
}
function sparkle(el, n) {
  const b = el.getBoundingClientRect();
  addMagic(b.x + b.width/2, b.y + b.height/2, n);
}
function celebrate(long = false) {
  clearTimeout(poseTimer);
  app.classList.remove('dance','happy');
  void app.offsetWidth;
  app.classList.add(long ? 'dance' : 'happy');
  if (long) addMagic(0,0,32,true);
  else sparkle($('hat'),17);
  poseTimer = setTimeout(() => app.classList.remove('dance','happy'),long ? 2900 : 1600);
}
function changeScene(next, html, hat = '') {
  if (inTrips()) tripStage.stop();
  soundPlayer.stop();
  delete app.dataset.pose;
  delete app.dataset.task;
  const wasKeyboard = document.activeElement && stage.contains(document.activeElement)
    && document.activeElement.matches(':focus-visible');
  clearTimeout(poseTimer);
  app.classList.remove('dance','happy');
  $('magic').replaceChildren();
  scene = app.dataset.scene = next;
  $('homeBtn').hidden = scene === 'home';
  $('hat').innerHTML = hat ? picture(hat) : '';
  const active = ['choose','reward','party','read','echo','finish'].includes(scene);
  const found = index + (['choose','read'].includes(scene) ? 0 : 1);
  $('progress').innerHTML = active ? rounds.map((_,i) =>
    `<span class="${i<found?'filled':''}">${icon('heart')}</span>`).join('') : '';
  mimi.setAttribute('aria-label', scene === 'home' ? 'Meet Mimi the mummy' : 'Hear it again');
  princess.setAttribute('aria-label', scene === 'choose' ? 'Show me the answer' : 'Make magic with the princess');
  stage.innerHTML = html;
  if (wasKeyboard) stage.querySelector('[data-action="next"], [data-pick]')?.focus({preventScroll:true});
  lockedUntil = performance.now() + 360;
}

function home() {
  index = 0;
  changeScene('home', `<h1 class="title"><img src="../assets/title.png" alt="Maeve’s Sound Castle"></h1>
    <button type="button" class="primary play" data-action="next">${icon('play')}Dolly’s trips</button>
    <div class="extras">
      <button type="button" class="pearl" data-action="lesson">Lesson ${safeNumber(getSetting('chapter'))}</button>
      <button type="button" class="pearl" data-action="cards">Teach Mimi</button>
      <button type="button" class="pearl hats" data-action="hats">Silly hats</button>
    </div>`);
  lockedUntil = 0;
  sr('Maeve’s Sound Castle. Play Dolly’s trips, start a lesson, teach Mimi or play Silly hats.');
}

function start() {
  index=0;
  rounds=roundsFor(lesson,!played(lesson),familiar());
  if (mix()) return choose();
  const l=lessons[lesson];
  const title=l.sound ? cap(l.sound)+' like '+l.example+'!' : l.label+' as in '+marked(l,l.example);
  changeScene('meet', `<div class="instruction">
    <h2>${title}</h2><p>${l.action}</p></div>
    <button type="button" class="tile big-letter" data-action="sound" aria-label="Listen to ${l.label} as in ${l.example}">
      ${letter(lesson)}<span class="listen">${icon('speaker')}</span>
    </button>${button('Find hats')}`);
  sr(`${l.label} as in ${l.example}. ${l.action} Help Mimi find silly hats.`);
  replay();
}
function choose() {
  hinted=false;
  const {key,word,choices,hat}=current();
  const text=mix() ? cap(word)+(key==='x'?' ends with…':' starts with…') : promptFor(key,true);
  const cards=choices.map((name,i) => `<button type="button" class="tile pick" data-pick="${i}" aria-label="${mix()?lessons[name].label:name}">
    ${mix()?letter(name):picture(name)+'<span class="caption">'+name+'</span>'}</button>`).join('');
  changeScene('choose', `<button type="button" class="question" data-action="replay" aria-label="Hear the question again">
      <span class="listen">${icon('speaker')}</span><span id="question">${text}</span></button>
    <div class="choices">${cards}</div>
    <button type="button" class="pearl show" data-action="help">${icon('wand')}Show me</button>`,hat);
  const l=lessons[key];
  const spokenPrompt=l.position==='inside'?'Listen for the target sound in '+l.example+'.':promptFor(key);
  sr(`${mix()?text:spokenPrompt} ${choices.map(k=>mix()?lessons[k].label:k).join(' or ')}?`);
  replay();
}
function replay() {
  if (inTrips()) return;
  if (inCourse()) return repeatStep();
  if (inReading()) return readReplay();
  const play=soundPlayer.play;
  if (scene==='home') return play({note:'boing'},280,"Hi Maeve! I'm Mimi the mummy!");
  if (scene==='bye') return play(lessons[lesson].goodbye);
  if (scene==='meet') {
    const l=lessons[lesson];
    return play({key:lesson,focus:'.big-letter'}, {name:l.example+'!',slow:true},
      'Maeve, help Mimi find a silly hat!', l.action, {key:lesson,focus:'.big-letter'});
  }
  const {word,key,choices,hat}=current();
  const l=lessons[key];
  if (scene==='reward') return play(...rewardSounds());
  if (scene==='party') return play("Pick a silly hat and dance with me!");
  if (hinted) return hintSound();
  if (mix()) return play({name:word+'!',slow:true},
    key==='x'?'Which letter ends this word?':'Which letter starts this word?', {key});
  const names=choices.map((name,i)=>({name:cap(name)+'.',focus:`[data-pick="${i}"]`}));
  const intro=[cap(hat)+' on my head?', 'How about this hat?', cap(hat)+' for a hat?'][index];
  const cue={first:'Which one starts with',last:'Which one ends with',inside:'Which one has this sound?'}[l.position];
  return play(intro,...names,cue,{key});
}
function hintSound() {
  const {key,word,choices,correct}=current();
  const other=choices[1-correct];
  const focus=`[data-pick="${correct}"]`;
  const prompt=mix()?[{key:other,focus:`[data-pick="${1-correct}"]`}]:[cap(other)+'!'];
  soundPlayer.play(...prompt,'Listen.',{key,focus},{name:word+'!',focus,slow:true});
}
function pick(i) {
  if (scene==='party') return partyHat(i);
  if (scene!=='choose') return;
  const {word,correct,key}=current();
  if (i===correct || hinted) return reward();
  hinted=true;
  stage.querySelector(`[data-pick="${correct}"]`).classList.add('hint');
  stage.querySelector(`[data-pick="${i}"]`).classList.add('other');
  const l=lessons[key];
  $('question').innerHTML=`${l.sound?cap(l.sound):l.example}… ${marked(l,word)}!`;
  sr(`Listen. ${l.example} and ${word}. Let's do it together.`);
  lockedUntil=performance.now()+630;
  hintSound();
}
function rewardSounds() {
  const {key,word}=current();
  return [{key},{name:word+'!',slow:true},pictures[word].action];
}
function reward() {
  const {word,key}=current();
  const l=lessons[key];
  const title=l.sound ? cap(l.sound)+'… '+word+'!' : cap(word)+'!';
  const size=word.length>7 ? ' small-word' : '';
  changeScene('reward', `<div class="instruction"><h2>${title}</h2><p>${pictures[word].action}</p></div>
    <button type="button" class="tile prize" data-action="replay" aria-label="Hear ${word} again">
      ${picture(word)}<span class="word${size}">${marked(l,word)}</span></button>
    ${button(index===2?'Dance!':'Next')}`,word);
  celebrate();
  sr(title+' '+pictures[word].action);
  soundPlayer.play({note:'win'},390,...rewardSounds());
}
function party() {
  setSetting(lesson+'-played','yes');
  favorite = 2;
  changeScene('party', `<div class="instruction"><h2>Royal hat dance!</h2><p>Pick any hat and wiggle!</p></div>
    <div class="choices">${rounds.map(({word},i) =>
      `<button class="tile pick" data-pick="${i}" aria-label="Dance with the ${word} hat" aria-pressed="${i===favorite}">${picture(word)}</button>`).join('')}</div>
    ${button('All done','check')}`,current().word);
  celebrate(true);
  sr('Royal hat dance! Pick any hat and wiggle!');
  soundPlayer.play({note:'dance'},400,'Pick any hat and wiggle, Maeve!');
}
function partyHat(i) {
  favorite = i;
  const {word,key} = rounds[i];
  stage.querySelectorAll('[data-pick]').forEach((el,n)=>el.setAttribute('aria-pressed',String(n===i)));
  $('hat').innerHTML = picture(word);
  celebrate(true);
  soundPlayer.play({key},word+'!',{note:'dance'});
}

function bye() {
  changeScene('bye', `<div class="instruction"><h2>Bye, Maeve!</h2>
    <p>${lessons[lesson].goodbye}</p></div>
    ${button('Home','home','pearl')}`,rounds[favorite].word);
  sr('Bye, Maeve! '+lessons[lesson].goodbye);
  soundPlayer.play({note:'bye'},350,'Bye, Maeve!',lessons[lesson].goodbye);
}
function next() {
  if (scene === 'home') trips.menu();
  else if (inTrips()) trips.next();
  else if (inCourse()) advanceLesson();
  else if (scene === 'read') showReading(true);
  else if (scene === 'echo') {
    if (index===rounds.length-1) finishReading();
    else { index++; showReading(false); }
  }
  else if (scene === 'meet') choose();
  else if (scene === 'choose') reward();
  else if (scene === 'reward') { if (index === 2) party(); else {index++; choose();} }
  else if (scene === 'party') bye();
  else home();
}

stage.addEventListener('click', event => {
  const el = event.target.closest('button');
  if (!el || (el.dataset.action!=='sound' && performance.now()<lockedUntil)) return;
  if (inTrips()) return trips.click(el);
  if (inCourse()) return courseClick(el);
  if (el.hasAttribute('data-pick')) return pick(Number(el.dataset.pick));
  if (el.hasAttribute('data-unit')) {
    const i=Number(el.dataset.unit);
    return soundPlayer.play({key:current().parts[i].key,focus:'[data-unit="'+i+'"]'});
  }
  switch (el.dataset.action) {
    case 'lesson': return startLesson(getSetting('chapter'));
    case 'hats': return start();
    case 'cards': return startReading();
    case 'again': return startReading();
    case 'retry': return showReading(false);
    case 'guide': return readAlong(true);
    case 'next': return next();
    case 'replay': return replay();
    case 'sound':
      sparkle(el);
      return soundPlayer.play({key:lesson,focus:'.big-letter'});
    case 'help': return reward();
  }
});

princess.onclick = () => {
  if (performance.now()<lockedUntil) return;
  if (inCourse()) {sparkle(princess);return;}
  if (scene === 'read') return readAlong(true);
  if (scene === 'choose') return reward();
  sparkle(princess.querySelector('.glint'));
  if (scene === 'home') soundPlayer.play({note:'wand'},280, 'Welcome to your castle, Princess Maeve!');
  else if (scene === 'meet') soundPlayer.play({key:lesson,focus:'.big-letter'});
  else if (scene === 'party') partyHat(favorite);
  else soundPlayer.play({note:'wand'});
};
mimi.onclick = () => {
  if (performance.now()<lockedUntil) return;
  sparkle(mimi);
  if (scene === 'home' || scene === 'party') celebrate(scene === 'party');
  replay();
};

$('homeBtn').onclick = home;
$('sound').onclick = () => {
  muted = !muted;
  soundPlayer.mute(muted);
  const label = muted ? 'Turn sound on' : 'Mute sound';
  $('sound').innerHTML = icon(muted ? 'silent' : 'speaker');
  $('sound').title = label;
  $('sound').setAttribute('aria-label',label);
  if (!muted) { if (scene === 'home') soundPlayer.play({note:'wand'}); else replay(); }
};

document.addEventListener('keydown', e => {
  if (guide.open || $('listenSetup').open || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'Escape') return home();
  const direction = ['ArrowLeft','ArrowRight'].indexOf(e.key);
  if (e.code !== 'Space' && e.key !== ' ' && direction < 0) return;
  e.preventDefault();
  if (e.repeat || performance.now()<lockedUntil) return;
  if (direction < 0) next();
  else if (inTrips()) trips.arrow(direction);
  else if (scene==='journey' && activeStep.kind==='rhyme') pickRhyme(stage.querySelectorAll('[data-rhyme]')[direction]);
  else if (inCourse()) direction ? repeatStep() : goBack();
  else if (scene==='read' && direction===0) readAlong(true);
  else if (scene==='echo' && direction===0) showReading(false);
  else if (scene === 'party') partyHat((favorite + (direction ? 1 : 2)) % 3);
  else if (scene === 'choose') pick(direction);
});
document.addEventListener('visibilitychange', () => { if (document.hidden) soundPlayer.stop(); });

function packLabel() {
  $('voicePack').textContent = !alphabetVoice.installed ? 'Download A–Z'
    : alphabetVoice.active ? 'Use built-in sounds' : 'Use voice clips';
}
packLabel();
$('voicePack').onclick=async()=>{
  const button=$('voicePack');
  let saved=true;
  button.disabled=true;
  try {
    if (alphabetVoice.installed) alphabetVoice.toggle();
    else {
      $('packInfo').textContent='Downloading all 26 letters…';
      saved=await alphabetVoice.download();
    }
    $('packInfo').textContent=alphabetVoice.active
      ? 'Voice clips on.'+(saved?'':' This browser can keep them only until you close the game.')
      : 'Built-in sounds on.';
    if (guide.open && guideMode==='hats' && selected!=='mix') soundPlayer.play({key:selected});
  } catch {
    $('packInfo').textContent='Download unavailable. All built-in sounds still work.';
  } finally {
    button.disabled=false;
    packLabel();
  }
};

const groups = {abc:[...alphabet,'mix'],extra,teams};
let selected=lesson;
function showGroup(group) {
  guide.querySelectorAll('[data-group]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.group===group)));
  $('lessons').className=group;
  $('lessons').innerHTML=groups[group].map(id=>{
    const l=lessons[id];
    const detail=group==='abc'?'':`<small>${l.example}</small>`;
    return `<label class="${played(id)?'played':''}">
      <input type="radio" name="lesson" value="${id}" ${id===selected?'checked':''}>
      <span>${l.label}${detail}</span></label>`;
  }).join('');
}
function updateGuide() {
  if (guideMode==='course') return lessonChooser();
  if (guideMode!=='hats') return updateReadingGuide();
  $('go').disabled=false;
  const l=lessons[selected];
  const same=selected===lesson && !inReading() && scene!=='home' && scene!=='bye';
  $('tip').innerHTML=(selected==='mix'?'':`<b>${l.label} · ${l.example}</b> &nbsp;`)+l.tip;
  $('go').innerHTML=icon('play')+(same?'Start over':selected==='mix'?'Play Mix':'Play '+l.label);
  $('printBtn').textContent=selected==='mix'?'Print cards':'Print '+l.label+' cards';
}
$('grown').onclick=()=>{
  selected=lesson;
  draft={letters:[...picks.letters],words:[...picks.words]};
  showGroup(Object.keys(groups).find(key=>groups[key].includes(selected)));
  $('voice').checked=spoken;
  selectMode(scene==='home'||inCourse()||inTrips()?'course':inReading()?readMode:'hats');
  guide.showModal();
  guide.scrollTop=0;
};
$('modes').onclick=e=>{
  if (e.target.dataset.mode) selectMode(e.target.dataset.mode);
};
$('spellings').onclick=e=>{
  const card=e.target.closest('[data-card]');
  if (card) toggleCard(card.dataset.card);
};
$('categories').onclick=e=>{
  if (!e.target.dataset.group) return;
  const group=e.target.dataset.group;
  soundPlayer.stop();
  if (!groups[group].includes(selected)) selected=groups[group][0];
  showGroup(group);
  updateGuide();
};
$('lessons').onchange=e=>{selected=e.target.value;updateGuide();};
$('lessons').onclick=e=>{
  if (!e.target.matches('input[name=lesson]')) return;
  const key=e.target.value;
  if (key==='mix') soundPlayer.stop();
  else soundPlayer.play({key,focus:'#lessons input[value="'+key+'"] + span'});
};
$('voice').onchange=()=>{
  spoken=$('voice').checked;
  soundPlayer.narrate(spoken);
  setSetting('voice',spoken?'on':'off');
};
$('go').onclick=()=>{
  guide.close();
  if (guideMode==='course') return startLesson(selectedNumber);
  if (guideMode!=='hats') return playSelection();
  lesson=selected;
  setSetting('lesson',lesson);
  start();
};
$('closeGuide').onclick=()=>guide.close();
guide.addEventListener('click',e=>{if(e.target===guide)guide.close();});

function makePrint(){
  const ids=selected==='mix' ? roundsFor('mix',false,familiar()).map(r=>r.key) : [selected];
  const rows=ids.map(id=>{
    const l=lessons[id];
    const card=word=>`<div>${picture(word)}${word}</div>`;
    const others=roundsFor(id,true).map(r=>r.choices[1-r.correct]);
    return `<div><b>${l.label}</b>${l.example}</div>${l.words.map(card).join('')}`+
      (ids.length===1?`<div>Other hats</div>${others.map(card).join('')}`:'');
  }).join('');
  $('print').innerHTML=`<h1>Maeve’s silly hats</h1>
    <p>Cut apart the cards. Put a silly hat on a toy. Name two pictures and let Maeve point or listen as you find the matching hat together.</p>
    <div class="paper">${rows}</div>
    <p>${lessons[selected].tip}</p>`;
}
window.addEventListener('beforeprint',makePrint);
$('printBtn').onclick=()=>{makePrint();window.print();};
for (const [x,y,size] of [[35,17,32],[73,29,25],[42,58,22],[63,61,34],[10,40,31],[80,68,21],[28,74,26],[55,10,26]]) {
  const star = document.createElement('span');
  star.style.cssText = `left:${x}%;top:${y}%;font-size:${size}px;animation-delay:-${x/9}s`;
  star.innerHTML = icon('star');
  document.querySelector('.sky').append(star);
}
loadReading();
setupCourse();
home();
