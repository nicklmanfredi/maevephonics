// Optional one-time Mac build for browsers that block local-file downloads
// or lack compressed audio support. Only public media is fetched here.
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync,existsSync,mkdirSync,renameSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {execFile,execFileSync} from 'node:child_process';
import {promisify} from 'node:util';
import {join} from 'node:path';
const require=createRequire(import.meta.url);
const root=fileURLToPath(new URL('../',import.meta.url));
const recordings=require('../src/recordings.js');
const {rows}=require('../src/course.js');
const {alphabet}=require('../src/lessons.js');
const {choices}=require('../src/reading.js');
const {tripWords}=require('../src/trips.js');
const words=[...new Set(['me','sat','am',...tripWords,...rows.map(r=>r.word),...choices.words])].filter(w=>Object.hasOwn(recordings,w));
const run=promisify(execFile);
const cache=join(root,'assets','downloaded');
const pathFor=id=>join(cache,id+'.wav');
const result=join(root,'Maeve Offline.html');
const wavOK=data=>data.length>500&&data.length<255000&&data.toString('ascii',0,4)==='RIFF'&&data.toString('ascii',8,12)==='WAVE';
const cached=id=>existsSync(pathFor(id))&&wavOK(readFileSync(pathFor(id)));
const download=async url=>(await run('/usr/bin/curl',['-fsSL','--proto','=https','--connect-timeout','5','--max-time','13',url],{encoding:'buffer',maxBuffer:500000})).stdout;
async function wordClip(w){
  const [hash]=recordings[w];
  const name='En-us-'+w+'.ogg';
  const link=hash[0]+'/'+hash+'/'+name;
  for(const suffix of [link,'transcoded/'+link+'/'+name+'.mp3']){
    try{
      const data=await download('https://upload.wikimedia.org/wikipedia/commons/'+suffix);
      const result=execFileSync('ffmpeg',['-nostdin','-loglevel','error','-protocol_whitelist','pipe',
        '-i','pipe:0','-t','3.9','-ac','1','-ar','24000','-f','s16le','pipe:1'],{input:data});
      if(result.length<2880)continue;
      const header=Buffer.alloc(44);
      header.write('RIFF');header.writeUInt32LE(result.length+36,4);header.write('WAVEfmt ',8);
      header.writeUInt32LE(16,16);header.writeUInt16LE(1,20);header.writeUInt16LE(1,22);
      header.writeUInt32LE(24000,24);header.writeUInt32LE(48000,28);
      header.writeUInt16LE(2,32);header.writeUInt16LE(16,34);
      header.write('data',36);header.writeUInt32LE(result.length,40);
      return Buffer.concat([header,result]);
    }catch{/* Other encoding or live adult model. */}
  }
}
async function install(id){
  if(cached(id))return;
  const pcm=id.startsWith('letter-')?
    await download('https://raw.githubusercontent.com/purplecomputerorg/openlettersounds/main/sounds/en-us/marin/'+id.slice(7)+'.wav'):
    await wordClip(id);
  if(!pcm||!wavOK(pcm))throw Error(id);
  mkdirSync(cache,{recursive:true});
  writeFileSync(pathFor(id),pcm);
}
let failed=0,done=0;
const queue=[...words,...alphabet.map(a=>'letter-'+a)];
const size=queue.length;
async function worker(){
  while(queue.length){
    const id=queue.shift();
    try{await install(id);done++;if(done%10===0)console.log(done+' of '+size+' voices ready');}
    catch{failed++;console.log('Unavailable:',id);}
    if(!done&&failed>=4)break;
    await new Promise(resolve=>setTimeout(resolve,150));
  }
}
console.log('Preparing whole words from Wikimedia Commons and A–Z from Purple Computer…');
await Promise.all([worker(),worker(),worker()]);
if(!words.some(cached)){
  console.error('No recordings downloaded. The original Maeve.html still works with a grown-up reading aloud.');
  process.exit(1);
}
const encode=id=>readFileSync(pathFor(id)).toString('base64');
const bank=Object.fromEntries(words.filter(cached).map(w=>[w,encode(w)]));
const clips=alphabet.every(a=>cached('letter-'+a))?Object.fromEntries(alphabet.map(a=>[a,encode('letter-'+a)])):null;
const original=readFileSync(join(root,'Maeve.html'),'utf8');
const data='<script>const embeddedWords='+JSON.stringify(bank)+', embeddedLetters='+JSON.stringify(clips)+';</script>';
writeFileSync(result+'.tmp',original.replace('</head>',data+'</head>'));
renameSync(result+'.tmp',result);
console.log('Saved Maeve Offline.html with '+Object.keys(bank).length+' spoken words'+(clips?' and A–Z.':'.'));
