export const shapes={circle:{vi:'Hình tròn',ipa:'/ˈsɜː.kəl/',plural:'circles'},square:{vi:'Hình vuông',ipa:'/skweə(r)/',plural:'squares'},rectangle:{vi:'Hình chữ nhật',ipa:'/ˈrek.tæŋ.ɡəl/',plural:'rectangles'},triangle:{vi:'Hình tam giác',ipa:'/ˈtraɪ.æŋ.ɡəl/',plural:'triangles'}};
export const colors={red:'#e53e40',green:'#32934c',blue:'#2879d7',yellow:'#f8d329',purple:'#8c48c5',pink:'#f58ab8',black:'#26222d',white:'#ffffff',orange:'#f5851f',gray:'#9b9ba6',brown:'#8a5a35'};
export const games=[
{id:'rescue',title:'Shape Rescue',count:8,skill:'Listening',icon:'🎧',steps:'Listen to the voice. Tap the matching shape.'},
{id:'spell',title:'Shape Spelling Lab',count:8,skill:'Writing',icon:'✏️',steps:'Look at the picture. Type the whole word.'},
{id:'count',title:'Shape Collector',count:8,skill:'Counting',icon:'🔢',steps:'Count only the shapes named in the question.'},
{id:'paint',title:'Magic Shape Painter',count:6,skill:'Colors + Reading',icon:'🎨',steps:'Choose a color, tap the shapes, then check your painting.'},
{id:'detect',title:'Shape Detective',count:8,skill:'Vocabulary',icon:'🔍',steps:'Look at the highlighted object. Choose its shape.'},
{id:'train',title:'Sentence Train',count:8,skill:'Grammar',icon:'🚂',steps:'Tap the four word tiles in the correct order.'},
{id:'yesno',title:'Yes or No?',count:8,skill:'Reading',icon:'💡',steps:'Read the sentence. Does it match the picture?'},
{id:'robot',title:'Build Your Shape Robot',count:6,skill:'Mixed skills',icon:'🤖',steps:'Listen or read. Pick the matching colored part to build a robot.'}];
export const objects=[['clock','circle'],['coin','circle'],['tile','square'],['window','square'],['book','rectangle'],['door','rectangle'],['pizza','triangle'],['roof','triangle']];
export const names=Object.keys(shapes),palette=Object.keys(colors);
export const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const one=a=>a[Math.floor(Math.random()*a.length)];
const pick=(a,n)=>shuffle(a).slice(0,n);
export const item=(shape=one(names),color=one(palette))=>({shape,color});
export const phrase=x=>`${['orange'].includes(x.color)?'an':'a'} ${x.color} ${x.shape}`;
export function questions(id,count){
 const targets=Array.from({length:Math.ceil(count/4)},()=>shuffle(names)).flat().slice(0,count),truths=shuffle(Array.from({length:count},(_,i)=>i%2===0));
 const objs=shuffle(objects);
 return targets.map((shape,i)=>{const t=item(shape),other=one(names.filter(n=>n!==shape));
 if(id==='rescue'){const colored=i>=4;return {t,listen:colored?`Find ${phrase(t)}.`:`It is a ${shape}.`,options:shuffle([t,...names.filter(n=>n!==shape).map(n=>item(n))]),expected:shape};}
 if(id==='spell')return {t,expected:shape};
 if(id==='count'){const n=1+Math.floor(Math.random()*6);return {t,items:shuffle([...Array.from({length:n},()=>item(shape)),...Array.from({length:3+Math.floor(Math.random()*4)},()=>item(one(names.filter(x=>x!==shape))))]),expected:String(n)};}
 if(id==='paint'){const ns=shuffle(names),mapping=Object.fromEntries(ns.map((n,j)=>[n,pick(palette,4)[0]]));const cs=pick(palette,4);ns.forEach((n,j)=>mapping[n]=cs[j]);const items=shuffle([...ns,...pick(ns,2)]);return {items,mapping,expected:items.map(n=>mapping[n]).join(',')};}
 if(id==='detect'){const [object,sh]=objs[i%objs.length];return {object,t:item(sh,t.color),options:shuffle(names),expected:sh};}
 if(id==='train'){const words=i%2===0?['It','is','a',shape+'.']:['What','shape','is','it?'];return {t,ask:i%2===1,words:shuffle(words),expected:words.join(' ')};}
 if(id==='yesno'){const colored=i>=4,yes=truths[i],wrongColor=one(palette.filter(c=>c!==t.color));const described=colored?{shape:yes?shape:(i%2?other:shape),color:yes?t.color:(i%2?t.color:wrongColor)}:{shape:yes?shape:other};return {t,prompt:colored?`It is ${phrase(described)}.`:`It is a ${described.shape}.`,expected:yes?'yes':'no'};}
 if(id==='robot'){const options=shuffle([t,item(other,t.color),item(shape,one(palette.filter(c=>c!==t.color))),item(other,one(palette.filter(c=>c!==t.color)))]);return {t,options,expected:`${t.color} ${t.shape}`,prompt:`Find ${phrase(t)}.`};}
 throw Error('Unknown game');});
}
