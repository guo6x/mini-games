const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const pressure=require('../arcade-pressure-core.js');

function pack(){
 const sandbox={Math,Set,Map,console};sandbox.window=sandbox;vm.createContext(sandbox);
 vm.runInContext(read('content/nonogram.js'),sandbox,{filename:'content/nonogram.js'});
 return sandbox.ORBIT_CONTENT.nonogram;
}

test('nonogram keeps twenty puzzles in ten 7x7 and ten 10x10 grids',()=>{
 const p=pack();
 assert.equal(p.puzzles.length,20);
 assert.equal(p.puzzles.filter(x=>x.size===7).length,10);
 assert.equal(p.puzzles.filter(x=>x.size===10).length,10);
 assert.equal(new Set(p.puzzles.map(x=>x.name)).size,20);
 for(const q of p.puzzles){
  assert.equal(q.grid.length,q.size);
  assert.ok(q.grid.some(row=>row.includes('1')),q.name+' must not be empty');
 }
});

test('every nonogram tier keeps three authored pictures and a five-mistake cap',()=>{
 const p=pack();
 assert.deepEqual(Object.keys(p.modes),['easy','hard','mixed']);
 for(const [key,mode] of Object.entries(p.modes)){
  assert.equal(mode.mistakes,5,key+' must declare its mistake cap');
  assert.ok(mode.count>=3,key+' needs at least three pictures per run');
 }
 assert.equal(p.modes.easy.size,7);
 assert.equal(p.modes.hard.size,10);
 assert.equal(pressure.pressureFor('nonogram').mistakes,5);
});

test('a fifth wrong fill ends the run, reveals the answer and settles as a rated loss',()=>{
 const engine=read('arcade-play.js');
 assert.match(engine,/错误已达上限 · 数织结束/,'nonogram must end on the fifth wrong fill');
 assert.match(engine,/this\.reveal=true/,'a failed nonogram must reveal the solution for review');
 assert.match(engine,/fill\(px\+1,py\+1,c-2,c-2,bg,5\)/,'the board must repaint revealed solution cells');
 assert.match(engine,/已填正确 '\+correct\+' \/ '\+need/,'the failure card must list correct cells for review');
 assert.match(engine,/错误 '\+this\.mistakes\+' \/ '\+this\.maxMistakes/,'the failure card must list mistakes');
 assert.match(engine,/rank:g\.rank/,'nonogram settlement must carry a rating');
 assert.equal(pressure.gradeRun({success:false}).rank,'D','a failed nonogram must settle as D rank');
});

test('nonogram still loads its pressure kernel before the shared engine',()=>{
 const html=read('nonogram.html');
 assert.ok(html.indexOf('arcade-pressure-core.js')>0);
 assert.ok(html.indexOf('arcade-pressure-core.js')<html.indexOf('arcade-play.js'));
});
