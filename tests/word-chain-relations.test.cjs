const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const sandbox={window:{},Math,Set,console};
sandbox.document={getElementById:()=>null,querySelector:()=>null,createElement:()=>({style:{},setAttribute(){},appendChild(){},addEventListener(){}}),addEventListener(){}};
vm.createContext(sandbox);
for(const f of ['orbit-classics-core.js','content/word-chain.js','arcade-strategy.js'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),sandbox,{filename:f});
const api={ctx:new Proxy({},{get:()=>()=>{}}),fill(){},text(){},points(){},level(){},finish(){},notify(){},tone(){},clamp:(n,a,b)=>Math.min(b,Math.max(a,n)),rand:(a,b)=>a+Math.random()*(b-a)};
const pack=sandbox.window.ORBIT_CONTENT['word-chain'];
const engine=()=>{const e=sandbox.window.ORBIT_STRATEGY(api)['word-chain']();e.mode='master';e.init();e.pack=pack;return e;};

test('word-chain options: one correct link and two related distractors',()=>{
 const e=engine();const seen=new Set();let rounds=0;
 for(const chain of pack.chains)for(let round=0;round<chain.length-1;round++)for(let iter=0;iter<25;iter++){
  e.chain=chain;e.round=round;e.current=chain[round];
  const required=chain[round].at(-1),correct=chain[round+1];
  const wrongs=e.pickWrong(e.current,required);
  assert.equal(wrongs.length,2);
  assert.equal(new Set(wrongs).size,2);
  const options=[correct,...wrongs];
  assert.equal(new Set(options).size,3);
  for(const w of wrongs){
   assert.notEqual(w[0],required,'distractor starts with the required character: '+w);
   const rel=e.relation(w,e.current,required);
   assert.ok(['first','homophone','lookalike'].includes(rel),'unrelated distractor '+w+' for '+e.current);
   seen.add(rel);
  }
  rounds++;
 }
 assert.equal(rounds,55*25);
 assert.deepEqual([...seen].sort(),['first','homophone','lookalike']);
});

test('word-chain correct answers always follow the last-character rule',()=>{
 for(const chain of pack.chains)for(let i=0;i<chain.length-1;i++)assert.equal(chain[i].at(-1),chain[i+1][0]);
});
