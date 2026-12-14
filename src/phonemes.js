'use strict';

// Each entry describes an isolated US English sound. Speech synthesis in
// the browser only handles the words around it. The clips can also be
// rendered as standalone WAVs using tools/render-sounds.mjs.
const phonemes = (() => {
  const rate = 24000;
  const tau = Math.PI * 2;
  const clamp = t => Math.max(0, Math.min(1,t));
  const smooth = t => { t = clamp(t); return t*t*(3-2*t); };
  const lerp = (a,b,f) => a+(b-a)*f;
  const frameCount = ms => Math.round(ms*rate/1000);
  const aliases = {softC:'s', softG:'j', endY:'longE', highY:'longI', c:'k'};

  // Resonance targets in Hz. Time-varying targets produce the glides,
  // diphthongs and r-colored endings. Other sounds have a small offset drift.
  const ee = [316,2780,3350], ih = [450,2470,3080], ah = [842,1260,2830];
  const oo = [353,1010,2720], er = [460,1540,1830];
  const vowels = {
    a:     [465,[870,2070,2870],[815,2150,2930]],
    e:     [420,[637,2320,3010],[601,2280,2980]],
    i:     [410,ih,[477,2420,3070]],
    o:     [460,ah,[805,1230,2770]],
    u:     [410,[750,1450,2780],[707,1435,2760]],
    longA: [590,[580,2390,3080],ee,.29,.90],
    longE: [530,[345,2690,3320],ee],
    longI: [600,[871,1440,2850],ih,.27,.88],
    longO: [575,[595,1110,2700],[376,904,2660],.27,.91],
    longU: [565,[283,2800,3400],oo,.12,.48],
    oo:    [540,[370,1180,2710],oo],
    book:  [375,[488,1230,2690],[491,1290,2680]],
    oi:    [600,[592,943,2730],ih,.27,.91],
    ow:    [600,[875,1490,2860],[411,1020,2660],.25,.91],
    ar:    [610,ah,er,.31,.85],
    or:    [600,[565,943,2690],er,.27,.86],
    er:    [515,[501,1620,1940],er],
    air:   [600,[634,2300,2980],er,.24,.87],
    ear:   [575,[334,2650,3300],er,.22,.83],
    aw:    [475,[588,960,2720],[606,935,2720]],
    schwa: [240,[541,1606,2770],[559,1650,2740]],
    w: [235,[243,745,2310],[485,1250,2580],.37,.93],
    y: [222,[252,2920,3550],[505,2050,2930],.33,.94],
    r: [510,[375,1240,1720],[411,1360,1640]],
    l: [480,[371,1220,3270],[404,1300,3240]]
  };

  // One formant resonator. Normalize the cascade at DC and the noise
  // branches by bandwidth so narrow resonances don't swamp the others.
  function resonator(bandwidth, parallel=false) {
    const radius = Math.exp(-Math.PI*bandwidth/rate);
    let prev = 0, prev2 = 0;
    const squared = radius*radius;
    return (sample,hz) => {
      const b = 2*radius*Math.cos(tau*hz/rate);
      const gain = parallel ? Math.sqrt(1-squared) : 1-b+squared;
      const y = gain*sample + b*prev - squared*prev2;
      prev2 = prev; prev = y;
      return y;
    };
  }
  function noiseSource(seed) {
    let n = seed;
    return () => {
      n ^= n<<13; n ^= n>>>17; n ^= n<<5;
      return n/2147483648;
    };
  }

  // Glottal flow, aspiration, and a lip-radiation difference. Jitter and
  // shimmer vary only at pulse boundaries to keep the source continuous.
  function glottis(random) {
    let phase = 0, previous = 0, jitter = 0, amplitude = 1;
    return (pitch,breath=.018) => {
      phase += pitch*(1+jitter)/rate;
      if (phase>=1) {
        phase--; jitter=random()*.007; amplitude=1+random()*.026;
      }
      const open = phase<.43 ? .5*(1-Math.cos(Math.PI*phase/.43))
        : phase<.59 ? Math.cos(.5*Math.PI*(phase-.43)/.16) : 0;
      const flow = open*amplitude;
      const air = flow-previous + breath*random()*(.2+.8*open);
      previous = flow;
      return air;
    };
  }

  function normalize(wave, level, peakLimit=.48) {
    let peak=0, power=0;
    for (const x of wave) { peak=Math.max(peak,Math.abs(x)); power+=x*x; }
    const gain=Math.min(level/Math.sqrt(power/wave.length),peakLimit/peak);
    return wave.map(x=>x*gain);
  }
  function segment(ms, attack, release, level, sample) {
    const frames=frameCount(ms);
    const wave=new Float32Array(frames);
    for (let i=0; i<frames; i++) {
      const t=i*1000/rate;
      const u=i/(frames-1);
      const envelope=smooth(t/attack)*smooth((ms-t-1000/rate)/release);
      wave[i]=sample(u,t,i)*envelope;
    }
    return normalize(wave,level);
  }
  function join(...parts) {
    const result=new Float32Array(parts.reduce((n,part)=>n+part.length,0));
    let cursor=0;
    for (const part of parts) {result.set(part,cursor);cursor+=part.length;}
    return result;
  }
  function mix(a,b,ms=0) {
    const offset=frameCount(ms);
    const out=new Float32Array(Math.max(a.length,offset+b.length));
    out.set(a);
    b.forEach((x,i)=>{out[i+offset]+=x;});
    return out;
  }

  function voiced(random, [ms,start,end,from=.05,to=.94], {level=.108, attack=32, release=68, airy=false}={}) {
    const voice=glottis(random);
    const filters=[85,117,156,230,325].map(bw=>resonator(bw));
    let energy=0, previous=0;
    return segment(ms,attack,release,level,(u,t)=>{
      const fraction=smooth((u-from)/(to-from));
      const pitch=192+20*Math.sin(Math.PI*u)-23*u+2.1*Math.sin(.031*t);
      let x=airy ? random() : voice(pitch,.01+.035*u**5);
      for(let k=0;k<5;k++) {
        const hz=k<3?lerp(start[k],end[k],fraction):k===3?4140:4920;
        x=filters[k](x,hz);
      }
      // Compensate for spectral tilt to preserve the higher resonances
      // that distinguish e.g. ee and oo on small computer speakers.
      const low = x;
      x -= (airy ? .70 : .887)*previous;
      previous = low;
      // Smooth out changes in level as harmonics pass through a formant.
      energy += (x*x-energy)*.0019;
      return x/Math.sqrt(.000025+energy);
    });
  }
  function nasal(random,id) {
    const [hz2,hz3] = {m:[1010,2460],n:[1790,3050],ng:[2280,2700]}[id];
    const voice=glottis(random);
    const low=resonator(91), mid=resonator(130,true), high=resonator(195,true);
    return segment(600,50,75,.115,(u,t)=>{
      const s=voice(188+23*Math.sin(Math.PI*u)-15*u+1.7*Math.sin(.036*t),.005);
      return low(s,283+8*u) + (id==='m' ? .076 : .54)*mid(s,hz2) + .28*high(s,hz3);
    });
  }

  // Each triple specifies the center frequency, bandwidth and relative
  // strength of a noise band. The stop releases use separate, short bursts.
  const bands = {
    s:[[7200,2100,1],[4950,1100,.27],[9150,1750,.45]],
    sh:[[3000,1130,1],[4120,1000,.58],[5650,1800,.3]],
    f:[[1500,1600,.08],[4100,4500,.39],[8200,4400,.6]],
    th:[[1630,1050,.18],[2800,2800,.24],[5770,3100,.4],[9050,2500,.24]],
    p:[[810,600,.41],[1700,1250,.4],[4200,3200,.36]],
    t:[[4430,1800,.68],[6720,2650,.93],[8300,2400,.63]],
    k:[[1700,490,.72],[2460,720,1],[3300,1300,.29]]
  };
  function hiss(random,id,ms,level,attack,release,burst=false) {
    const parts=bands[id].map(([hz,bw,g])=>[resonator(bw,true),hz,g]);
    let previous=0;
    return segment(ms,attack,release,level,(u,t)=>{
      const noise=random();
      let out=0;
      for (const [filter,hz,g] of parts) out+=g*filter(noise,hz*(.98+.04*u));
      const raw=out;
      if (!burst) out-=(id==='th' ? .37 : .62)*previous;
      previous=raw;
      const gain=burst?Math.exp(-4.1*u):.91+.08*Math.sin(.029*t)+.045*Math.sin(.071*t);
      return out*gain;
    });
  }
  function fricative(random,key) {
    const unvoiced={v:'f',z:'s',zh:'sh',voiceTh:'th'}[key];
    const id=unvoiced||key;
    const loudness={s:.042,sh:.047,f:.060,th:.056}[id];
    const length=unvoiced?525:585;
    const noise=hiss(random,id,length,loudness*(unvoiced ? .78 : 1),54,94);
    if (!unvoiced) return noise;
    const locus={v:1080,z:1820,zh:2060,voiceTh:1580}[key];
    const buzz=voiced(random,[length,[272,locus,2840],[320,locus-70,2820]],{level:.084});
    return mix(buzz,noise);
  }
  function stop(random,key) {
    const base={b:'p',d:'t',g:'k'}[key]||key;
    const hasVoice=base!==key;
    const f2={p:925,t:1870,k:2060}[base];
    const f3=base==='k'?2490:3000;
    const burst=hiss(random,base,base==='k'?39:27,hasVoice ? .070 : .092,.6,8,true);
    if (hasVoice) {
      const closure=voiced(random,[76,[186,f2,f3],[218,f2,f3]],{level:.046,attack:18,release:9});
      const release=voiced(random,[54,[282,f2,f3],[456,lerp(f2,1560,.49),2750]],
        {level:.115,attack:6,release:33});
      return join(closure,mix(burst,release,5));
    }
    const ms={p:72,t:79,k:95}[base];
    const air=voiced(random,[ms,[465,f2,f3],[558,1540,2780]],{airy:true,level:.05,attack:7,release:ms*.7});
    return mix(burst,air,10);
  }
  function render(key) {
    const id=aliases[key]||key;
    const random=noiseSource(716031);
    let wave;
    if (vowels[id]) wave=voiced(random,vowels[id]);
    else if (['m','n','ng'].includes(id)) wave=nasal(random,id);
    else if (['p','t','k','b','d','g'].includes(id)) wave=stop(random,id);
    else if (['v','z','zh','voiceTh','s','f','th','sh'].includes(id)) wave=fricative(random,id);
    else if (id==='h') wave=voiced(random,[355,[660,1630,2900],[820,1380,2770]],{airy:true,level:.078});
    else if (id==='x') wave=mix(stop(random,'k'),hiss(random,'s',376,.048,16,75),54);
    else if (id==='q') wave=mix(stop(random,'k'),voiced(random,vowels.w),63);
    else if (id==='ch' || id==='j') {
      const hasVoice=id==='j';
      const noise=mix(hiss(random,'t',21,.074,.6,5,true),hiss(random,'sh',hasVoice?151:233,.058,6,62),8);
      wave=hasVoice ? mix(voiced(random,[178,[229,2060,3100],[395,1790,2900]],{level:.088,attack:20,release:32}),noise,26) : noise;
    } else throw new RangeError('Unknown phoneme '+key);
    const peak=wave.reduce((p,x)=>Math.max(p,Math.abs(x)),0);
    if (peak>.48) wave=wave.map(x=>x*.48/peak);
    return join(new Float32Array(frameCount(17)),wave,new Float32Array(frameCount(34)));
  }
  return {rate,render};
})();
if (typeof module!=='undefined') module.exports = phonemes;
