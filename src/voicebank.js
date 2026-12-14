'use strict';

// Play a whole recording twice, preserving the movement from sound to sound.
// A time-domain overlap-add stretcher aligns neighboring waveform cycles.
// Keep the onset and release of stops (p, t, …) at their original speed.
const speechTiming=(()=>{
  function trim(wave,rate){
    let peak=0;
    for(const x of wave) peak=Math.max(peak,Math.abs(x));
    if(peak<.003 || wave.length>rate*10) throw Error('Please try recording again');
    let a=0,b=wave.length;
    while(Math.abs(wave[a])<peak*.013)a++;
    while(Math.abs(wave[b-1])<peak*.013)b--;
    a=Math.max(0,a-Math.floor(.025*rate));
    b=Math.min(wave.length,b+Math.floor(.045*rate));
    if(b-a<rate*.04)throw Error('Too short');
    const gain=Math.min(.73/peak,10);
    return {samples:wave.slice(a,b).map(x=>x*gain),rate};
  }
  function lengthen(clip,parts){
    const {samples:s,rate}=clip;
    const n=s.length, time=x=>Math.round(rate*x);
    const start=parts[0].quick?Math.min(n*.23,time(.095)):time(.018);
    const tail=parts.at(-1).quick?Math.min(n*.34,time(.16)):time(.045);
    const mid=n-start-tail;
    const wanted=time(.78*parts.filter(p=>!p.quick).length);
    const factor=Math.max(1.25,Math.min(3.3,wanted/mid));
    const hop=time(.016), radius=time(.008);
    if(mid<4*hop)return clip;
    const added=Math.round(mid*(factor-1));
    const out=new Float32Array(n+added);
    out.set(s.subarray(0,hop));
    let prev=0;
    for(let t=hop;t<out.length;t+=hop){
      const expected=Math.round(t<=start?t:t>start+mid*factor?t-added:start+(t-start)/factor);
      let pos=expected;
      if(t>start && t<start+mid*factor && expected+2*hop+radius<n){
        let best=-Infinity;
        for(let k=Math.max(0,expected-radius);k<=expected+radius;k+=2){
          let dot=0,power=.0000001;
          for(let j=0;j<hop;j+=5){
            const x=s[prev+hop+j],y=s[k+j];
            dot+=x*y;
            power+=x*x+y*y;
          }
          const score=2*dot/power-.035*Math.abs(k-expected)/radius;
          if(score>best){pos=k;best=score;}
        }
      }
      for(let j=0;j<hop && t+j<out.length;j++){
        const a=s[prev+hop+j]??0, b=s[pos+j]??0;
        const f=(1-Math.cos(Math.PI*j/hop))*.5;
        out[t+j]=a+(b-a)*f;
      }
      prev=pos;
    }
    return {samples:out,rate};
  }
  function delays(parts,duration) {
    const holds=parts.filter(p=>!p.quick).length;
    const quick=Math.min(155,duration/parts.length);
    const hold=(duration-(parts.length-holds)*quick)/(holds||1);
    return parts.map(p=>!holds?duration/parts.length:p.quick?quick:hold);
  }
  return {trim,lengthen,delays};
})();
if(typeof module!=='undefined')module.exports=speechTiming;

const voiceBank=(()=>{
  const audio=new Map(), slow=new Map(), prefix='castle.whole.2.';
  const filename=word=>'En-us-'+word+'.ogg';
  const url=(word,mp3=false)=>{
    const [hash]=recordings[word];
    const path=hash[0]+'/'+hash+'/'+filename(word);
    return 'https://upload.wikimedia.org/wikipedia/commons/'+(mp3?'transcoded/'+path+'/'+filename(word)+'.mp3':path);
  };
  function saved(id) {
    if(typeof embeddedWords!=='undefined' && Object.hasOwn(embeddedWords,id))return embeddedWords[id];
    try {return localStorage.getItem(prefix+id);} catch {return null;}
  }
  const has=id=>audio.has(id)||!!saved(id);
  let decoder, sessionOnly=false;
  async function decode(bytes){
    // A portable Mac build embeds standard mono PCM files. This also works
    // in web views that cannot access the operating system's media codecs.
    if(bytes.byteLength>44&&new DataView(bytes).getUint32(0)===0x52494646){
      const {samples,rate}=alphabetVoice.decodeWav(new Uint8Array(bytes));
      return speechTiming.trim(samples,rate);
    }
    if(!decoder)decoder=new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(1,1,24000);
    const buf=await decoder.decodeAudioData(bytes.slice(0));
    return speechTiming.trim(buf.getChannelData(0),buf.sampleRate);
  }
  async function keep(id,bytes){
    if(bytes.byteLength>450000)throw Error('Clip too long');
    const clip=await decode(bytes);
    const data=new Uint8Array(bytes);
    let binary='';
    for(let i=0;i<data.length;i+=8192)binary+=String.fromCharCode(...data.subarray(i,i+8192));
    audio.set(id,clip);
    slow.clear();
    try {localStorage.setItem(prefix+id,btoa(binary));}
    catch {sessionOnly=true;}
  }
  function remove(id){
    audio.delete(id);slow.clear();
    try{localStorage.removeItem(prefix+id);}catch{}
  }
  async function load(id){
    if(!audio.has(id)){
      const raw=saved(id);
      if(!raw)return null;
      try{
        const wave=await decode(Uint8Array.from(atob(raw),c=>c.charCodeAt(0)).buffer);
        audio.set(id,wave);
      }catch {remove(id);}
    }
    return audio.get(id);
  }
  async function get(word,parts,stretch){
    if(stretch && has('slow-'+word))return load('slow-'+word);
    const clip=await load('fast-'+word)||await load(word);
    if(!clip||!stretch)return clip;
    if(!slow.has(word))slow.set(word,speechTiming.lengthen(clip,parts));
    return slow.get(word);
  }
  let running;
  async function download(words,report){
    if(running)return running;
    const ids=[...new Set(words)].filter(w=>Object.hasOwn(recordings,w));
    const queue=ids.filter(w=>!has(w));
    let processed=ids.length-queue.length;
    const status=()=>report({processed,total:ids.length,ready:ids.filter(has).length,sessionOnly});
    status();
    let preferMP3=!document.createElement('audio').canPlayType('audio/ogg; codecs="vorbis"');
    let failures=0;
    async function worker(){
      while(queue.length){
        const word=queue.shift();
        for(const mp3 of [preferMP3,!preferMP3]){
          const controller=new AbortController();
          const timer=setTimeout(()=>controller.abort(),6500);
          try{
            const res=await fetch(url(word,mp3),{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});
            if(res.ok){
              await keep(word,await res.arrayBuffer());
              preferMP3=mp3;
              break;
            }
          }catch { /* Try the other encoding. Keep earlier downloads. */ }
          finally{clearTimeout(timer);}
        }
        failures=has(word)?0:failures+1;
        if(failures>=5)queue.length=0;
        processed++;status();
        if(queue.length)await new Promise(done=>setTimeout(done,140));
      }
    }
    running=Promise.all([worker(),worker(),worker()]).finally(()=>{running=null;});
    return running;
  }
  return {get,has,download,filename,keep,remove,load,url,get sessionOnly(){return sessionOnly;}};
})();
