'use strict';

// All movement uses elapsed time. A turn ends only on the parent's cue.
// Coordinates below refer to the 900 x 600 play area, not the whole window.
const tripStage=(()=>{
  const sources={
    shore:'../assets/tripsBack.png', room:'../assets/tripsRoom.png',
    doll:'../assets/tripsDolly.png', toys:'../assets/tripsToys.png'
  };
  const frames={
    beach:['shore',0,1,1254,623], runway:['shore',0,630,1254,623],
    pavilion:['room',0,1,1254,623], nursery:['room',0,630,1254,623],
    standing:['doll',89,0,400,604], riding:['doll',709,9,463,592],
    digging:['doll',56,635,477,606],
    horse:['toys',21,74,589,449], plane:['toys',640,151,601,344],
    box:['toys',27,704,570,494], bag:['toys',637,640,600,574]
  };
  const photos=[['beach','digging'],['pavilion','horse'],['runway','plane']];
  const bitmaps={};
  let loaded,canvas,ctx,frame,started,painted,word,phase;
  const pi=Math.PI, tau=2*pi;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>clamp(x)**2*(3-2*clamp(x));
  const mix=(a,b,t)=>a+(b-a)*t;
  function load(){
    // Only decode sheets once, and only if a family opens the trips.
    return loaded??=Promise.all(Object.entries(sources).map(([key,src])=>new Promise(resolve=>{
      const image=new Image();
      image.onload=()=>{bitmaps[key]=image;resolve();};
      image.onerror=resolve;
      image.src=src;
    })));
  }
  function sprite(name,x,y,height,angle=0,flip=false){
    const [sheet,sx,sy,sw,sh]=frames[name], width=height*sw/sh;
    if(!bitmaps[sheet])return;
    ctx.save();
    ctx.translate(x,y);ctx.rotate(angle);
    if(flip)ctx.scale(-1,1);
    ctx.drawImage(bitmaps[sheet],sx,sy,sw,sh,-width/2,-height,width,height);
    ctx.restore();
  }
  function background(name,w,h){
    const [sheet,x,y,width,height]=frames[name];
    if(!bitmaps[sheet])return;
    const scale=Math.max(w/width,h/height);
    ctx.drawImage(bitmaps[sheet],x,y,width,height,(w-width*scale)/2,(h-height*scale)/2,width*scale,height*scale);
  }
  function oval(x,y,rx,ry,color,angle=0){
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,tau);ctx.fillStyle=color;ctx.fill();
  }
  function gradient(x,y,w,h,...colors){
    const g=ctx.createLinearGradient(x,y,x+w,y+h);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function shadow(x,y,w){
    ctx.save();ctx.translate(x,y);ctx.scale(1,.18);
    const g=ctx.createRadialGradient(0,0,0,0,0,w);
    g.addColorStop(0,'#63253666');g.addColorStop(.65,'#63313235');g.addColorStop(1,'#69393000');
    oval(0,0,w,w,g);ctx.restore();
  }
  function sparkle(x,y,r){
    if(r<=0)return;
    ctx.save();ctx.translate(x,y);ctx.scale(r,r);
    ctx.beginPath();ctx.moveTo(0,-1);
    for(let i=0;i<4;i++){ctx.quadraticCurveTo(.12,-.13,.8,0);ctx.rotate(pi/2);}
    ctx.fillStyle='#fffde3';ctx.fill();ctx.restore();
  }
  function burst(t,x,y){
    if(t<0||t>1.25)return;
    for(let i=0;i<25;i++){
      const a=i*2.4,r=(70+i%5*32)*(1-(1-t/1.25)**3);
      sparkle(x+Math.cos(a)*r,y+Math.sin(a)*r+70*t*t,16*Math.sin(t*pi/1.25));
    }
  }
  function hat(x,y,scale,angle){
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(scale,scale);
    const straw=gradient(-100,0,210,0,'#b36025','#ffd379','#fff3b0','#ed9938','#b7571d');
    oval(0,3,161,34,'#b05e33');
    oval(0,-3,161,34,straw);
    ctx.beginPath();ctx.arc(0,-14,100,pi,2*pi);ctx.lineTo(100,-8);ctx.lineTo(-100,-8);
    ctx.fillStyle=straw;ctx.fill();
    ctx.strokeStyle='#cd783a66';ctx.lineWidth=2;
    for(let i=1;i<=7;i++){
      const w=Math.sqrt(10000-(12*i)**2);
      ctx.beginPath();ctx.moveTo(-w,-14-12*i);ctx.quadraticCurveTo(0,-12*i,w,-14-12*i);ctx.stroke();
    }
    ctx.beginPath();ctx.moveTo(-97,-39);ctx.quadraticCurveTo(-8,-23,97,-39);
    ctx.lineTo(101,-6);ctx.quadraticCurveTo(-10,17,-101,-6);
    ctx.fillStyle=gradient(0,-38,0,45,'#c21655','#ff6185','#d21b65');ctx.fill();
    for(let i=0;i<6;i++)oval(65+21*Math.cos(i*pi/3),-16+21*Math.sin(i*pi/3),15,15,'#fff9f0');
    oval(65,-16,13,13,'#ffb425');ctx.restore();
  }
  function beach(t){
    const finding=word==='dig', reveal=phase==='action';
    const dig=finding?(reveal?t:0):4, lift=ease((dig-1.14)/.79);
    const wear=!finding&&reveal?t:0, stand=ease(wear/.45);
    const scoop=dig<1.48?Math.sin(dig*2.67*pi):0;
    for(let i=0;i<9;i++)sparkle(45+i*106,-4+(i*27)%70,9*Math.sin(t*2+i*2));
    shadow(318,550,222);shadow(663,534,191);
    oval(619,534,145,23,'#c37a4677');
    if(lift){
      ctx.save();ctx.beginPath();ctx.rect(380,-200,520,744);ctx.clip();
      sprite('box',660,790-257*lift,249,Math.sin(lift*pi)*.15);
      ctx.restore();
    }
    const tilt=stand===1?0:scoop*.085;
    if(stand>.52)sprite('standing',288,551,415+20*stand);
    else sprite('digging',318,553+scoop*9,432,tilt);
    for(let j=0;j<2;j++){
      const age=dig-.26-.74*j;
      if(age<0||age>.9)continue;
      for(let i=0;i<56;i++){
        const dt=age-i%7*.024;
        const y=540+1350*dt*dt-(640+i%5*67)*dt;
        if(dt<=0||y>551)continue;
        const r=4+i%8;
        oval(485+dt*(190+i%9*48),y,r,r*.76,i%3?'#e7a05d':'#fff0ab',i*dt);
      }
    }
    if(finding)burst(dig-1.66,660,323);
    if(wear){
      const f=clamp((wear-.36)/1.26), arc=4*f*(1-f);
      // The hat springs out from a sparkle at the lock and settles over the crown.
      burst(wear-.21,664,372);
      hat(mix(662,288,ease(f)),mix(356,172,ease(f))-182*arc,ease(f*3),-.12+arc*.41);
      burst(wear-1.56,288,172);
    }else if(lift===1){
      sparkle(621,315,16+9*Math.sin(t*3));sparkle(739,398,14+8*Math.cos(t*3));
    }
  }

  function carousel(t){
    const action=phase==='action', moving=word==='go'&&action;
    const jump=word==='sit'?(action?clamp((t-.18)/1.16):0):1;
    const ride=moving?ease((t-.13)/5):0;
    const cx=mix(583,450,ease(jump)), spin=tau*ride;
    const gold=gradient(0,490,0,95,'#a84d24','#ffcb4f','#ffe68b','#b24f26');
    shadow(cx,556,465);
    oval(cx,505,407,83,'#974536');
    oval(cx,488,410,85,gold);
    oval(cx,478,392,77,gradient(cx,405,0,182,'#9a4832','#f6af6e','#ffc58a'));
    for(let i=0;i<36;i++){
      const a=(tau*i/36+spin)%tau;
      if(a<pi)oval(cx+401*Math.cos(a),492+74*Math.sin(a),5,5,'#fff9c1');
    }
    const mounts=[0,1,2,3].map(i=>{
      const a=i*pi/2+spin;
      return {i,x:cx+289*Math.sin(a),depth:Math.cos(a)};
    }).sort((a,b)=>a.depth-b.depth);
    for(const {i,x,depth} of mounts){
      const y=480+depth*55, scale=.73+.27*depth;
      const bob=(moving?Math.sin(spin*3+i)*34:0);
      const h=294*scale, foot=y-14+bob;
      shadow(x,y,170*scale);
      ctx.fillStyle=gradient(x-10,0,20,0,'#8a411c','#ffc836','#fff9c5','#de801e','#8d4111');
      ctx.fillRect(x-9,0,18,y);oval(x,y,15,6,'#e4932e');
      sprite('horse',x,foot,h,0,depth<0);
      if(i===0&&jump>0){
        const landing=foot-h*.31;
        const z=ease(jump), hop=4*jump*(1-jump);
        const dx=mix(174,x-20*scale,z),dy=mix(543,landing,z)-195*hop;
        sprite(jump<.37?'standing':'riding',dx,dy,mix(346,270*scale,z),-.13*hop,depth<0);
        if(word==='sit'&&action)burst(t-1.23,x+60,landing-20);
      }
    }
    if(!jump){shadow(174,545,150);sprite('standing',174,543,346);}
    // Scallops and bulbs follow the same angular position as the horses.
    const canopy=gradient(0,-66,0,150,'#bf244a','#ff8c96','#d9265a');
    oval(cx,-23,425,97,canopy);
    for(let i=0;i<28;i++){
      const a=(i*pi/14+spin)%tau;
      if(a>pi)continue;
      const x=cx-413*Math.cos(a),y=66*Math.sin(a),r=8+43*Math.sin(a);
      ctx.beginPath();ctx.moveTo(cx,-116);ctx.lineTo(x-r,y);ctx.lineTo(x+r,y);
      ctx.fillStyle=i%2?canopy:gradient(0,-115,0,181,'#daa048','#fff4c9','#ffa854');
      ctx.fill();
    }
    for(let i=0;i<28;i++){
      const a=(i*pi/14+spin)%tau;
      if(a>pi)continue;
      const x=cx-413*Math.cos(a),y=66*Math.sin(a),r=8+43*Math.sin(a);
      oval(x,y,r,31,'#ce7627');
      oval(x,y-6,r,31,i%2?'#ed3968':'#ffedbd');
      oval(x,y+7,7,7,Math.cos(t*4+i)>0?'#fff':'#ffd447');
    }
    if(moving&&t>3.3){
      const k=ease((t-3.3)/1.65);
      ctx.save();ctx.translate(mix(970,738,k),mix(212,170,k)+10*Math.sin(3*t));
      ctx.lineWidth=17;ctx.strokeStyle=gradient(-46,-45,90,90,'#a94c0c','#fff485','#ec9d00','#ffef65');
      ctx.beginPath();ctx.arc(0,0,51,0,tau);ctx.stroke();sparkle(-32,-38,18+8*Math.sin(t*5));
      ctx.restore();burst(t-4.52,731,161);
    }
  }

  function bunny(x,y,tilt){
    ctx.save();ctx.translate(x,y);ctx.rotate(tilt);
    const fur=gradient(-40,0,90,0,'#edac89','#fff6de','#ffefda','#efb794');
    oval(0,-53,47,60,fur);
    for(const side of [-1,1]){
      oval(side*29,-17,28,18,fur,-.24*side);
      oval(side*28,-153,20,61,fur,side*.23);
      oval(side*29,-158,11,44,'#f49897',side*.23);
    }
    oval(0,-104,62,54,fur);
    for(const side of [-1,1]){
      oval(side*26,-110,6,8,'#612a25');
      oval(side*26+2,-113,2,2,'white');
      oval(side*36,-94,13,8,'#ff9b99');
      oval(side*15,-56,17,11,'#e72a64',-side*.42);
    }
    oval(0,-98,8,6,'#b65b59');oval(0,-56,9,9,'#ff8490');ctx.restore();
  }
  function cloud(x,y,s){
    ctx.save();ctx.translate(x,y);ctx.scale(s,s);
    const g=gradient(0,-89,0,146,'#fffffa','#fff5f1','#efcde1');
    oval(0,4,167,57,g);oval(-86,-19,55,50,g);oval(5,-29,74,64,g);
    oval(78,-11,56,44,g);ctx.restore();
  }
  function bird(x,y,flap){
    ctx.save();ctx.translate(x,y);
    const angle=.82*Math.sin(flap);
    oval(5,-12,10,31,'#d59477',-angle);
    oval(0,0,31,15,'#fff7ec',.12);
    oval(-21,-10,15,15,'#fffdf3');
    oval(-38,-7,10,4,'#f5a235');
    oval(-25,-13,2.7,3,'#482644');
    oval(6,-9,13,31,'#ffddce',angle+.45);
    ctx.restore();
  }
  function airport(t){
    if(word==='bag'){
      const pack=phase==='action'?t:0, f=clamp((pack-.23)/1.21);
      shadow(242,535,175);shadow(626,526,223);
      sprite('standing',226,526,400);
      sprite('bag',637,531,303);
      bunny(mix(405,640,ease(f)),mix(538,386,ease(f))-262*4*f*(1-f),Math.sin(f*tau)*.32);
      // Paint the front lip and handle over Bunny once he lands in the bag.
      if(f>.65){
        ctx.save();ctx.beginPath();ctx.rect(485,345,340,200);ctx.clip();
        sprite('bag',637,531,303);ctx.restore();
      }
      burst(pack-1.39,637,288);
      return;
    }
    const air=phase==='action'?t:0, takeoff=ease((air-.55)/2.24);
    const climb=ease((air-1)/2.68), x=mix(327,518,ease(air/3.18));
    const y=mix(536,418,takeoff)+climb*Math.sin(air*2)*10;
    shadow(x,540,327*(1-takeoff));
    if(air>0){
      for(let i=0;i<6;i++){
        const distance=i%2===0?196:103;
        const cx=1410-(air*distance+i*493)%2280;
        cloud(cx,780-(640-i*44)*climb,.65+i*.13);
      }
    }
    if(climb>.5){
      bird(1290-(air*114)%1800,80+24*Math.sin(air*3),air*7);
      bird(1460-(air*114)%1800,28+20*Math.sin(air*3+.5),air*7+.5);
    }
    ctx.save();ctx.translate(x,y);ctx.rotate(-Math.sin(pi*takeoff)*.28-.07*takeoff);
    // The sitter is clipped by the front rim of the cockpit.
    sprite('plane',0,0,351);
    ctx.save();ctx.beginPath();ctx.rect(-174,-590,349,381);ctx.clip();
    sprite('riding',4,-49,388);
    ctx.restore();
    ctx.save();ctx.beginPath();ctx.rect(-174,-211,349,215);ctx.clip();
    sprite('plane',0,0,351);ctx.restore();
    const propeller=air?Math.cos(t*15):.87;
    oval(292,-191,12,92*Math.abs(propeller),'#64364aca');
    oval(292,-191,14,17,'#ffbd35');
    ctx.restore();
    if(air)for(let i=0;i<3;i++)cloud(1620-(air*325+i*777)%2480,845-climb*(310-i*37),1.61);
  }

  function postcards(){
    stage.querySelectorAll('[data-place] canvas').forEach((card,i)=>{
      ctx=card.getContext('2d');
      const [place,toy]=photos[i];
      background(place,540,404);shadow(270,352,200);
      if(i===1){
        ctx.fillStyle=gradient(260,0,20,0,'#b26315','#fff3a6','#b26c21');
        ctx.fillRect(260,0,20,354);
      }
      sprite(toy,270,355,i===2?232:311,i===2?-.14:0);
    });
  }
  function render(now){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const ratio=Math.min(2,window.devicePixelRatio||1,2304/w);
    if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    }
    const small=w/h<=1.1, action=phase==='action';
    const t=reduced.matches?6.5:(now-started)/1000;
    const focus=action?(reduced.matches?1:ease(t/.53)):0;
    const sky=word==='up'&&action?ease((t-.6)/2.82):0;
    ctx=canvas.getContext('2d');
    ctx.setTransform(ratio,0,0,ratio,0,0);
    const place=word==='menu'?'nursery':word==='hat'||word==='dig'?'beach':word==='go'||word==='sit'?'pavilion':'runway';
    if(sky){
      ctx.fillStyle=gradient(0,0,0,h,'#70bdea','#ace2fb','#ffe4dd');ctx.fillRect(0,0,w,h);
      ctx.save();ctx.globalAlpha=1-sky;ctx.translate(-w*sky*.18,h*sky*.66);
      background(place,w*1.22,h);ctx.restore();
    }else if(small&&word!=='menu'&&!action){
      // Keep the sand or the runway directly under the actors in a tall window.
      const dy=h*(place==='beach'?.52:1.05);
      ctx.save();ctx.translate(0,-dy);
      background(place,w,h+dy);
      ctx.restore();
    }else background(place,w,h);
    if(word==='menu'){
      const x=w*(small?.5:.14), y=h*.92;
      const size=small?Math.min(h*.365,w*.63):Math.min(w*.34,h*.58);
      shadow(x,y,size*.44);sprite('standing',x,y,size,Math.sin(t*2)*.031);
      for(let i=0;i<6;i++)sparkle(x+size*.36*(i%2===0?1:-1),y-size*(.45+.1*i),size*.04*Math.sin(i+2.6*t));
      return;
    }
    const top=small?mix(.245,.235,focus):mix(.338,.248,focus);
    const bottom=small?mix(.55,.83,focus):mix(.94,.83,focus);
    const spaceX=w*(small?.5:mix(.28,.5,focus)),spaceY=h*(top+bottom)/2;
    const scale=Math.min((bottom-top)*h/600,w*(small?.97:mix(.535,.95,focus))/900);
    ctx.translate(spaceX,spaceY);ctx.scale(scale,scale);ctx.translate(-450,-300);
    if(place==='pavilion')carousel(t);
    else if(place==='beach')beach(t);
    else airport(t);
  }
  function tick(now){
    if(!painted||now-painted>31){
      render(now);
      painted=now;
    }
    if(!reduced.matches)frame=requestAnimationFrame(tick);
  }
  function resize(){if(canvas)render(performance.now());}
  async function start(nextWord,nextPhase){
    const target=stage.querySelector('.outing-art');
    await load();
    if(!target.isConnected)return;
    canvas=target;word=nextWord;phase=nextPhase;
    if(word==='menu')postcards();
    started=performance.now();painted=0;
    window.addEventListener('resize',resize);
    tick(started);
  }
  function stop(){
    cancelAnimationFrame(frame);window.removeEventListener('resize',resize);
    canvas=ctx=null;
  }
  return {start,stop};
})();
