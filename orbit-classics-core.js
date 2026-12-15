/* ORBIT CLASSICS: pure rule kernels shared by the four flagship arcade boards.
   Browser global + CommonJS export; no DOM, no timers, deterministic with an injected RNG. */
(function(root){
'use strict';
function makeRng(seed){let s=(seed>>>0)||0x9e3779b9;return function(){s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
function dailySeed(date){const text=String(date||'');let h=2166136261;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function shuffle(list,rng){const a=list.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}

/* ---- 2048 ---- */
function lineIds(size,dir,line){
 const ids=[];for(let i=0;i<size;i++){
  if(dir==='left')ids.push(line*size+i);
  else if(dir==='right')ids.push(line*size+(size-1-i));
  else if(dir==='up')ids.push(i*size+line);
  else ids.push((size-1-i)*size+line);
 }return ids;
}
function new2048(size){return {size:size||4,grid:Array((size||4)*(size||4)).fill(0),score:0};}
function move2048(state,dir){
 const size=state.size,grid=state.grid.slice();let moved=false,gain=0,merged=[];
 for(let line=0;line<size;line++){
  const ids=lineIds(size,dir,line),values=ids.map(i=>grid[i]).filter(Boolean),out=[];
  for(let i=0;i<values.length;i++){
   if(values[i]===values[i+1]){const v=values[i]*2;out.push(v);gain+=v;merged.push(v);i++;}
   else out.push(values[i]);
  }
  while(out.length<size)out.push(0);
  ids.forEach((id,i)=>{if(grid[id]!==out[i])moved=true;grid[id]=out[i];});
 }
 if(moved){state.grid=grid;state.score+=gain;}
 return {moved,gain,merged};
}
function spawn2048(state,rng,chance){const random=rng||Math.random;const empty=[];for(let i=0;i<state.grid.length;i++)if(!state.grid[i])empty.push(i);if(!empty.length)return -1;const at=empty[Math.floor(random()*empty.length)];state.grid[at]=random()<(chance==null?0.9:chance)?2:4;return at;}
function canMove2048(state){
 const size=state.size,grid=state.grid;
 for(let i=0;i<grid.length;i++){
  if(!grid[i])return true;
  const x=i%size,y=Math.floor(i/size);
  if(x+1<size&&grid[i]===grid[i+1])return true;
  if(y+1<size&&grid[i]===grid[i+size])return true;
 }
 return false;
}
function maxTile2048(state){return state.grid.reduce((m,v)=>Math.max(m,v||0),0);}
function hasTarget2048(state,target){return maxTile2048(state)>=target;}

/* ---- Snake ---- */
function cellKey(x,y){return x+','+y;}
function snakeStep(state,dir){
 const head=state.body[0],next={x:head.x+dir[0],y:head.y+dir[1]};
 if(next.x<0||next.y<0||next.x>=state.cols||next.y>=state.rows)return {dead:true,reason:'wall'};
 if(state.obstacles&&state.obstacles.has(cellKey(next.x,next.y)))return {dead:true,reason:'obstacle'};
 const eats=!!state.food&&next.x===state.food.x&&next.y===state.food.y;
 const checked=eats?state.body:state.body.slice(0,-1);
 if(checked.some(p=>p.x===next.x&&p.y===next.y))return {dead:true,reason:'self'};
 const body=[next].concat(state.body);if(!eats)body.pop();
 return {dead:false,eats,body,head:next};
}
function snakeDelay(eaten,mode){
 const base=mode==='obstacle'?0.115:0.135,min=mode==='obstacle'?0.055:0.062;
 return Math.max(min,base-eaten*0.0032);
}
function snakeObstacles(seed,cols,rows,count){
 const rng=makeRng(seed),set=new Set(),safe={x:Math.floor(cols/2),y:Math.floor(rows/2)};
 let guard=0;
 while(set.size<(count||0)&&guard++<count*80){
  const x=Math.floor(rng()*cols),y=Math.floor(rng()*rows);
  if(Math.abs(x-safe.x)<4&&Math.abs(y-safe.y)<2)continue;
  if(y===safe.y&&x>=safe.x-4&&x<=safe.x+2)continue;
  set.add(cellKey(x,y));
 }
 return set;
}
function snakeFood(body,cols,rows,obstacles,rng){
 const used=new Set(body.map(p=>cellKey(p.x,p.y)));
 if(obstacles)obstacles.forEach(k=>used.add(k));
 const free=[];for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)if(!used.has(cellKey(x,y)))free.push({x,y});
 if(!free.length)return null;
 const random=rng||Math.random;return free[Math.floor(random()*free.length)];
}

/* ---- Minesweeper ---- */
function neighbors(i,rows,cols){
 const x=i%cols,y=Math.floor(i/cols),out=[];
 for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
  if(!dx&&!dy)continue;const nx=x+dx,ny=y+dy;
  if(nx>=0&&ny>=0&&nx<cols&&ny<rows)out.push(ny*cols+nx);
 }return out;
}
function buildMines(rows,cols,mines,safe,rng){
 const random=rng||Math.random,blocked=new Set([safe].concat(neighbors(safe,rows,cols)));
 const pool=[];for(let i=0;i<rows*cols;i++)if(!blocked.has(i))pool.push(i);
 const picked=shuffle(pool,random).slice(0,Math.min(mines,pool.length));
 const set=new Set(picked),counts=Array(rows*cols).fill(0);
 for(let i=0;i<rows*cols;i++)if(!set.has(i))counts[i]=neighbors(i,rows,cols).filter(n=>set.has(n)).length;
 return {rows,cols,mines:set,counts};
}
function revealCells(board,open,start){
 const opened=new Set();
 if(board.mines.has(start)||open.has(start))return {opened,hitMine:board.mines.has(start)};
 const stack=[start];
 while(stack.length){
  const i=stack.pop();if(open.has(i)||opened.has(i)||board.mines.has(i))continue;
  opened.add(i);
  if(board.counts[i]===0)for(const n of neighbors(i,board.rows,board.cols))if(!open.has(n)&&!opened.has(n)&&!board.mines.has(n))stack.push(n);
 }
 return {opened,hitMine:false};
}
function chordCells(board,open,flags,i){
 if(!open.has(i)||!board.counts[i])return {opened:new Set(),hitMine:false,invalid:true};
 const around=neighbors(i,board.rows,board.cols),flagged=around.filter(n=>flags.has(n)).length;
 if(flagged!==board.counts[i])return {opened:new Set(),hitMine:false,invalid:true};
 const opened=new Set();let hitMine=false;
 for(const n of around){
  if(open.has(n)||flags.has(n))continue;
  if(board.mines.has(n)){hitMine=true;continue;}
  revealCells(board,new Set([...open,...opened]),n).opened.forEach(k=>opened.add(k));
 }
 return {opened,hitMine,invalid:false};
}
function safeCellsLeft(board,open){let left=0;for(let i=0;i<board.rows*board.cols;i++)if(!board.mines.has(i)&&!open.has(i))left++;return left;}

/* ---- Tetris ---- */
const TETROMINOES=[
 [[1,1,1,1]],
 [[1,0,0],[1,1,1]],
 [[0,0,1],[1,1,1]],
 [[1,1],[1,1]],
 [[0,1,1],[1,1,0]],
 [[0,1,0],[1,1,1]],
 [[1,1,0],[0,1,1]]
];
function rotateShape(shape){return shape[0].map((_,x)=>shape.map(row=>row[x]).reverse());}
function emptyBoard(rows,cols){return Array.from({length:rows},()=>Array(cols).fill(-1));}
function collides(board,shape,px,py){
 for(let y=0;y<shape.length;y++)for(let x=0;x<shape[y].length;x++){
  if(!shape[y][x])continue;
  const bx=px+x,by=py+y;
  if(bx<0||bx>=board[0].length||by>=board.length)return true;
  if(by>=0&&board[by][bx]!==-1)return true;
 }
 return false;
}
function hardDropY(board,shape,px,py){let y=py;while(!collides(board,shape,px,y+1))y++;return y;}
function lockPiece(board,shape,px,py,type){
 const next=board.map(row=>row.slice());
 for(let y=0;y<shape.length;y++)for(let x=0;x<shape[y].length;x++)if(shape[y][x]&&py+y>=0)next[py+y][px+x]=type;
 let cleared=0;
 for(let y=next.length-1;y>=0;y--){
  if(next[y].every(v=>v!==-1)){next.splice(y,1);next.unshift(Array(next[0].length).fill(-1));cleared++;y++;}
 }
 return {board:next,cleared};
}
function levelForLines(lines){return 1+Math.floor((lines||0)/10);}
function gravitySeconds(level){return Math.max(0.085,0.72-(Math.max(1,level)-1)*0.055);}

const api={makeRng,dailySeed,shuffle,lineIds,new2048,move2048,spawn2048,canMove2048,maxTile2048,hasTarget2048,cellKey,snakeStep,snakeDelay,snakeObstacles,snakeFood,neighbors,buildMines,revealCells,chordCells,safeCellsLeft,TETROMINOES,rotateShape,emptyBoard,collides,hardDropY,lockPiece,levelForLines,gravitySeconds};
root.ORBIT_CLASSICS=api;
if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
