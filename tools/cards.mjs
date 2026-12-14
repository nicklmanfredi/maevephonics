// Stream card content to the macOS PDF renderer.
import {lessons, pictures, alphabet, extra, teams} from '../src/lessons.js';
import {clips} from '../src/clips.js';
const order = ['m','s','f',...alphabet.filter(id=>!['m','s','f'].includes(id)),...extra,...teams];
const rows=order.map(id=>{
  const l=lessons[id];
  return {
    label:l.label, example:l.marks[l.example], position:l.position,
    cards:l.words.map(word=>{
      const {sheet,index}=pictures[word];
      return {word:l.marks[word],sheet,rect:clips[sheet][index]};
    })
  };
});
process.stdout.write(JSON.stringify(rows));
