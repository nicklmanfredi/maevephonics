// Export the very same samples that the browser plays, with no microphone or TTS.
import {mkdirSync,writeFileSync} from 'node:fs';
import {lessons} from '../src/lessons.js';
import phonemes from '../src/phonemes.js';

const dir = new URL('../assets/sounds/', import.meta.url);
mkdirSync(dir,{recursive:true});
for(const key of Object.keys(lessons)) {
  if (key==='mix') continue;
  const samples=phonemes.render(key);
  const wav=Buffer.alloc(44+samples.length*2);
  wav.write('RIFF');
  wav.writeUInt32LE(wav.length-8,4);
  wav.write('WAVEfmt ',8);
  wav.writeUInt32LE(16,16);
  wav.writeUInt16LE(1,20);
  wav.writeUInt16LE(1,22);
  wav.writeUInt32LE(phonemes.rate,24);
  wav.writeUInt32LE(2*phonemes.rate,28);
  wav.writeUInt16LE(2,32);
  wav.writeUInt16LE(16,34);
  wav.write('data',36);
  wav.writeUInt32LE(wav.length-44,40);
  samples.forEach((sample,i)=>wav.writeInt16LE(Math.round(32767*sample),44+i*2));
  writeFileSync(new URL(key+'.wav',dir),wav);
}
