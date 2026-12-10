// Lesson 5 - Review Colors: red, green, blue, yellow, purple, pink, black, white, orange, gray, brown
// Exercises follow the Lesson 5 slides, extended with typing and sentence-building tasks.
export const colors={
  red:'#e53e40',green:'#32934c',blue:'#2879d7',yellow:'#f8d329',purple:'#8c48c5',pink:'#f58ab8',
  black:'#26222d',white:'#ffffff',orange:'#f5851f',gray:'#9b9ba6',brown:'#8a5a35'
};

export const games=[
 {id:'circle',title:'Look & Circle',count:8,enabled:true,icon:'bear',accent:'#e0508e',skill:'Reading + Listening',
  steps:['Look at the picture and read the words.','Or listen and find the matching picture.','Tap the correct answer.']},
 {id:'yesno',title:'True or False?',count:8,enabled:true,icon:'horse',accent:'#2f8f6a',skill:'Reading',
  steps:['Look at the picture with three animals.','Read the sentence carefully. Watch for the word "not"!','Is it true? Tap Yes or No.']},
 {id:'write',title:'Look & Write',count:8,enabled:true,icon:'duck',accent:'#e8a317',skill:'Spelling',
  steps:['Look at the picture.','Write one word: a color or an animal.','Look at the word box for help.']},
 {id:'build',title:'Sentence Builder',count:6,enabled:true,icon:'frog',accent:'#2879d7',skill:'Making sentences',
  steps:['Read the task.','Tap the word tiles in the right order.','Some tiles are extra. Do not use them!']},
 {id:'answer',title:'Answer Me!',count:6,enabled:true,icon:'cat',accent:'#8c48c5',skill:'Writing sentences',
  steps:['Look at the picture.','Read the short sentence.','Write one word: a color or an animal.']},
 {id:'story',title:'Story Time',count:6,enabled:true,icon:'bird',accent:'#e5642b',skill:'Reading comprehension',
  steps:['Read the short story. You can listen too.','Read the question.','Tap the best answer.']},
 {id:'animal',title:'Animal Friends Quiz',count:10,enabled:true,icon:'cat',accent:'#0f8b8d',skill:'Animals + Sentences',
  steps:['Look, listen or read the clue.','Tap the answer, or write one word.','Look at the word box for help.']}
];

// "Brown Bear, Brown Bear, What Do You See?" chain (Exercise 6)
export const CHAIN=[
 {c:'brown',n:'bear'},{c:'red',n:'bird'},{c:'yellow',n:'duck'},{c:'blue',n:'horse'},{c:'green',n:'frog'},
 {c:'purple',n:'cat'},{c:'white',n:'dog'},{c:'orange',n:'fish',label:'goldfish'},{c:'black',n:'sheep'},
 {label:'teacher',n:'teacher',end:true}
];

// Short reading passages (Exercise 3 style). art: [shape, color(s)]
export const PASSAGES=[
 {title:'Tom\'s ball',art:['ball',['blue','orange']],
  text:['Tom has a ball.','The ball is big.','It is blue and orange.','Tom loves his ball.'],
  qs:[{q:'What does the boy have?',o:['a car','a ball','a toy monkey'],a:1},
      {q:'The ball is …',o:['red and blue','blue and orange','yellow and pink'],a:1},
      {q:'What is the boy\'s name?',o:['Nick','Tom','Matt'],a:1}]},
 {title:'Mia\'s kite',art:['kite',['pink','yellow']],
  text:['Mia has a kite.','The kite is small.','It is pink and yellow.','Mia likes her kite.'],
  qs:[{q:'What does the girl have?',o:['a kite','a ball','a doll'],a:0},
      {q:'The kite is …',o:['green and white','pink and yellow','black and gray'],a:1},
      {q:'What is the girl\'s name?',o:['Anna','Lily','Mia'],a:2}]},
 {title:'Ben\'s car',art:['car',['red','white']],
  text:['Ben has a car.','The car is fast.','It is red and white.','Ben loves his car.'],
  qs:[{q:'What does the boy have?',o:['a bike','a kite','a car'],a:2},
      {q:'The car is …',o:['red and white','blue and green','brown and gray'],a:0},
      {q:'What is the boy\'s name?',o:['Sam','Ben','Jack'],a:1}]},
 {title:'Lily\'s umbrella',art:['umbrella',['purple','orange']],
  text:['Lily has an umbrella.','The umbrella is new.','It is purple and orange.','Lily likes her umbrella.'],
  qs:[{q:'What does the girl have?',o:['an umbrella','an apple','a cup'],a:0},
      {q:'The umbrella is …',o:['pink and black','purple and orange','brown and white'],a:1},
      {q:'Lily likes her …',o:['umbrella','ball','star'],a:0}]},
 {title:'Brown Bear',art:['bear',['brown']],
  text:['Brown bear, brown bear.','What do you see?','I see a red bird looking at me.'],
  qs:[{q:'What does the brown bear see?',o:['a red bird','a blue horse','a green frog'],a:0},
      {q:'What color is the bird?',o:['yellow','red','white'],a:1},
      {q:'The bear sees a blue horse.',o:['True','False'],a:1}]}
];

// Animal Friends: [english, emoji, tiếng Việt, clue]
export const ZOO=[
 ['bear','🐻','con gấu','It is big. It loves honey.'],['bird','🐦','con chim','It can fly and sing.'],
 ['duck','🦆','con vịt','It says quack, quack.'],['horse','🐴','con ngựa','It can run fast. You can ride it.'],
 ['frog','🐸','con ếch','It can jump. It says ribbit.'],['cat','🐱','con mèo','It says meow.'],
 ['dog','🐶','con chó','It says woof, woof.'],['goldfish','🐠','cá vàng','It can swim. It is a small pet.'],
 ['sheep','🐑','con cừu','It says baa. It has soft wool.'],['goat','🐐','con dê','It has two horns and a beard.'],
 ['mouse','🐭','con chuột','It is very small. It likes cheese.'],['lion','🦁','sư tử','It is the king of the jungle.'],
 ['tiger','🐯','con hổ','It is orange with black stripes.'],['crocodile','🐊','cá sấu','It has a long mouth and many teeth.'],
 ['monkey','🐵','con khỉ','It can climb. It likes bananas.'],['fox','🦊','con cáo','It is orange and has a big tail.'],
 ['elephant','🐘','con voi','It is very big. It has a long nose.'],['ant','🐜','con kiến','It is tiny. It has six legs.']
];
