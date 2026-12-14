'use strict';

// Device speech reads words. Letter sounds have their own audio path.
const soundPlayer = (() => {
  const speech = window.speechSynthesis;
  let voice, context, muted = false, narration = true, generation = 0;
  const playing = new Map();
  const sounds = new Map();

  function updateReadAlong() {
    document.getElementById('app').classList.toggle('read-along', muted || !narration || !voice);
  }
  function findVoice() {
    const english = (speech?.getVoices() || []).filter(v => v.localService && /^en\b/i.test(v.lang));
    voice = english.find(v => /Samantha/i.test(v.name))
      || english.find(v => v.default) || english.find(v => /en-US/i.test(v.lang)) || english[0];
    const info = document.getElementById('voiceInfo');
    if (info) info.textContent = voice
      ? 'Uses a voice on this device. Turn this off to keep letter sounds and read the words yourself.'
      : 'Letter sounds still play. Read the words aloud if there’s no English voice on this device.';
    updateReadAlong();
  }
  findVoice();
  speech?.addEventListener?.('voiceschanged', findVoice);

  function wake() {
    if (muted) return;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (Audio && !context) context = new Audio();
      if (context?.state !== 'running') context?.resume().catch(() => {});
    } catch { /* The visual prompts work without audio output. */ }
    if (!voice) findVoice();
  }

  function source(node, gain, start, length) {
    node.connect(gain);
    gain.connect(context.destination);
    playing.set(node,gain);
    node.onended = () => { playing.delete(node); gain.disconnect(); node.disconnect(); };
    node.start(start);
    node.stop(start + length);
  }

  function tone(hz, at, duration, volume, end = hz) {
    const note = context.createOscillator();
    const gain = context.createGain();
    note.frequency.setValueAtTime(hz, at);
    note.frequency.exponentialRampToValueAtTime(end, at + duration * .8);
    gain.gain.setValueAtTime(.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + .016);
    gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
    source(note, gain, at, duration);
  }

  const tunes = {
    wand: [784, 1046.5, 1318.5], win: [659.3, 830.6, 987.8, 1318.5],
    dance: [523.3, 659.3, 784, 1046.5, 880, 784, 659.3, 0, 587.3, 698.5, 880, 1174.7, 1046.5],
    bye: [784, 659.3, 523.3],
    dig: [0,0,0,0,0,523,784,1047,1319],
    hat: [659,784,880,1047,1319],
    sit: [330,494,0,659],
    go: [523,659,784,1047,0,988,880,698,587,523,0,0,587,698,880,1175,1047,988,1047],
    bag: [523,0,784,0,1047],
    up: [392,494,587,784,988,1175,1568]
  };
  function rustle(at,length,volume){
    const buffer=context.createBuffer(1,Math.ceil(context.sampleRate*length),context.sampleRate);
    const samples=buffer.getChannelData(0);
    let last=0;
    for(let i=0;i<samples.length;i++){
      last=.88*last+.12*(Math.random()*2-1);
      samples[i]=last*Math.sin(Math.PI*i/samples.length);
    }
    const noise=context.createBufferSource(), gain=context.createGain();
    noise.buffer=buffer;
    gain.gain.value=volume;
    source(noise,gain,at,length);
  }
  function chime(name) {
    if (!context || muted) return;
    const now = context.currentTime;
    if (name === 'boing') {
      tone(245, now, .32, .14, 630);
      tone(520, now+.105, .37, .085, 195);
      return;
    }
    if(name==='dig'){rustle(now,.38,.45);rustle(now+.72,.38,.45);}
    if(name==='up')rustle(now,2.9,.42);
    if(name==='bag')tone(260,now+.54,.47,.124,660);
    if(name==='sit')tone(225,now,.47,.11,735);
    const beat = ({go:.252,sit:.26,dig:.23,hat:.175,bag:.238,up:.28,dance:.212})[name]||.095;
    tunes[name].forEach((hz, i) => {
      if (!hz) return;
      const at = now + beat * i;
      tone(hz, at, .54, .103);
      tone(hz*2.01, at, .18, .024);
      if (name === 'dance' && i % 2 === 0) tone(hz/2, at, .35, .082);
      if (name === 'go' && i % 3 === 0) tone(hz/2, at, .54, .065);
    });
  }

  function soundBuffer(key) {
    const clip=alphabetVoice.get(key);
    const cacheKey=clip ? 'clip-'+key : key;
    if (!sounds.has(cacheKey)) {
      const samples = clip ? clip.samples : phonemes.render(key);
      const buffer = context.createBuffer(1, samples.length, clip ? clip.rate : phonemes.rate);
      buffer.getChannelData(0).set(samples);
      sounds.set(cacheKey, buffer);
    }
    return sounds.get(cacheKey);
  }
  function startBuffer(buffer) {
    const node = context.createBufferSource();
    node.buffer = buffer;
    source(node, context.createGain(), context.currentTime, node.buffer.duration);
    return Math.ceil(node.buffer.duration * 1000);
  }

  function samplesForBlend({key}) {
    const buffer=soundBuffer(key);
    const samples=buffer.getChannelData(0);
    const ratio=buffer.sampleRate/phonemes.rate;
    if (ratio===1) return samples;
    // A downloaded alphabet clip may have a different sample rate.
    const wave=new Float32Array(Math.round(samples.length/ratio));
    for (let i=0;i<wave.length;i++) {
      const p=i*ratio, j=Math.floor(p);
      wave[i]=samples[j]+((samples[j+1]??samples[j])-samples[j])*(p-j);
    }
    return wave;
  }

  // The slow, silent pass gives Maeve time to do the blending herself.
  // The model pass uses one audio buffer and follows its actual sound boundaries.
  async function sweep(parts,point,silent=false,hold=1100) {
    stop();
    const current=generation;
    if (!silent) wake();
    let timing;
    if (!silent && !muted && context) {
      const {samples,offsets,duration}=reading.blend(parts.map(samplesForBlend),phonemes.rate);
      const buffer=context.createBuffer(1,samples.length,phonemes.rate);
      buffer.getChannelData(0).set(samples);
      startBuffer(buffer);
      timing=[...offsets,duration];
    }
    for (let i=0;i<parts.length;i++) {
      const delay=timing ? timing[i+1]-timing[i] : parts[i].quick ? 300 : hold;
      point(i,delay);
      await new Promise(done=>setTimeout(done,delay));
      if (generation!==current) return false;
    }
    point(parts.length,0);
    return true;
  }

  let finishSpeech;
  function say(words,slow=false,rate) {
    if (!voice || !narration || muted) return Promise.resolve();
    return new Promise(resolve => {
      const line = new SpeechSynthesisUtterance(words);
      line.voice = voice;
      line.lang = voice.lang;
      line.rate = rate ?? (slow ? .73 : .87);
      line.pitch = 1;
      const finish = () => {
        clearTimeout(timeout);
        if (finishSpeech === finish) finishSpeech = undefined;
        resolve();
      };
      const failed = () => {
        if (finishSpeech === finish) {
          document.getElementById('app').classList.add('read-along');
          document.getElementById('voiceInfo').textContent = 'The voice could not play. You can read the picture names aloud.';
        }
        finish();
      };
      const timeout = setTimeout(() => { failed(); speech.cancel(); }, 3000 + 100*words.length);
      finishSpeech = line.onend = finish;
      line.onerror = failed;
      try { speech.speak(line); } catch { failed(); }
    });
  }

  function stop() {
    generation++;
    if (finishSpeech) { finishSpeech(); speech.cancel(); }
    for (const [node, gain] of playing) {
      // Fade the last few milliseconds so interrupting a vowel won't click.
      const now = context.currentTime;
      if (gain.gain?.cancelAndHoldAtTime) {
        gain.gain.cancelAndHoldAtTime(now);
        gain.gain.linearRampToValueAtTime(0, now + .008);
        node.stop(now + .009);
      } else node.stop();
    }
    playing.clear();
    document.querySelectorAll('.speaking').forEach(el => el.classList.remove('speaking'));
  }

  // Each speed gets a separate turn. Never concatenate isolated letter
  // sounds as a model for a word. Leave time for the child to answer.
  async function whole(word,parts,slow,point=()=>{},options={}) {
    stop();
    const current=generation;
    const audible=!muted&&!options.silent;
    if(audible)wake();
    const clip=audible && context ? await voiceBank.get(word,parts,slow) : null;
    if(current!==generation)return false;
    let duration=slow?parts.reduce((n,p)=>n+(p.quick?165:options.hold||1000),0):480;
    let spokenWord;
    if(clip) {
      const buffer=context.createBuffer(1,clip.samples.length,clip.rate);
      buffer.getChannelData(0).set(clip.samples);
      duration=startBuffer(buffer);
    }else if(audible && options.device && voice && narration) {
      spokenWord=say(word+'!',slow,slow ? .46 : .94);
    }
    if(current!==generation)return false;
    options.status?.(!audible?'silent':clip?'recording':spokenWord?'device':'parent');
    const delays=speechTiming.delays(parts,duration);
    for (let i=0;i<parts.length;i++) {
      point(i,delays[i]);
      await new Promise(done=>setTimeout(done,delays[i]));
      if(current!==generation)return false;
    }
    point(parts.length,0);
    if(spokenWord)await spokenWord;
    if(slow&&audible)await new Promise(done=>setTimeout(done,285));
    return current===generation;
  }

  // An instruction may be interrupted at any point by a tap, replay or exit.
  async function play(...sequence) {
    stop();
    if (muted) return;
    wake();
    const current = generation;
    for (const item of sequence) {
      if (current !== generation) return;
      if (typeof item === 'string') await say(item);
      else if (typeof item === 'number') await new Promise(done => setTimeout(done, item));
      else if (item.note) chime(item.note);
      else {
        const cue = document.querySelector(item.focus || '.sound-key');
        cue?.classList.add('speaking');
        if (item.key) {
          const duration = context ? startBuffer(soundBuffer(item.key)) : 0;
          await new Promise(done => setTimeout(done, duration + 125));
        } else {
          await say(item.name,item.slow);
          if (voice && narration) await new Promise(done => setTimeout(done, 100));
        }
        if (current === generation) cue?.classList.remove('speaking');
      }
    }
  }

  return {
    play, stop, wake, sweep, whole,
    mute(value) { muted = value; if (muted) stop(); updateReadAlong(); },
    narrate(value) { narration = value; updateReadAlong(); }
  };
})();
