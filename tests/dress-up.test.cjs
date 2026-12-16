const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');

function content(){
 const sandbox={Math,Set,Map,console};sandbox.window=sandbox;vm.createContext(sandbox);
 vm.runInContext(read('content/dress-up.js'),sandbox,{filename:'content/dress-up.js'});
 return sandbox.ORBIT_CONTENT['dress-up'];
}
function boot(){
 const sandbox={Math,Set,Map,console,Date};sandbox.window=sandbox;vm.createContext(sandbox);
 for(const f of ['arcade-pressure-core.js','content/dress-up.js','arcade-final.js'])vm.runInContext(read(f),sandbox,{filename:f});
 const finished=[];
 const api={ctx:{},fill(){},text(){},points(){},level(){},finish(m,d){finished.push({m,d});},notify(){},tone(){},clamp:(n,a,b)=>Math.min(b,Math.max(a,n)),rand:(a,b)=>a+Math.random()*(b-a)};
 return {sandbox,finished,api};
}
const create=(sandbox,api)=>{const e=sandbox.ORBIT_FINAL(api)['dress-up']();e.mode='quick';e.init();return e;};
const combinations=(cb)=>{for(let a=0;a<4;a++)for(let b=0;b<4;b++)for(let c=0;c<4;c++)for(let d=0;d<4;d++)cb([a,b,c,d]);};

test('dress-up replaces the fixed answer with eight multi-dimension themes',()=>{
 const p=content();
 assert.equal(p.themes.length,8);
 assert.deepEqual(Object.keys(p.modes),['quick','standard','master']);
 for(const theme of p.themes){
  assert.equal('win' in theme,false,theme.name+' must not keep a single fixed answer');
  assert.ok(Array.isArray(theme.families)&&theme.families.length>=2,theme.name+' needs preferred families');
  assert.ok(Array.isArray(theme.tones)&&theme.tones.length>=2,theme.name+' needs preferred tones');
  assert.ok(Number.isInteger(theme.pass)&&theme.pass>=60&&theme.pass<=100,theme.name+' needs a pass line');
 }
 assert.equal(typeof p.scoreOutfit,'function','the content pack must expose the pure scorer');
});

test('every theme has at least two distinct outfits above its pass line',()=>{
 const p=content();
 for(const theme of p.themes){
  const passing=[];
  combinations(style=>{
   const r=p.scoreOutfit(theme,style);
   assert.ok(r.fit>=0&&r.fit<=100,theme.name+' fit out of range');
   assert.ok(r.color>=0&&r.color<=100,theme.name+' colour out of range');
   assert.ok(r.complete>=0&&r.complete<=100,theme.name+' completeness out of range');
   assert.ok(r.total>=0&&r.total<=100,theme.name+' total out of range');
   if(r.passed)passing.push({style:style.join(''),total:r.total});
  });
  assert.ok(passing.length>=2,theme.name+' needs at least two passing outfits, found '+passing.length);
  const distinct=new Set(passing.map(item=>item.style));
  assert.equal(distinct.size,passing.length,theme.name+' passing outfits must be distinct');
  assert.ok(passing.every(item=>item.total>=theme.pass),theme.name+' passing score must clear its pass line');
  const top=passing.map(item=>item.total).sort((a,b)=>b-a);
  assert.ok(top[0]>=theme.pass+6,theme.name+' needs a high-score outfit, best '+top[0]);
 }
});
test('clearing every theme settles with per-theme scores, attempts and a rating',()=>{
 const {sandbox,api,finished}=boot(),e=create(sandbox,api),p=sandbox.ORBIT_CONTENT['dress-up'];
 for(let stage=0;stage<e.themes.length;stage++){
  const theme=e.themes[e.stage];
  let pick=null;
  combinations(style=>{if(!pick&&p.scoreOutfit(theme,style).passed)pick=style;});
  assert.ok(pick,'no passing outfit found for '+theme.name);
  e.style=pick;
  e.submit();
 }
 assert.equal(finished.length,1);
 const {m,d}=finished[0];
 assert.match(m,/全部 4 个主题达标/);
 assert.equal(d.fail,false);
 assert.match(d.rank,/^[SABC]$/);
 assert.ok(d.lines.some(line=>line.startsWith('三项评分 契合')));
 assert.ok(d.lines.some(line=>/^提交 \d+ 次/));
 assert.ok(d.lines.some(line=>/^已完成 4 \/ 4 主题$/));
});

test('three below-pass submissions fail the run with the last score breakdown',()=>{
 const {sandbox,api,finished}=boot(),e=create(sandbox,api),p=sandbox.ORBIT_CONTENT['dress-up'];
 const theme=e.themes[0];
 let pick=null;
 combinations(style=>{if(!pick&&!p.scoreOutfit(theme,style).passed)pick=style;});
 assert.ok(pick,'every theme needs a below-pass combination to fail');
 for(let i=0;i<3;i++){e.style=pick;e.submit();}
 assert.equal(finished.length,1);
 const {m,d}=finished[0];
 assert.match(m,/连续 3 次未达及格线/);
 assert.equal(d.fail,true);
 assert.equal(d.rank,'D');
 assert.ok(d.lines.some(line=>line.startsWith('最后一次 ')));
 assert.ok(d.lines.some(line=>line.startsWith('三项评分 契合')));
});

test('the timed round and the page wiring stay honest',()=>{
 const {sandbox,api,finished}=boot(),e=create(sandbox,api);
 e.update(301);
 assert.equal(finished.length,1);
 assert.match(finished[0].m,/时间到/);
 assert.equal(finished[0].d.fail,true);
 const html=read('dress-up.html');
 assert.ok(html.indexOf('arcade-pressure-core.js')<html.indexOf('arcade-final.js'));
 const pressure=require('../arcade-pressure-core.js');
 assert.equal(pressure.pressureFor('dress-up').attempts,3);
 assert.match(read('arcade-final.js'),/scoreOutfit/,'the engine must reuse the shared scorer');
});
