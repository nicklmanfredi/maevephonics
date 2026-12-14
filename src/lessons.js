'use strict';

// One entry per cell in each illustration sheet. These lines invite play
// after a match. No child response is required to continue.
const pictures = {};
function sheet(name, rows) {
  rows.forEach(([word,action],index) => { pictures[word] = {sheet:name,index,action}; });
}
sheet('pictures', [
  ['moon','Howl at the moon!'], ['mouse','Squeak like a tiny mouse!'], ['mitten','Wiggle your fingers!'], ['ball','Bounce like a ball!'],
  ['sun','Stretch up to the sun!'], ['sock','Show me your wiggly toes!'], ['seal','Clap like a happy seal!'], ['duck','Waddle and quack!'],
  ['fish','Make a fish face!'], ['fan','Blow my hat off!'], ['fox','Wiggle your fox ears!'], ['cat','Meow like a kitten!']
]);
sheet('abc', [
  ['apple','Take a big crunchy bite!'],['ant','March like a tiny ant!'],['astronaut','Float in space!'],['bee','Buzz around the flowers!'],['bear','Give someone a bear hug!'],
  ['cup','Take a tiny sip!'],['car','Beep your horn!'],['cake','Blow out the candles!'],['dog','Woof like a puppy!'],['doll','Rock your doll to sleep!'],
  ['egg','Tap, tap, crack!'],['elephant','Swing your long trunk!'],['elf','Show me your pointy ears!'],['gate','Swing the gate open!'],['gift','Untie the ribbon!'],
  ['goat','Nibble some grass!'],['hat','Tip your fancy hat!'],['house','Make a roof with your hands!'],['horse','Gallop with me!'],['igloo','Shiver like you’re chilly!']
]);
sheet('ijk', [
  ['inchworm','Wiggle one finger!'],['ink','Draw a heart in the air!'],['jam','Spread some sticky jam!'],['jet','Stretch your wings!'],['jellyfish','Wobble like jelly!'],
  ['kangaroo','Hop like a kangaroo!'],['king','Give a royal wave!'],['kite','Fly high like a kite!'],['lion','Let me hear your roar!'],['lemon','Make a sour face!'],
  ['leaf','Flutter to the ground!'],['nest','Peep like a baby bird!'],['nut','Nibble like a squirrel!'],['net','Catch a butterfly!'],['octopus','Wave your eight arms!'],
  ['otter','Float on your back!'],['ox','Show me your horns!'],['pig','Oink like a piglet!'],['pear','Take a juicy bite!'],['pizza','Toss the dough up high!']
]);
sheet('qrs', [
  ['queen','Balance your crown!'],['quilt','Pretend to snore!'],['quail','Flap your little wings!'],['rabbit','Hop with me!'],['ring','Show me your sparkly ring!'],
  ['rainbow','Draw a rainbow in the air!'],['tent','Peek out of your tent!'],['tiger','Show me your claws!'],['turtle','Hide in your shell!'],['umbrella','Pitter-patter like rain!'],
  ['up','Reach way up high!'],['underpants','Underpants on my head!'],['van','Turn the steering wheel!'],['vest','Button up your vest!'],['violin','Play a tiny violin!'],
  ['watch','Tick tock like a clock!'],['web','Crawl like a spider!'],['wolf','Howl with me!'],['box','Peek out of the box!'],['six','Can we clap six times?']
]);
sheet('xyz', [
  ['yarn','Roll up a ball of yarn!'],['yo-yo','Go up and down!'],['yak','Shake your shaggy hair!'],['zipper','Zip up your coat!'],['zebra','Gallop past the castle!'],
  ['zero','Make a big round zero!'],['city','Stand tall like a tower!'],['circle','Spin one finger around!'],['cereal','Crunch, crunch, crunch!'],['giraffe','Stretch your long neck!'],
  ['gem','Make your fingers sparkle!'],['giant','Stomp like a giant!'],['key','Unlock the castle door!'],['ice cream','Lick it before it melts!'],['five','Give me a high five!'],
  ['boat','Rock on the waves!'],['nose','Wiggle your nose!'],['unicorn','Make a magical horn!'],['cube','Draw a square in the air!'],['mule','Trot down the path!']
]);
sheet('pairs', [
  ['ship','Wave to the captain!'],['cheese','Give me a cheesy grin!'],['chair','Sit on a pretend chair!'],['cherries','Pick a juicy cherry!'],['wing','Flap like a bird!'],
  ['thumb','Give me a thumbs up!'],['tooth','Brush your teeth!'],['three','Jump three times!'],['feather','Tickle your chin!'],['mother','Rock a little baby!'],
  ['father','Twirl your mustache!'],['treasure','Open the treasure chest!'],['measure','How tall are you?'],['television','Make a robot voice!'],['boot','Stomp in a puddle!'],
  ['book','Turn a pretend page!'],['foot','Tap your foot!'],['cookie','Munch a cookie!'],['coin','Drop it in a piggy bank!'],['boy','Give a big wave!']
]);
sheet('vowels', [
  ['toy','Dance like a robot!'],['cow','Moo like a cow!'],['fork','Twirl some noodles!'],['corn','Pop like popcorn!'],['star','Twinkle with both hands!'],
  ['jar','Twist the lid off!'],['ear','Cup your ear and listen!'],['deer','Make antlers with your hands!'],['beard','Stroke your fuzzy beard!'],['bird','Tweet a little tune!'],
  ['shirt','Pull on a pretend shirt!'],['nurse','Listen to a heartbeat!'],['paw','Give me your paw!'],['saw','Make a zigzag in the air!'],['banana','Peel a banana!'],
  ['sofa','Sigh and get cozy!'],['baby','Cuddle your teddy!'],['happy','Make your happiest face!'],['fly','Buzz past my ear!'],['sky','Reach for the clouds!']
]);
sheet('more', [
  ['butterfly','Flutter with your hands!'],['insect','Crawl up your arm!'],['shell','Listen for the ocean!'],
  ['chick','Peep like a chick!'],['shoe','Tap your dancing shoes!'],['raincoat','Splash in a puddle!']
]);
pictures.puppy = pictures.dog;
pictures.bunny = pictures.rabbit;

const alphabet = [...'abcdefghijklmnopqrstuvwxyz'];
const extra = ['longA','longE','longI','longO','longU','softC','softG','endY','highY'];
const teams = ['sh','ch','ng','th','voiceTh','zh','oo','book','oi','ow','ar','or','er','air','ear','aw','schwa'];
const lessons = {};

// Brackets mark exactly which letters to light up in a spoken example.
// First-sound games never use a distractor with an equivalent opening.
function add(id, label, anchor, words, action, tip, position='first', sound='') {
  const marks = {};
  const clean = s => s.replace(/[\[\]]/g,'');
  for (const marked of [anchor,...words.split(' ')]) {
    const word = clean(marked).replaceAll('_',' ');
    marks[word] = marked.replaceAll('_',' ');
  }
  lessons[id] = {
    label, example:clean(anchor), words:words.split(' ').map(w=>clean(w).replaceAll('_',' ')),
    marks, action, tip, position, sound, goodbye: 'Try it together. ' + pictures[clean(words.split(' ')[0])].action
  };
}
add('a','a','[a]lligator','[a]pple [a]nt [a]stronaut','Open wide like an alligator!','Use the short a in apple. Open your mouth wide and keep your tongue low.');
add('b','b','[b]aby','[b]all [b]ee [b]ear','Pop your lips like a bubble!','Press your lips together. Let out a tiny voiced pop, then go straight into baby.');
add('c','c','[c]ow','[c]at [c]up [c]ar','Make a quick little cough!','Hard c sounds like k. Release air at the back of your mouth. Keep it short.');
add('d','d','[d]ad','[d]uck [d]og [d]oll','Tap with your tongue!','Touch just behind your top teeth with your tongue, then release it with your voice.');
add('e','e','[e]nd','[e]gg [e]lephant [e]lf','Smile a little. Say “end.”','Use short e, as in bed. Say end slowly, listening for the very first sound.');
add('f','f','[f]airy','[f]ish [f]an [f]ox','Puff air like a little fan!','Rest your top teeth lightly on your bottom lip. Blow gently and stretch the start of fairy.','first','fff');
add('g','g','[g]o','[g]oat [g]ift [g]ate','Ready, set, go!','Use the hard g in go. Lift the back of your tongue, then release with your voice.');
add('h','h','[h]ello','[h]at [h]ouse [h]orse','Warm your hands with a breath!','Breathe out softly on your hand as you start to say hello.');
add('i','i','[i]tch','[i]gloo [i]nchworm [i]nsect','Scratch a pretend itch!','Use short i, as in sit. Keep it quick. Name the ladybug “insect” together.');
add('j','j','[j]ump','[j]am [j]et [j]ellyfish','Jump with me!','Say jump. Start with the quick voiced sound at the start of jelly.');
add('k','k','[k]ey','[k]ite [k]ing [k]angaroo','Turn the castle key!','Use a short, quiet pop at the back of your mouth. It’s the same first sound as cat.');
add('l','l','[l]ove','[l]ion [l]eaf [l]emon','Lift your tongue up high!','Touch your tongue just behind your top teeth and hold the first sound in love.');
add('m','m','[M]aeve','[m]oon [m]ouse [m]itten','Lips together. Hum with me!','Start here. Close your lips and hum mmm, then stretch the start of Maeve and mummy.','first','mmm');
add('n','n','[n]ose','[n]est [n]et [n]ut','Feel your nose buzz!','Touch the tip of your tongue behind your top teeth. Hum through your nose.');
add('o','o','[o]dd','[o]ctopus [o]tter [o]x','Open wide. Say “odd.”','Use the short o you hear in the middle of hot. Say the words in your own accent.');
add('p','p','[p]op','[p]ig [p]ear [p]izza','Pop a pretend bubble!','Press your lips together and let out a tiny puff of air. Keep it quick and quiet.');
add('q','qu','[qu]ack','[qu]een [qu]ilt [qu]ail','Quack like a duck!','Look for q with its friend u. Say a quick k sound and round your lips straight into w, as in quack.');
add('r','r','[r]ed','[r]abbit [r]ing [r]ainbow','Growl like a little bear!','Say red slowly. Let her listen or point even if she makes a different sound herself.');
add('s','s','[s]illy','[s]un [s]ock [s]eal','Hiss like a little snake!','Smile with teeth close together. Let air hiss out, sss. Wiggle your arm like a snake.','first','sss');
add('t','t','[t]op','[t]ent [t]iger [t]urtle','Tap your tongue like a drum!','Touch your tongue just behind your top teeth. Release a quick puff of air.');
add('u','u','[u]s','[u]p [u]mbrella [u]nderpants','Stretch up high!','Use short u as in up. Relax your mouth and say the start of us.');
add('v','v','[v]ery','[v]an [v]est [v]iolin','Buzz your bottom lip!','Rest your top teeth on your bottom lip. Add voice so you can feel the buzz.');
add('w','w','[w]ave','[w]atch [w]eb [w]olf','Round your lips and wave!','Pucker your lips, then glide into wave. This one is easiest to hear in a word.');
add('x','x','wa[x]','bo[x] fo[x] si[x]','Listen at the very end!','Listen for two quick sounds together, k then s. Say wax slowly and let the last s hiss.','last');
add('y','y','[y]es','[y]arn [y]o-yo [y]ak','Nod your head. Yes!','Smile and slide into yes. This is the consonant sound at the start of yellow.');
add('z','z','[z]oo','[z]ipper [z]ebra [z]ero','Buzz like a busy bee!','Put your teeth close together like s. Turn on your voice and feel the buzz.');
lessons.m.goodbye = 'Hum and tiptoe like a mouse!';
lessons.s.goodbye = 'Hiss and wiggle like a snake!';
lessons.f.goodbye = 'Make a fin and swim like a fish!';

function listen(id,label,example,words,tip,action='Listen for the sound inside!') {
  add(id,label,example,words,action,tip,'inside');
}
listen('longA','a','r[ai]n','c[a]k[e] g[a]t[e] r[ai]nbow','Long a says its name. Listen in rain, then cake. The last e in cake is quiet.');
listen('longE','e','tr[ee]','b[ee] l[ea]f k[ey]','Smile and stretch the long e in tree. The same sound can be spelled in different ways.');
listen('longI','i','b[i]k[e]','k[i]t[e] [i]ce_cream f[i]v[e]','Say bike, then five. Hear the name of the letter i in both.');
listen('longO','o','g[o]','g[oa]t b[oa]t n[o]s[e]','Round your lips as you say the long o in go.');
listen('longU','u','m[u]sic','[u]nicorn c[u]b[e] m[u]l[e]','Listen for the name of u in music. It starts with a little y glide.');
add('softC','c','[c]ent','[c]ity [c]ircle [c]ereal','Try a snake hiss!','Soft c sounds like s. Compare city with cat.');
add('softG','g','[g]ym','[g]em [g]iraffe [g]iant','Bounce like a jumping bean!','Soft g makes the same first sound as j in jump. Compare gem with goat.');
add('endY','y','sunn[y]','bab[y] pupp[y] happ[y]','Smile at the end!','Listen for a long e at the end of sunny. Here y is a vowel.','last');
add('highY','y','m[y]','fl[y] sk[y] butterfl[y]','Point up to the sky!','Listen for long i at the end of my. It can be spelled with y.','last');
listen('sh','sh','[sh]oe','[sh]ip fi[sh] [sh]ell','Round your lips a little and make a quiet shushing sound.','Shush a sleepy mummy!');
add('ch','ch','[ch]in','[ch]eese [ch]air [ch]erries','Chug like a little train!','Start with the quick sound at the beginning of chin. Keep it short.');
add('ng','ng','si[ng]','ri[ng] ki[ng] wi[ng]','Sing and hold the end!','Hold the last sound of sing. Let it hum through your nose. Stop before adding a hard g.','last');
listen('th','th','[th]in','[th]umb too[th] [th]ree','Rest your tongue lightly between your teeth. Blow air gently, as in thin.','Feel a little puff of air!');
listen('voiceTh','th','[th]is','fea[th]er mo[th]er fa[th]er','Try the th in this. Your tongue stays in the same place as thin, with your voice turned on.');
listen('zh','s','vi[s]ion','trea[s]ure mea[s]ure televi[s]ion','Find the soft buzzing sound in the middle of vision. Try sh with your voice turned on.');
listen('oo','oo','sp[oo]n','m[oo]n t[oo]th b[oo]t','Round your lips and stretch the oo in spoon.');
listen('book','oo','w[oo]l','b[oo]k f[oo]t c[oo]kie','Say wool, then book. This is a shorter, more relaxed oo than in moon.');
listen('oi','oi','n[oi]se','c[oi]n t[oy] b[oy]','Let your mouth glide from round to a smile. Hear the matching sound in oi and oy.');
listen('ow','ow','cl[ou]d','c[ow] m[ou]se h[ou]se','Listen to the vowel as you say cloud. Start wide and round your lips at the end.');
listen('ar','ar','p[ar]k','c[ar] st[ar] j[ar]','Stretch the sound in park. Use your family’s usual pronunciation of r.');
listen('or','or','d[oor]','h[or]se f[or]k c[or]n','Listen to the end of door and the middle of corn.');
listen('er','er','h[er]','b[ir]d sh[ir]t n[ur]se','Say her, bird and nurse. Different spellings can make the same sound.');
listen('air','air','h[air]','b[ear] p[ear] ch[air]','Point to your hair. Listen for its vowel sound in bear and chair.');
listen('ear','ear','n[ear]','[ear] d[eer] b[ear]d','Listen for the sound in near. Compare ear and air if they differ in your accent.');
listen('aw','aw','y[aw]n','p[aw] s[aw] b[a]ll','Give a big yawn. Try paw and ball. Use your own accent for these vowels.');
listen('schwa','a','[a]bout','b[a]nana sof[a] pizz[a]','Listen for the little relaxed uh in the first part of about. This quiet vowel is called schwa.');
lessons.mix = {label:'Mix',tip:'Match a spoken word to one of two letters. This uses three different letters per game. Try it after the single letters are familiar.',goodbye:'Put a sock on your head and hiss!'};

function shuffle(list) {
  const result = [...list];
  for (let i=result.length-1; i>0; i--) {
    const j = Math.floor(Math.random()*(i+1));
    [result[i],result[j]] = [result[j],result[i]];
  }
  return result;
}

function roundsFor(lesson, firstGame, familiar=[]) {
  const mixed = lesson === 'mix';
  const pool = familiar.length >= 3 ? familiar : ['m','s','f'];
  const keys = mixed ? shuffle(pool).slice(0,3) : [lesson,lesson,lesson];
  const words = mixed ? keys.map(key => shuffle(lessons[key].words)[0])
    : firstGame ? lessons[lesson].words : shuffle(lessons[lesson].words);
  // These short, familiar foils are checked against each listening task.
  const foils = shuffle(['cat','dog','sun','duck','pig','hat','cup','jet','fish','fox','box','ball','moon','sock']
    .filter(word => !words.includes(word) && word[0] !== lesson &&
      !({c:['cup'],k:['cat','cup'],q:['cat','cup'],x:['fox','box'],softC:['sun','sock'],softG:['jet'],
        sh:['fish'],aw:['dog','ball'],oo:['moon'],ng:['sun'],zh:['jet']}[lesson] || []).includes(word)));
  if (firstGame && lesson === 'm') foils.unshift(...foils.splice(foils.indexOf('duck'),1));
  const positions = shuffle([0,1,Math.random()<.5 ? 0 : 1]);
  const guesses = firstGame ? [false,true,false] : shuffle([false,true,Math.random()<.5]);
  return words.map((word,index) => {
    const key=keys[index], correct=positions[index];
    const others = pool.filter(k => k !== key && !['ck','kc','cq','qc','kq','qk','gj','jg','cs','sc'].includes(key+k));
    const alt = shuffle(others)[0] || (key==='m'?'s':'m');
    const choices = mixed ? [key,alt] : [word,foils[index]];
    if (correct===1) choices.reverse();
    return {key,word,choices,correct,hat:mixed||guesses[index] ? word : foils[index]};
  });
}

if (typeof module !== 'undefined') module.exports = {lessons,pictures,roundsFor,alphabet,extra,teams};
