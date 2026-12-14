'use strict';

// Original family lessons. New sounds follow the table on pp. 8–9 of
// the supplied Parent Guide. A row is a short visit, not a copied script.
const course=(()=>{
  const newSound={1:'m s',3:'a',5:'ē',7:'t',9:'r',12:'d',14:'i',16:'th',19:'c',21:'o',23:'n',
    25:'f',27:'u',29:'l',31:'w',33:'g',34:'I',35:'sh',37:'ā',39:'h',41:'k',43:'ō',45:'v',
    48:'p',49:'ar',50:'ch',52:'e',54:'b',56:'ing',58:'ī',60:'y',62:'er',65:'oo',67:'j',69:'wh',
    71:'ȳ',74:'ū qu',75:'x z',79:'ea',88:'ai',89:'ou'};
  const taught=n=>Object.entries(newSound).filter(([at])=>+at<=n).flatMap(([,s])=>s.split(' '));
  const special={'ē':'longE','ā':'longA','ī':'longI',I:'longI','ō':'longO','ū':'longU','ȳ':'highY',
    'th':'voiceTh','qu':'q','wh':'w','ea':'longE','ai':'longA','ou':'ow','ing':'ng','s/z':'z'};
  const keyOf=s=>special[s]||s;
  const examples={'ē':'eat',I:'I',th:'this',ing:'sing',wh:'why','ȳ':'my',ea:'sea',ai:'rain',ou:'out',ar:'car',er:'her',oo:'moon'};
  const quick=new Set('b c d g h j k p t ch qu x'.split(' '));
  // Spaces separate sound buttons. A star marks small, unvoiced print.
  const spellings={
    me:'m ē',see:'s ē*e',seat:'s ē*a t',eat:'ē*a t',she:'sh ē',is:'i s/z',that:'th a t',them:'th e m',
    fill:'f i l*l',will:'w i l*l',rock:'r o c*k',wish:'w i sh',shop:'sh o p',ship:'sh i p',dish:'d i sh',
    ate:'ā t*e',made:'m ā d*e',cake:'c ā k*e',lake:'l ā k*e',kiss:'k i s*s',go:'g ō',no:'n ō',
    home:'h ō m*e',like:'l ī k*e',cup:'c u p',car:'c ar',chip:'ch i p',bee:'b ē*e',
    sing:'s i ng',ring:'r i ng',my:'m ȳ',her:'h er',moon:'m oo n',zip:'z i p',sea:'s ea',
    rain:'r ai n',tail:'t ai l',out:'ou t',loud:'l ou d',boat:'b ō*a t',coat:'c ō*a t',kite:'k ī t*e',
    game:'g ā m*e',feet:'f ē*e t',feed:'f ē*e d',feel:'f ē*e l',his:'h i s/z',sock:'s o c*k',lock:'l o c*k',
    name:'n ā m*e',nose:'n ō s/z*e',sheep:'sh ē*e p',king:'k i ng',star:'s t ar',queen:'qu ē*e n',wait:'w ai t',
    we:'w ē',hide:'h ī d*e',shell:'sh e l*l',bell:'b e l*l',hill:'h i l*l',book:'b oo k',
    snow:'s n ow',cow:'c ow',now:'n ow',fox:'f o x',night:'n igh t',play:'p l ay',day:'d ay',start:'s t ar t'
  };
  function parts(word){
    const groups=spellings[word]?.split(' ')||[...word];
    return groups.map(group=>{
      const [g,quiet='']=group.split('*');
      const key=word==='book'&&g==='oo'?'book':g==='ow'&&word==='snow'?'longO':
        g==='igh'?'longI':g==='ay'?'longA':keyOf(g);
      return {key,text:g.split('/')[0],quiet,quick:quick.has(g)};
    });
  }

  // Word to stretch | shared reading | picture to uncover | invitation.
  // The first eight stories are spoken by a grown-up. In shared reading a
  // parent reads the surrounding line and leaves the highlighted word to Maeve.
  const rows=`
am|I am a mummy!|hide|Can you peek through your fingers like Mimi?
me|Can you find me?|hide|What gave Mimi away?
in|Mimi is in the roses.|hide|Where could you hide?
she|She loves berries!|berry|Can you take a giant pretend bite?
am|I am a fluffy ram.|plop|Show me your curly horns!
me|Come sit with me.|cheese|Where is the little rat sitting?
in|A butterfly is in the garden.|hide|Flap your little wings.
she|She took a bite.|berry|What do you think it tastes like?
me|See me!|hide|What color is Mimi’s bow?
sat|Sam sat.|plop|What did Sam sit on?
rat|A rat sat.|cheese|Would you eat that seat?
ram|Sam is a ram.|plop|Can you make his horns with your hands?
eat|Time to eat!|berry|What is Mimi eating?
mat|Sam needs a mat.|plop|What did Sam sit on instead?
sit|Sit with me.|cheese|Who might nibble the seat?
that|See that rat?|cheese|Can you show me his tail?
it|Mimi bit it.|berry|What is missing from the berry?
seat|A soft seat for Sam.|plop|How would it feel if you sat there?
cat|A cat sat.|cat|How would a sleepy cat sound?
at|Look at the rat!|cheese|What is he sitting on?
mom|Mom can see me.|hide|Where is Mimi hiding?
cot|The cat has a cot.|cat|Where does the cat sleep?
ant|An ant ran.|ant|Show me how an ant walks.
man|A man saw a ram.|plop|Which animal did he see?
fit|Can it fit in a cup?|berry|Is this berry big or small?
feet|A rat has tiny feet.|cheese|Show me your tiny tiptoe steps!
run|Run to the roses!|hide|Who got there first?
fun|A picnic is fun.|cheese|What would you bring to the picnic?
fill|Fill my cup.|cup|What should we pour?
lid|Put a lid on it.|cup|What could we use to cover the cup?
we|We found a cat.|cat|Who did we find?
land|An ant can land on a leaf.|ant|Where did the ant land?
dog|The dog ran.|dog|Who ran? Can you pant like a dog?
am|I am in a garden.|hide|Who is hiding in the garden?
wish|I wish I had a star.|star|What would you wish for?
she|She hid in the roses.|hide|Who is hiding here?
ate|Mimi ate a bit.|berry|Did she finish the whole berry?
made|I made a cake.|cake|What would you put on top?
hat|I hid it in my hat.|hat|What could fit inside?
hand|I see a little hand.|hide|Can you wave to Mimi?
kiss|A kiss for the dog.|dog|Who gets a kiss?
lake|A boat is on the lake.|boat|What is floating?
go|Go to the gate.|gate|Where does the path lead?
no|No room on the seat!|plop|Who took all the space?
van|The van can go.|van|Make the van zoom by!
can|Can a cat sit here?|plop|Who is taking up all the space?
game|A game of hide and seek.|hide|Who should hide next?
cup|A bug is in my cup!|cup|What fell into the cup?
car|The car can go far.|car|Pretend to steer around a bend.
chip|A chip fell off the cheese.|cheese|Who could eat the little piece?
ship|I see a ship.|ship|Can you sway with the waves?
hen|A hen is in the nest.|nest|What might be in the nest soon?
red|I see a red berry.|berry|What color is the fruit?
bed|This is my bed.|plop|Who likes a very soft bed?
big|A big bite!|berry|How big can you open your mouth?
sing|Sing to the king.|king|Who gets to hear your song?
ring|A ring for the queen.|ring|Where would you wear it?
like|I like my kite.|kite|What could make it fly?
hide|Hide in the pink roses.|hide|Which bit of Mimi is easiest to see?
yes|Can a pig run? Yes!|pig|How does a pig say yes?
bag|A gift is in the bag.|gift|What do you think is inside?
her|See her bow.|hide|Who is wearing the bow?
star|A star in the sky.|star|Can you twinkle with your hands?
lamp|My lamp is like a star.|star|Which one lives in the sky?
moon|A moon above the castle.|moon|Is it morning or night?
bee|The bee can zip by.|bee|Which sound would it make?
jump|Jump up like a rabbit.|rabbit|Can your ears jump too?
hill|A rabbit ran up the hill.|rabbit|Which way did it run?
sheep|Where did the sheep sit?|plop|What sound does Sam make?
king|The king has a ring.|king|What else could a king wear?
my|My cake has a surprise.|cake|What is your favorite kind?
kite|My kite is up high.|kite|Can you reach it?
up|Up goes the rocket!|astronaut|What would you see from space?
queen|The queen has a pink dress.|queen|Show me a royal wave.
box|Six socks fit in a box.|box|What did we put inside?
zip|Zip it up!|zipper|What could you zip?
fox|A fox ran past the gate.|fox|Who ran past?
milk|I gave my cat milk.|cat|What did the cat drink?
sea|A boat went out to sea.|boat|Is the boat on water or land?
boat|I saw a boat. It had a sail.|boat|What helps the boat move?
coat|My coat is by the gate. Can you get it?|gate|Where did I leave my coat?
nest|A nest fell. I put it back.|nest|Where would you put it?
bell|I rang a bell. The cat ran.|cat|What did the cat hear?
shell|I held a shell to my ear.|shell|What might you hear?
sock|The dog hid a sock. I found it!|dog|Where would you look for it?
stop|We had to stop. An ant was on the path.|ant|Why did we stop?
wait|Wait for me! I will come too.|plop|Who could Sam be calling to?
rain|It began to rain. I got my umbrella.|umbrella|What kept me dry?
out|The sun came out. I shut my umbrella.|sun|Why shut the umbrella?
tail|I saw a tail. It was a rat!|cheese|What animal did I find?
loud|The dog was loud. The baby woke up.|dog|What woke the baby?
cow|I heard a moo. A cow was by the gate.|cow|What did I hear first?
now|The cake is ready now. Let’s share it!|cake|Who gets the first slice?
book|I took a book to bed. Mom read it to me.|book|Who did the reading?
wet|We got wet in the rain. Then a rainbow came out.|rainbow|What happened after the rain?
night|At night I saw the moon. A star was beside it.|moon|What was next to the moon?
start|Let’s start a game. You hide and I will count.|hide|Who is hiding?
play|Sam came to play. He sat on my pillow!|plop|What did Sam do first?
day|It was picnic day. A rat ate his seat!|cheese|How could he eat his seat?
eat|Mimi had one last berry. She saved it for Maeve to eat.|berry|Who gets the last berry?
`.trim().split('\n').map((row,i)=>{
    const [word,line,art,ask]=row.split('|');
    return {number:i+1,word,line,art,ask,parts:parts(word)};
  });
  // Prompt, matching ending, distractor. Children answer by speaking or pointing.
  // Only use pairs we can show as pictures in the game.
  const pairs=[['hat','cat','bee'],['tree','bee','cup'],['log','dog','star'],['ring','king','cup'],
    ['boat','goat','fan'],['jar','star','cat'],['dish','fish','dog'],['fox','box','pig'],
    ['mouse','house','hat'],['fun','sun','key'],
    ['lip','ship','cat'],['bake','cake','pig'],['fig','pig','moon'],
    ['swing','ring','bee'],['pan','fan','box'],['cut','nut','fan']];
  // Count completed visits, not calendar days. A requested retry comes
  // back next visit. Familiar sounds have progressively wider intervals.
  function recordVisit(previous,sounds,retry){
    const count=(previous?.count||0)+1;
    const review={...previous?.review};
    for(const s of sounds){
      const level=retry.includes(s)?0:Math.min((review[s]?.level||0)+1,4);
      review[s]={level,due:count+[1,2,4,8,15][level]};
    }
    return {count,review};
  }
  function lesson(n,progress) {
    const row=rows[n-1];
    const fresh=newSound[n]?.split(' ')||[];
    const known=taught(n);
    const focus=row.parts.map(p=>p.text).filter(symbol=>known.includes(symbol));
    const review=progress?.review||{};
    const due=known.filter(s=>review[s]?.due<=progress?.count+1)
      .sort((a,b)=>(review[a].level===0?0:1)-(review[b].level===0?0:1)||review[a].due-review[b].due);
    const sounds=[...new Set([...fresh,...due.slice(0,1),...focus,...due,...known.slice().reverse()])].slice(0,
      Math.max(n===10?3:2,fresh.length+Math.min(1,due.length)));
    const rhyme=n===10?['sat','cat','bee']:pairs[(n-5+pairs.length)%pairs.length];
    return {...row,fresh,sounds,rhyme,ear:rows[n>8?n-9:n-1]};
  }
  return {rows,lesson,parts,newSound,keyOf,examples,quick,taught,recordVisit};
})();
if(typeof module!=='undefined')module.exports=course;
