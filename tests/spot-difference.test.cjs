const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');

function boot(){
 const sandbox={Math,Set,Map,console,Date};sandbox.window=sandbox;vm.createContext(sandbox);
 for(const f of ['arcade-pressure-core.js','content/spot-difference.js','arcade-cortex.js'])vm.runInContext(read(f),sandbox,{filename:f});
 const finished=[];
 const api={ctx:{},fill(){},text(){},points(){},level(){},finish(m,d){finished.push({m,d});},notify(){},tone(){},clamp:(n,a,b)=>Math.min(b,Math.max(a,n)),rand:(a,b)=>a+Math.random()*(b-a)};
 return {sandbox,finished,api};
}
const create=(sandbox,api)=>{const e=sandbox.ORBIT_CORTEX(api)['spot-difference']();e.mode='dock';e.init();return e;};
const left=(e,index)=>{const o=e.objects[index];e.click(24+o.x,113+o.y);};

test('spot-difference keeps twelve hand-authored scenes in three tiers',()=>{
 const sandbox={Math,Set,Map,console};sandbox.window=sandbox;vm.createContext(sandbox);
 vm.runInContext(read('content/spot-difference.js'),sandbox,{filename:'content/spot-difference.js'});
 const p=sandbox.ORBIT_CONTENT['spot-difference'];
 assert.equal(p.scenes.length,12);
 assert.deepEqual(Object.keys(p.modes),['dock','orbit','deep']);
 for(const [key,mode] of Object.entries(p.modes)){
  assert.equal(mode.to-mode.from,4,key+' must keep four scenes');
  for(const scene of p.scenes.slice(mode.from,mode.to)){
   assert.equal(scene.diffs.length,5,scene.name+' keeps five differences');
   assert.ok(scene.objects.length>=12);
  }
 }
});

test('a hint highlights one real difference and only three hints exist',()=>{
 const {sandbox,api}=boot(),e=create(sandbox,api);
 assert.equal(e.maxHints,3);
 e.hint();
 assert.equal(e.hintsLeft,2);
 assert.ok(e.diffs.includes(e.hintIndex),'the hint must point at a real difference');
 assert.ok(e.hintTimer>0,'the hint must stay visible for a while');
 e.hint();e.hint();
 assert.equal(e.hintsLeft,0);
 const pinned=e.hintIndex;
 e.hint();
 assert.equal(e.hintsLeft,0,'a fourth hint must be refused');
 assert.equal(e.hintIndex,pinned,'a refused hint must not move the highlight');
});

test('a misclick costs time and ten misclicks fail the run with a rated review',()=>{
 const {sandbox,api,finished}=boot(),e=create(sandbox,api);
 const before=e.left;
 e.click(29,118);
 assert.equal(e.misses,1);
 assert.equal(e.left,before-4,'a misclick must cost four seconds');
 for(let i=1;i<10;i++)e.click(29,118);
 assert.equal(e.misses,10);
 assert.equal(finished.length,1);
 const {m,d}=finished[0];
 assert.match(m,/误点过多/);
 assert.equal(d.fail,true);
 assert.equal(d.rank,'D');
 assert.ok(d.lines.some(line=>line.startsWith('误点 10 次')));
 assert.ok(d.lines.some(line=>/^提示 \d+ \/ 3 次$/.test(line)));
 assert.ok(d.lines.some(line=>/^用时 \d+ 秒$/.test(line)));
});

test('clearing every scene settles with time, hints, misclicks and a rating',()=>{
 const {sandbox,api,finished}=boot(),e=create(sandbox,api);
 e.hint();
 for(let scene=0;scene<e.scenes.length;scene++){
  for(const index of e.diffs.slice())left(e,index);
 }
 assert.equal(finished.length,1);
 const {m,d}=finished[0];
 assert.match(m,/全部 4 幅星图勘误/);
 assert.equal(d.fail,false);
 assert.match(d.rank,/^[SABC]$/);
 assert.ok(d.lines.includes('提示 1 / 3 次'));
 assert.ok(d.lines.includes('误点 0 次'));
 assert.ok(d.lines.some(line=>/^完成 4 \/ 4 幅$/.test(line)),'the settlement must report completed scenes');
});

test('the four minute clock fails the round and the page loads the pressure kernel',()=>{
 const {sandbox,api,finished}=boot(),e=create(sandbox,api);
 e.update(241);
 assert.equal(finished.length,1);
 assert.match(finished[0].m,/时间到/);
 assert.equal(finished[0].d.fail,true);
 assert.equal(finished[0].d.rank,'D');
 const html=read('spot-difference.html');
 assert.ok(html.indexOf('arcade-pressure-core.js')<html.indexOf('arcade-cortex.js'));
});
