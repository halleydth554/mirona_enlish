import test from 'node:test';
import assert from 'node:assert/strict';
import {games,questions,shapes,article,sentence} from '../assets/shapes7/config.js';
import {games as oldGames} from '../assets/shapes/config.js';
import {readFileSync} from 'node:fs';
const sql=readFileSync(new URL('../supabase/lesson7_migration.sql',import.meta.url),'utf8');
test('Migration preserves previous shape game ids and includes all Lesson 7 ids',()=>{
  assert.equal(games.length,8);
  assert.equal(Object.keys(shapes).length,8);
  for(const g of oldGames)assert(sql.includes("'shapes_"+g.id+"'"));
  for(const g of games)assert(sql.includes("'shapes7_"+g.id+"'"));
});
for(const g of games)test(g.id+' generates valid questions',()=>{
  for(let iteration=0;iteration<100;iteration++){
    const qs=questions(g.id,g.count);
    assert.equal(qs.length,g.count);
    for(const q of qs){
      assert(q.expected);
      if(g.id==='rescue'){assert.equal(new Set(q.options.map(x=>x.shape)).size,4);assert(q.options.some(x=>x.shape===q.expected));assert.equal(q.listen,sentence(q.expected));}
      if(g.id==='spell')assert.equal(q.expected,q.t.shape);
      if(g.id==='count')assert.equal(Number(q.expected),q.items.filter(x=>x.shape===q.t.shape).length);
      if(g.id==='paint')assert.equal(q.items.map(x=>q.mapping[x]).join(','),q.expected);
      if(g.id==='article')assert.equal(q.expected,article(q.t.shape));
      if(g.id==='train')assert.deepEqual(q.words.slice().sort(),q.expected.split(' ').sort());
      if(g.id==='yesno')assert.equal(q.expected,q.prompt===sentence(q.t.shape)?'yes':'no');
      if(g.id==='robot'){assert.equal(new Set(q.options.map(x=>x.color+' '+x.shape)).size,4);assert(q.options.some(x=>x.color+' '+x.shape===q.expected));}
    }
  }
});
test('a/an follows lesson grammar',()=>{
  assert.equal(sentence('oval'),'It is an oval.');
  for(const n of ['star','diamond','heart','circle','square','rectangle','triangle'])assert.equal(article(n),'a');
});
