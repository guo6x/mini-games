const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');

function pack(){
 const sandbox={Math,Set,Map,console};sandbox.window=sandbox;vm.createContext(sandbox);
 vm.runInContext(read('content/sokoban.js'),sandbox,{filename:'content/sokoban.js'});
 return sandbox.ORBIT_CONTENT.sokoban;
}
function stateOf(rows){
 const h=rows.length,w=rows[0].length,walls=new Set(),boxes=new Set(),goals=new Set();
 let player=null;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const s=rows[y][x],k=y*w+x;
  if(s==='#')walls.add(k);
  if(s==='$'||s==='*')boxes.add(k);
  if(s==='.'||s==='*')goals.add(k);
  if(s==='@'||s==='+')player={x,y};
 }
 return {w,h,walls,boxes,goals,player};
}
function play(rows,path){
 const st=stateOf(rows);
 const delta={U:-st.w,R:1,D:st.w,L:-1};
 for(const move of path){
  const p=st.player,k=p.y*st.w+p.x,np=k+delta[move];
  assert.ok(!st.walls.has(np),'path must not enter a wall at '+move);
  if(st.boxes.has(np)){
   const bp=np+delta[move];
   assert.ok(!st.walls.has(bp)&&!st.boxes.has(bp),'path must not crush a box at '+move);
   st.boxes.delete(np);st.boxes.add(bp);
  }
  st.player={x:np%st.w,y:Math.floor(np/st.w)};
 }
 return [...st.goals].every(g=>st.boxes.has(g));
}

test('the sokoban pack keeps twenty levels across three difficulty tiers',()=>{
 const p=pack();
 assert.equal(p.levels.length,20);
 assert.deepEqual(Object.keys(p.modes),['rookie','expert','master']);
 const covered=new Set();
 for(const mode of Object.values(p.modes))for(let i=mode.from;i<mode.to;i++)covered.add(i);
 assert.equal(covered.size,20,'every authored level must belong to a tier');
 for(const rows of p.levels){
  assert.equal(new Set(rows.map(r=>r.length)).size,1,'level rows must align');
  assert.equal((rows.join('').match(/@/g)||[]).length,1,'each level needs one player');
 }
});

test('every level budget leaves at least twenty extra steps over the optimal BFS path',()=>{
 const p=pack();
 let checked=0;
 for(const [index,rows] of p.levels.entries()){
  const solved=p.stepLimit(rows,20);
  assert.ok(Number.isFinite(solved.optimal),'level '+(index+1)+' must be solvable');
  assert.ok(solved.optimal>=1);
  assert.equal(solved.path.length,solved.optimal,'the solver path must match its optimal length');
  assert.ok(solved.limit>=solved.optimal+20,'level '+(index+1)+' margin must be at least twenty steps');
  assert.ok(solved.limit>=solved.optimal*2,'level '+(index+1)+' limit must also double the optimum');
  assert.equal(play(rows,solved.path),true,'the optimal path must still cover every goal');
  assert.ok(solved.path.length<=solved.limit,'the optimal path must stay inside the failure cap');
  checked++;
 }
 assert.equal(checked,20);
});

test('the authored levels still include multi-box puzzles',()=>{
 const p=pack();
 const boxes=rows=>(rows.join('').match(/\$/g)||[]).length;
 assert.ok(p.levels.filter(rows=>boxes(rows)>=3).length>=6,'sokoban keeps several multi-box levels');
 assert.ok(p.levels.filter(rows=>boxes(rows)===1).length>=3,'sokoban keeps approachable single-box levels');
});

test('the engine caps steps per level, counts undos and reports them in the settlement',()=>{
 const engine=read('arcade-play.js');
 assert.match(engine,/stepLimit\(rows,this\.margin\)/,'the engine must derive the cap from the solver');
 assert.match(engine,/步数超出上限 · 星箱计划失败/,'a spent budget must fail the run');
 assert.match(engine,/this\.undos\+\+/,'undo actions must be counted');
 assert.match(engine,/撤销 '\+this\.undos\+' 次/,'the settlement must report undos');
 assert.match(engine,/用时 '\+Math\.round\(this\.elapsed\)\+' 秒/,'the settlement must report elapsed time');
 assert.match(engine,/moves:this\.totalMoves/,'the settlement must report steps');
 assert.match(engine,/levelMargin/,'the engine must read the shared margin budget');
 const html=read('sokoban.html');
 assert.ok(html.indexOf('arcade-pressure-core.js')<html.indexOf('arcade-play.js'));
});
