'use strict';

// Optional CC0 clips from Purple Computer. Nothing is requested until a
// grown-up chooses Download. Retrieve the same set for every player.
const alphabetVoice = (() => {
  const base='https://raw.githubusercontent.com/purplecomputerorg/openlettersounds/main/sounds/en-us/marin/';
  const storage='castle.marin.v1';
  const extra={softC:'s',softG:'j'};
  let clips=null;
  let enabled=false;

  function decodeWav(bytes) {
    const data=new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
    if (bytes.length<44 || bytes.length>256000 || data.getUint32(0)!==0x52494646 ||
      data.getUint32(8)!==0x57415645) throw Error('Expected a short WAV file');
    let rate=0;
    for (let pos=12; pos+8<=bytes.length;) {
      const id=data.getUint32(pos);
      const length=data.getUint32(pos+4,true);
      pos+=8;
      if (pos+length>bytes.length) break;
      if (id===0x666d7420 && length>=16 && data.getUint16(pos,true)===1 &&
          data.getUint16(pos+2,true)===1 && data.getUint16(pos+14,true)===16) {
        rate=data.getUint32(pos+4,true);
      }
      if (id===0x64617461 && rate>=8000 && rate<=48000 && length%2===0 &&
          length>=rate*.06 && length<=rate*4) {
        const samples=new Float32Array(length/2);
        let peak=0,energy=0;
        for(let i=0;i<samples.length;i++) {
          samples[i]=data.getInt16(pos+2*i,true)/32768;
          peak=Math.max(peak,Math.abs(samples[i]));
          energy+=samples[i]**2;
        }
        if (peak<.001) throw Error('Empty recording');
        const gain=Math.min(1,.60/peak,.12/Math.sqrt(energy/samples.length));
        return {rate,samples:samples.map(x=>x*gain)};
      }
      pos+=length+(length%2);
    }
    throw Error('Expected mono PCM');
  }

  function load() {
    try {
      const packed=typeof embeddedLetters!=='undefined'&&embeddedLetters;
      const saved=packed||JSON.parse(localStorage.getItem(storage));
      if (!saved) return;
      const loaded={};
      for (const key of alphabet) loaded[key]=decodeWav(Uint8Array.from(atob(saved[key]),c=>c.charCodeAt(0)));
      clips=loaded;
      enabled=true;
      if(localStorage.getItem(storage+'.enabled')==='no')enabled=false;
    } catch { /* File URLs may have no storage. The built-in voice is always available. */ }
  }

  async function download() {
    const control=new AbortController();
    const timeout=setTimeout(()=>control.abort(),25000);
    const saved={}, loaded={}, queue=[...alphabet];
    async function worker() {
      while (queue.length) {
        const key=queue.shift();
        const response=await fetch(base+key+'.wav',{
          credentials:'omit',referrerPolicy:'no-referrer',signal:control.signal
        });
        if (!response.ok) throw Error('Unavailable');
        const bytes=new Uint8Array(await response.arrayBuffer());
        loaded[key]=decodeWav(bytes);
        let binary='';
        for (let pos=0;pos<bytes.length;pos+=8192) {
          binary+=String.fromCharCode(...bytes.subarray(pos,pos+8192));
        }
        saved[key]=btoa(binary);
      }
    }
    try {
      await Promise.all(Array.from({length:4},worker));
      clips=loaded;
      enabled=true;
      try {
        localStorage.setItem(storage,JSON.stringify(saved));
        localStorage.setItem(storage+'.enabled','yes');
        return true;
      } catch { return false; }
    } finally {
      clearTimeout(timeout);
      control.abort();
    }
  }

  load();
  return {
    get: key=>enabled && clips?.[extra[key] || key],
    get active() {return enabled;},
    get installed() {return !!clips;},
    toggle() {
      if(!clips) return;
      enabled=!enabled;
      try {localStorage.setItem(storage+'.enabled', enabled?'yes':'no');} catch {}
    },
    download,decodeWav
  };
})();
