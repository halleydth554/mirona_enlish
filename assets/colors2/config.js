// Lesson 4 - Colors 2: pink, black, white, brown, gray, orange
// Games follow the exercises in the Lesson 4 slides (read & color, match, yes/no, write the word).
export const colors={pink:'#f58ab8',black:'#26222d',white:'#ffffff',brown:'#8a5a35',gray:'#9b9ba6',orange:'#f5851f'};
export const games=[
 {id:'read',title:'Read & Color',count:8,enabled:true,icon:'pig',steps:['Read the sentence under each picture.','Tap a color, then tap the picture to paint it.','Check your pictures.']},
 {id:'match',title:'Match It!',count:8,enabled:true,icon:'cat',steps:['Read a sentence and tap it.','Tap the picture that matches.','Match all three pictures.']},
 {id:'yesno',title:'Yes or No',count:12,enabled:true,icon:'elephant',steps:['Look at the picture.','Read the sentence.','Is it true? Tap Yes or No.']},
 {id:'spell',title:'Spell the Color',count:12,enabled:true,icon:'duck',steps:['Look at the color splash.','Tap the letters in order to write the word.','Check your word.']}
];
