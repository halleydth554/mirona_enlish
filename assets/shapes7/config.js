import {colors, palette, shuffle, shapes as review} from '../shapes/config.js';
export {colors, palette};
export const shapes = {...review,
 oval:{vi:'Hình bầu dục',ipa:'/ˈoʊ.vəl/',plural:'ovals'},
 star:{vi:'Hình ngôi sao',ipa:'/stɑːr/',plural:'stars'},
 diamond:{vi:'Hình thoi',ipa:'/ˈdaɪ.mənd/',plural:'diamonds'},
 heart:{vi:'Hình trái tim',ipa:'/hɑːrt/',plural:'hearts'}
};
export const names=['oval','star','diamond','heart'];
const all=Object.keys(shapes);
export const article=n=>/^[aeiou]/i.test(n)?'an':'a';
export const sentence=n=>`It is ${article(n)} ${n}.`;
export const games=[
{id:'rescue',title:'Moon Mission',count:8,skill:'Listening',icon:'🎧',steps:'Listen, then tap the shape you hear.'},
{id:'spell',title:'Space Spelling',count:8,skill:'Writing',icon:'✏️',steps:'Look at the shape. Type its name.'},
{id:'count',title:'Star Collector',count:8,skill:'Counting',icon:'🔢',steps:'Count only the shapes named in the question.'},
{id:'paint',title:'Galaxy Painter',count:6,skill:'Colors + Reading',icon:'🎨',steps:'Choose a color and paint the matching shapes.'},
{id:'article',title:'A or AN?',count:8,skill:'Grammar',icon:'🪄',steps:'Look at the shape and choose a or an.'},
{id:'train',title:'Sentence Rocket',count:8,skill:'Grammar',icon:'🚀',steps:'Tap the word tiles in the correct order.'},
{id:'yesno',title:'Alien Detective',count:8,skill:'Reading',icon:'👽',steps:'Read the sentence. Does it match the shape?'},
{id:'robot',title:'Build a Constellation',count:6,skill:'Mixed skills',icon:'✨',steps:'Listen or read. Choose the correct colored shape.'}
];
const one=a=>a[Math.floor(Math.random()*a.length)];
const pick=(a,n)=>shuffle(a).slice(0,n);
const item=(shape=one(names),color=one(palette))=>({shape,color});
const phrase=x=>`${article(x.color)} ${x.color} ${x.shape}`;
export function questions(id,count){
 const targets=Array.from({length:Math.ceil(count/4)},()=>shuffle(names)).flat().slice(0,count);
 const truths=shuffle(Array.from({length:count},(_,i)=>i%2===0));
 return targets.map((shape,i)=>{
   const t=item(shape), other=one(all.filter(n=>n!==shape));
   if(id==='rescue')return {t,listen:sentence(shape),options:shuffle([t,...pick(all.filter(n=>n!==shape),3).map(n=>item(n))]),expected:shape};
   if(id==='spell')return {t,expected:shape};
   if(id==='count'){const n=1+Math.floor(Math.random()*6);return {t,items:shuffle([...Array.from({length:n},()=>item(shape)),...Array.from({length:4},()=>item(one(all.filter(x=>x!==shape))))]),expected:String(n)};}
   if(id==='paint'){const ns=shuffle(names),cs=pick(palette,4),mapping=Object.fromEntries(ns.map((n,j)=>[n,cs[j]])),items=shuffle([...ns,...pick(ns,2)]);return {items,mapping,expected:items.map(n=>mapping[n]).join(',')};}
   if(id==='article'){const target=i%2===0?'oval':one(all.filter(n=>n!=='oval'));return {t:item(target),expected:article(target)};}
   if(id==='train'){const ask=i%2===1,words=ask?['What','shape','is','it?']:['It','is',article(shape),shape+'.'];return {t,ask,words:shuffle(words),expected:words.join(' ')};}
   if(id==='yesno'){const yes=truths[i];return {t,prompt:sentence(yes?shape:other),expected:yes?'yes':'no'};}
   if(id==='robot'){const color=one(palette.filter(c=>c!==t.color));return {t,options:shuffle([t,item(other,t.color),item(shape,color),item(other,color)]),expected:`${t.color} ${shape}`,prompt:`Find ${phrase(t)}.`};}
   throw Error('Unknown game');
 });
}
