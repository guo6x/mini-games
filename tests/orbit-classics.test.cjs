const test=require('node:test'),assert=require('node:assert/strict'),Core=require('../orbit-classics-core.js');

test('2048 merges pairs once and scores them',()=>{
 const s=Core.new2048(4);s.grid=[2,2,2,2,0,0,0,0,0,0,0,0,0,0,0,0];
 const r=Core.move2048(s,'left');
 assert.equal(r.moved,true);assert.equal(r.gain,8);
 assert.deepEqual(s.grid.slice(0,4),[4,4,0,0]);assert.equal(s.score,8);
});
test('2048 respects each direction and 5x5 boards',()=>{
 const s=Core.new2048(5);s.grid[0]=4;s.grid[4]=4;s.grid[20]=8;s.grid[24]=8;
 Core.move2048(s,'right');assert.equal(s.grid[4],8);assert.equal(s.grid[3],0);
 Core.move2048(s,'down');
 assert.equal(s.grid[24],16,'bottom-right merge should land on the last row');
 const five=Core.new2048(5);five.grid[24]=8;five.grid[23]=8;Core.move2048(five,'left');
 assert.equal(five.grid[20],16);assert.equal(five.size,5);
});
test('2048 detects victory target, loss state and empty cells',()=>{
 const s=Core.new2048(4);s.grid[0]=2048;assert.equal(Core.hasTarget2048(s,2048),true);
 const full=Core.new2048(4);full.grid=Array.from({length:16},(_,i)=>(i%2)+2);
 assert.equal(Core.canMove2048(full),true,'2/3 checkerboard still has merges');
 const locked=Core.new2048(4);locked.grid=[2,4,2,4,4,2,4,2,2,4,2,4,4,2,4,2];
 assert.equal(Core.canMove2048(locked),false);
});
test('snake step handles food growth, wall, self and obstacles',()=>{
 const base={cols:8,rows:8,body:[{x:3,y:3},{x:2,y:3},{x:1,y:3}],food:{x:4,y:3},obstacles:new Set()};
 const eat=Core.snakeStep(base,[1,0]);assert.equal(eat.dead,false);assert.equal(eat.eats,true);assert.equal(eat.body.length,4);
 const wall=Core.snakeStep({...base,body:[{x:7,y:3},{x:6,y:3}],food:{x:0,y:0}},[1,0]);assert.equal(wall.dead,true);assert.equal(wall.reason,'wall');
 const self=Core.snakeStep({cols:8,rows:8,body:[{x:3,y:3},{x:3,y:4},{x:4,y:4},{x:4,y:3},{x:2,y:3}],food:{x:0,y:0}},[0,1]);
 assert.equal(self.dead,true);assert.equal(self.reason,'self');
 const blocked=Core.snakeStep({...base,obstacles:new Set(['4,3'])},[1,0]);assert.equal(blocked.dead,true);assert.equal(blocked.reason,'obstacle');
});
test('snake speed curve accelerates and obstacle mode is faster',()=>{
 assert.ok(Core.snakeDelay(0)>Core.snakeDelay(20));
 assert.ok(Core.snakeDelay(0,'obstacle')<Core.snakeDelay(0,'classic'));
 assert.ok(Core.snakeDelay(99,'classic')>=0.062);
});
test('snake daily seed is stable for a day and obstacles stay clear of spawn',()=>{
 const a=Core.dailySeed('2026-12-15'),b=Core.dailySeed('2026-12-15'),c=Core.dailySeed('2026-12-16');
 assert.equal(a,b);assert.notEqual(a,c);
 const set=Core.snakeObstacles(a,24,14,20);assert.equal(set.size,20);
 for(const k of set){const [x,y]=k.split(',').map(Number);assert.ok(Math.abs(x-12)>3||Math.abs(y-7)>1);}
 assert.deepEqual(Core.snakeObstacles(a,24,14,20),set);
});
test('minesweeper first click is safe and counts match the mine field',()=>{
 const board=Core.buildMines(9,9,10,40,Core.makeRng(7));
 assert.equal(board.mines.size,10);assert.equal(board.mines.has(40),false);
 for(const n of Core.neighbors(40,9,9))assert.equal(board.mines.has(n),false);
 for(let i=0;i<81;i++)if(!board.mines.has(i))assert.equal(board.counts[i],Core.neighbors(i,9,9).filter(n=>board.mines.has(n)).length);
});
test('minesweeper flood reveal, chord and win state work',()=>{
 const board=Core.buildMines(9,9,10,40,Core.makeRng(7));
 const first=Core.revealCells(board,new Set(),40);assert.ok(first.opened.size>1);
 const open=new Set(first.opened);
 assert.equal(Core.safeCellsLeft(board,open),71-first.opened.size);
 const target=[...open].find(i=>board.counts[i]>0);
 if(target!=null){
  const flags=new Set(Core.neighbors(target,9,9).filter(n=>board.mines.has(n)));
  const chord=Core.chordCells(board,open,flags,target);
  assert.equal(chord.invalid,false);
  for(const i of chord.opened)assert.equal(board.mines.has(i),false);
 }
 const win=new Set();for(let i=0;i<81;i++)if(!board.mines.has(i))win.add(i);
 assert.equal(Core.safeCellsLeft(board,win),0);
});
test('tetris shapes rotate, collide and clear complete lines',()=>{
 const t=Core.TETROMINOES[5];const r=Core.rotateShape(t);
 assert.equal(r.length,3);assert.deepEqual(Core.rotateShape(Core.rotateShape(Core.rotateShape(Core.rotateShape(t)))),t);
 const board=Core.emptyBoard(20,10);
 assert.equal(Core.collides(board,t,3,0),false);assert.equal(Core.collides(board,t,-1,0),true);
 const y=Core.hardDropY(board,Core.TETROMINOES[3],0,0);assert.equal(y,18);
 const base=Core.emptyBoard(20,10);base[19]=[1,1,1,1,1,1,1,1,1,-1];
 const locked=Core.lockPiece(base,[[1]],9,19,1);
 assert.equal(locked.cleared,1);assert.equal(locked.board.length,20);assert.ok(locked.board[19].every(v=>v===-1));
});
test('tetris level speed accelerates and sprint target is reachable by line clears',()=>{
 assert.equal(Core.levelForLines(0),1);assert.equal(Core.levelForLines(9),1);assert.equal(Core.levelForLines(10),2);
 assert.ok(Core.gravitySeconds(5)<Core.gravitySeconds(1));assert.ok(Core.gravitySeconds(30)>=0.085);
 let board=Core.emptyBoard(20,10),cleared=0;
 for(let n=0;n<40;n++){board[19]=Array(10).fill(0);const locked=Core.lockPiece(board,[[1]],0,19,0);board=locked.board;cleared+=locked.cleared;}
 assert.equal(cleared,40,'forty single-line clears satisfy the sprint target');
});
