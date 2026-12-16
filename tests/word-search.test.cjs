const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');

function boot(){
 const sandbox={Math,Set,Map,console,Date};sandbox.window=sandbox;vm.createContext(sandbox);
 for(const f of ['arcade-pressure-core.js','content/word-search.js','arcade-more.js'])vm.runInContext(read(f),sandbox,{filename:f});
 const finished=[];
 const api={ctx:{},fill(){},text(){},points(){},level(){},finish(m,d){finished.push({m,d});},notify(){},tone(){},clamp:(n,a,b)=>Math.min(b,Math.max(a,n)),rand:(a,b)=>a+Math.random()*(b-a)};
 return {sandbox,finished,api};
}
const create=(sandbox,api)=>{const e=sandbox.ORBIT_MORE(api)['word-search']();e.mode='space';e.init();return e;};

test('word-search keeps three themes with sixteen words each and a random subset',()=>{
 const sandbox={Math,Set,Map,console,Date};sandbox.window=sandbox;vm.createContext(sandbox);
 vm.runInContext(read('content/word-search.js'),sandbox,{filename:'content/word-search.js'});
 const pack=sandbox.ORBIT_CONTENT['word-search'];
 assert.deepEqual(Object.keys(pack.modes),['space','ocean','city']);
 let total=0;
 for(const [key,cfg] of Object.entries(pack.modes)){
  assert.equal(cfg.words.length,16,key+' must keep sixteen words');
  total+=cfg.words.length;
  assert.ok(cfg.count<cfg.words.length,key+' must not reveal the whole bank in one run');
  assert.ok(cfg.seconds>0,key+' needs a timeout');
 }
 assert.equal(total,48,'word-search keeps forty-eight words');
});

test('a hint highlights one un-found word and is limited to three uses',()=>{
 const {sandbox,api}=boot(),e=create(sandbox,api);
 assert.equal(e.maxHints,3);
 e.hint();
 assert.equal(e.hintsUsed,1);
 assert.ok(Array.isArray(e.hintCells)&&e.hintCells.length>=3,'the hint must expose the first letter and direction');
 assert.match(e.hintArrow,/^[→←↑↓↗↘↙↖]$/,'the hint must report a direction');
 const hinted=e.hintCells;
 e.hint();e.hint();
 assert.equal(e.hintsUsed,3);
 e.hint();
 assert.equal(e.hintsUsed,3,'a fourth hint must be refused');
 assert.equal(e.hintCells,hinted,'refused hints must not move the highlight');
});

test('finding every word settles with time, hint count and a rating',()=>{
 const {sandbox,api,finished}=boot(),e=create(sandbox,api);
 e.hint();
 for(const p of e.positions.slice()){
  const first=p.cells[0],last=p.cells[p.cells.length-1];
  e.click(e.ox+first[0]*e.cell+e.cell/2,e.oy+first[1]*e.cell+e.cell/2);
  e.click(e.ox+last[0]*e.cell+e.cell/2,e.oy+last[1]*e.cell+e.cell/2);
 }
 assert.equal(e.found.size,e.words.length,'every placed word must be findable');
 assert.equal(finished.length,1);
 const {m,d}=finished[0];
 assert.equal(m,'全部单词找齐！');
 assert.equal(d.fail,false);
 assert.match(d.rank,/^[SABC]$/);
 assert.ok(d.lines.some(line=>/^用时 \d+ 秒$/.test(line)));
 assert.ok(d.lines.includes('提示 1 / 3 次'),'the settlement must report how many hints were used');
 assert.ok(d.lines.includes('找到 '+e.words.length+' / '+e.words.length+' 词'));
});

test('the 150 second clock fails the round with a D rating',()=>{
 const {sandbox,api,finished}=boot(),e=create(sandbox,api);
 e.update(151);
 assert.equal(finished.length,1);
 const {m,d}=finished[0];
 assert.match(m,/寻词时间结束/);
 assert.equal(d.fail,true);
 assert.equal(d.rank,'D');
 assert.ok(d.lines.includes('提示 0 / 3 次'));
});

test('the page loads the pressure kernel before the search engine',()=>{
 const html=read('word-search.html');
 assert.ok(html.indexOf('arcade-pressure-core.js')>0);
 assert.ok(html.indexOf('arcade-pressure-core.js')<html.indexOf('arcade-more.js'));
 assert.equal(require('../arcade-pressure-core.js').pressureFor('word-search').hints,3);
});
