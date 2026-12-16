// Domain-rule audit: every 2D game entry must prove a real, game-specific rule.
// Run from the repo root: node tests/rules-audit.cjs
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const vmContext={};vm.runInNewContext(fs.readFileSync('games-data.js','utf8')+'\n;globalThis.items=GAMES_DATA;',vmContext);
const games=Array.from(vmContext.items).filter(g=>g.dimension==='2d');
const ids=games.map(g=>g.id);
assert.equal(ids.length,59,'games-data.js must declare exactly 59 (2d) entries, found '+ids.length);
const near=(a,b,tol=1e-6)=>Math.abs(a-b)<=tol;

const specs={};
Object.assign(specs,{
'2048':{label:'强制 [2,2,2,2] 只合并一次并加分 · 无路可走失败 · 合成 2048 胜利',async run(page){
 const win=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  e.state.grid=[1024,1024,4,2,4,2,4,2,2,4,2,4,4,2,4,2];e.state.score=0;e.key('ArrowLeft');
  return {status:T('statusPill'),title:T('overlayTitle'),max:Math.max(...e.state.grid)};});
 assert.equal(win.status,'已完成','2048: reaching the target tile ends the round');
 assert.match(win.title,/达成 2048/,'2048: 1024+1024 must trigger the 2048 win');
 assert.equal(win.max,2048,'2048: 1024+1024 must produce a 2048 tile');
 await page.locator('#startBtn').click();
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  e.state.grid=[2,2,2,2,4,8,16,32,64,128,256,512,1024,4,8,16];e.state.score=0;e.rng=()=>0.5;e.key('ArrowLeft');
  const merged=e.state.grid.slice(0,4),score=e.state.score;
  e.state.grid=[2,4,2,4,4,2,4,2,2,4,2,4,4,2,4,2];e.key('ArrowLeft');
  return {merged,score,loss:{status:T('statusPill'),title:T('overlayTitle')}};});
 assert.deepEqual(v.merged,[4,4,0,2],'2048: a [2,2,2,2] row merges into two 4s and one spawned 2');
 assert.equal(v.merged.filter(n=>n===4).length,2,'2048: four identical tiles produce exactly two merged tiles');
 assert.equal(v.score,8,'2048: merging four 2s must add exactly 8 points');
 assert.equal(v.loss.status,'已完成','2048: a locked board must end the round');
 assert.equal(v.loss.title,'空间已锁定','2048: losing title must be the locked-board message');
}},
snake:{label:'吃食物增长身体并加分 · 撞墙与撞自身各自结束',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  e.body=[{x:5,y:5},{x:4,y:5},{x:3,y:5}];e.dir=[1,0];e.intent=[1,0];e.food={x:6,y:5};e.acc=1;e.eaten=0;e.total=0;
  e.update(0.02);const grow={len:e.body.length,head:e.body[0],score:e.total,eaten:e.eaten};
  e.body=[{x:23,y:5}];e.dir=[1,0];e.intent=[1,0];e.food=null;e.acc=1;e.update(0.02);
  return {grow,wall:{status:T('statusPill'),feedback:T('liveFeedback')}};});
 assert.equal(v.grow.len,4,'snake: eating food must grow the body by one segment');
 assert.deepEqual(v.grow.head,{x:6,y:5},'snake: the head must enter the food cell');
 assert.equal(v.grow.eaten,1,'snake: food counter must increment');
 assert.equal(v.grow.score,100,'snake: each food is worth 100 points');
 assert.equal(v.wall.status,'已完成','snake: hitting the wall must end the run');
 assert.match(v.wall.feedback,/wall/,'snake: wall death must report the wall reason');
 await page.locator('#startBtn').click();
 const self=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  e.body=[{x:5,y:5},{x:4,y:5},{x:4,y:6},{x:5,y:6},{x:6,y:5},{x:6,y:6}];e.dir=[0,1];e.intent=[0,1];e.acc=1;e.food={x:0,y:0};
  e.update(0.02);return {status:T('statusPill'),feedback:T('liveFeedback')};});
 assert.equal(self.status,'已完成','snake: biting its own body must end the run');
 assert.match(self.feedback,/self/,'snake: self collision must report the self reason');
}},
tetris:{label:'满行消除计分 · 方块旋转矩阵 · 堆满顶端失败',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  e.board=Array.from({length:20},()=>Array(10).fill(-1));for(let x=2;x<10;x++)e.board[19][x]=0;
  e.cur={i:3,m:e.defs[3].map(r=>r.slice()),x:0,y:18};e.lines=0;e.score=0;e.lock();
  const clear={lines:e.lines,score:e.score,filled:e.board.flat().filter(v=>v!==-1).length,top:e.board[0].slice()};
  e.board=Array.from({length:20},()=>Array(10).fill(-1));e.cur={i:5,m:e.defs[5].map(r=>r.slice()),x:3,y:5};e.rotate();
  const rot=e.cur.m.map(r=>r.slice());
  e.board=Array.from({length:20},()=>Array(10).fill(-1));for(let x=3;x<7;x++){e.board[0][x]=0;e.board[1][x]=0;}e.next=0;e.spawn();
  return {clear,rot,fail:{status:T('statusPill'),title:T('overlayTitle')}};});
 assert.equal(v.clear.lines,1,'tetris: a completed bottom row must clear exactly one line');
 assert.equal(v.clear.score,100,'tetris: a single line clear scores 100');
 assert.ok(v.clear.top.every(n=>n===-1),'tetris: the top row must be empty after the stack collapses');
 assert.equal(v.clear.filled,2,'tetris: clearing a line must remove ten filled cells from the stack');
 assert.deepEqual(v.rot,[[1,0],[1,1],[1,0]],'tetris: rotating the T piece must transpose it into the upright stem');
 assert.equal(v.fail.status,'已完成','tetris: a blocked spawn must end the game');
 assert.match(v.fail.title,/顶端/,'tetris: topping out must report the top-out message');
}},
minesweeper:{label:'首点必安全（含八邻）· 揭开全部安全格胜利 · 踩雷立即结束',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  const idx=40,col=idx%e.cols,row=Math.floor(idx/e.cols);
  e.click(e.sx+col*(e.cell+e.gap)+e.cell/2,e.sy+row*(e.cell+e.gap)+e.cell/2);
  const first={opened:e.open.size,first:e.first,safe:!e.board.mines.has(idx),neigh:[]};
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const x=col+dx,y=row+dy;if(x>=0&&y>=0&&x<e.cols&&y<e.rows)first.neigh.push(e.board.mines.has(y*e.cols+x));}
  for(let i=0;i<e.rows*e.cols;i++)if(!e.board.mines.has(i)&&!e.open.has(i))e.reveal(i);
  return {first,clear:{status:T('statusPill'),title:T('overlayTitle'),ended:e.ended}};});
 assert.equal(v.first.safe,true,'minesweeper: the first clicked cell must never be a mine');
 assert.ok(v.first.neigh.every(n=>n===false),'minesweeper: the eight neighbours of the first click must also be mine-free');
 assert.ok(v.first.opened>0,'minesweeper: the first click must reveal at least one cell');
 assert.equal(v.first.first,false,'minesweeper: the board is generated lazily after the first click');
 assert.equal(v.clear.ended,true,'minesweeper: revealing every safe cell must end the board');
 assert.equal(v.clear.status,'已完成','minesweeper: clearing all safe cells must finish as a win');
 assert.match(v.clear.title,/雷区完全清除/,'minesweeper: the win card must announce the cleared minefield');
 await page.locator('#startBtn').click();
 const mine=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  e.click(e.sx+e.cell/2,e.sy+e.cell/2);
  let target=-1;for(let i=0;i<e.rows*e.cols;i++)if(!e.open.has(i)&&!e.board.mines.has(i)){target=i;break;}
  e.board.mines.add(target);const tc=target%e.cols,tr=Math.floor(target/e.cols);
  e.click(e.sx+tc*(e.cell+e.gap)+e.cell/2,e.sy+tr*(e.cell+e.gap)+e.cell/2);
  return {ended:e.ended,status:T('statusPill'),title:T('overlayTitle')};});
 assert.equal(mine.ended,true,'minesweeper: revealing a mine must end the board');
 assert.equal(mine.status,'已完成','minesweeper: a mine hit must finish the round');
 assert.match(mine.title,/探测失败/,'minesweeper: the mine must report the detection-failure ending');
}},
'space-shooter':{label:'击杀计分 · 相位冲刺充能 · Boss 击破胜利 · 船体归零失败',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;const run=e.run;
  const target={id:999,kind:'drone',x:300,y:200,r:20,hp:1,dead:false};
  run.hitEnemy(target,{damage:2,hit:new Set(),ttl:1});
  const kill={kills:run.kills,score:run.score,dead:target.dead};
  e.key('Space');const dash={left:run.player.dashLeft,dur:run.player.dashDuration};
  run.phase='boss';run.boss={id:777,kind:'boss',x:400,y:140,r:52,hp:4,maxHp:138,dead:false,stage:1};run.endBoss();
  const victory={phase:run.phase,score:run.score};
  run.player.shield=0;run.player.dashDuration=0;for(let i=0;i<5;i++){run.player.inv=0;run.hitPlayer();}
  const defeat={phase:run.phase,hp:run.player.hp};
  e.update(0.016);
  return {kill,dash,victory,defeat,end:{status:T('statusPill'),title:T('overlayTitle')}};});
 assert.equal(v.kill.dead,true,'space-shooter: a shot must destroy a 1hp enemy');
 assert.equal(v.kill.kills,1,'space-shooter: destroying an enemy must increment the kill count');
 assert.equal(v.kill.score,75,'space-shooter: the first kill scores 70 plus a 5 point combo bonus');
 assert.ok(v.dash.left>0&&v.dash.dur>0,'space-shooter: the dash action must spend charge and start a dash window');
 assert.equal(v.victory.phase,'victory','space-shooter: breaking the boss core must flip the run to victory');
 assert.ok(v.victory.score>5000,'space-shooter: boss victory must add the clear bonus');
 assert.equal(v.defeat.hp,0,'space-shooter: five unshielded hits must empty the hull');
 assert.equal(v.defeat.phase,'defeat','space-shooter: zero hull must flip the run to defeat');
 assert.equal(v.end.status,'已完成','space-shooter: the defeat must be surfaced to the shell');
 assert.match(v.end.title,/战机损毁/,'space-shooter: the defeat card must report the destroyed ship');
}},
});
Object.assign(specs,{
chess:{label:'非法落点被拒绝 · 车吃子计分',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  const cell=(x,y)=>({px:188+x*53+26,py:33+y*53+26});
  e.click(cell(4,6).px,cell(4,6).py);const selected=e.selected?{...e.selected}:null;const valid=e.valid.length;
  e.click(cell(4,3).px,cell(4,3).py);
  const illegal={selected:e.selected,ply:e.ply,pawn:e.b[6][4]};
  e.b[4][4]={t:'r',c:'w',m:0};e.b[4][1]={t:'p',c:'b',m:1};e.ai=()=>{};
  e.click(cell(4,4).px,cell(4,4).py);e.click(cell(4,1).px,cell(4,1).py);
  return {selected,valid,illegal:{selected:illegal.selected,ply:illegal.ply,pawn:illegal.pawn&&illegal.pawn.t},
   capture:{target:e.b[1][4],from:e.b[4][4],ply:e.ply,score:T('scoreValue')}};});
 assert.deepEqual(v.selected,{x:4,y:6},'chess: clicking a white pawn must select it');
 assert.equal(v.valid,2,'chess: the e2 pawn must expose exactly two legal squares');
 assert.equal(v.illegal.selected,null,'chess: clicking an illegal destination must clear the selection');
 assert.equal(v.illegal.ply,0,'chess: a rejected move must not advance the ply counter');
 assert.equal(v.illegal.pawn,'p','chess: the pawn must stay on its square after an illegal try');
 assert.equal(v.capture.target&&v.capture.target.c,'w','chess: the rook must capture the black pawn');
 assert.equal(v.capture.target.t,'r','chess: the capturing piece must be the rook');
 assert.equal(v.capture.from,null,'chess: the rook origin square must be emptied');
 assert.equal(v.capture.ply,1,'chess: a legal capture advances exactly one ply with the AI disabled');
 assert.equal(v.capture.score,'10','chess: capturing a pawn scores 10 points');
}},
checkers:{label:'非法斜走被拒绝 · 强制吃子计分并判定红方胜利',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  const cell=(x,y)=>({px:190+x*52+26,py:62+y*52+26});
  e.b=Array.from({length:8},()=>Array(8).fill(null));e.b[2][2]={c:'r',k:false};e.turn='r';e.sel=null;e.moves=[];e.chain=null;e.ply=0;
  e.click(cell(2,2).px,cell(2,2).py);const sel={x:e.sel.x,y:e.sel.y,opts:e.moves.length};
  e.click(cell(3,3).px,cell(3,3).py);
  const illegal={piece:e.b[2][2],ply:e.ply,sel:e.sel};
  e.b[1][1]={c:'b',k:false};e.b[3][3]={c:'b',k:false};
  e.click(cell(2,2).px,cell(2,2).py);e.click(cell(0,0).px,cell(0,0).py);
  const capture={landing:e.b[0][0],jumped:e.b[1][1],ply:e.ply,score:T('scoreValue')};
  e.b=Array.from({length:8},()=>Array(8).fill(null));e.b[2][2]={c:'r',k:false};e.b[1][1]={c:'b',k:false};
  e.turn='r';e.sel=null;e.moves=[];e.chain=null;
  e.click(cell(2,2).px,cell(2,2).py);e.click(cell(0,0).px,cell(0,0).py);
  return {sel,illegal:{piece:illegal.piece&&illegal.piece.c,ply:illegal.ply,sel:illegal.sel},capture,
   win:{status:T('statusPill'),title:T('overlayTitle'),landing:e.b[0][0]}};});
 assert.deepEqual(v.sel,{x:2,y:2,opts:2},'checkers: selecting the red man must expose its two forward diagonals');
 assert.equal(v.illegal.sel,null,'checkers: a backward diagonal must not be accepted');
 assert.equal(v.illegal.ply,0,'checkers: an illegal move must not advance the ply counter');
 assert.equal(v.illegal.piece,'r','checkers: the rejected move must leave the piece in place');
 assert.equal(v.capture.landing&&v.capture.landing.c,'r','checkers: the capture must land the red man on the far square');
 assert.equal(v.capture.landing.k,true,'checkers: reaching the last row must promote the piece to king');
 assert.equal(v.capture.jumped,null,'checkers: the jumped black piece must be removed');
 assert.equal(v.capture.ply,2,'checkers: the capture plus the forced black reply are two plies');
 assert.equal(v.capture.score,'1150','checkers: a capture scores 50 for the red man plus 1100 for the removed enemy');
 assert.equal(v.win.status,'已完成','checkers: removing every black piece must finish the round');
 assert.match(v.win.title,/红方胜利/,'checkers: the win card must announce the red victory');
 assert.equal(v.win.landing&&v.win.landing.k,true,'checkers: the winning capture must still promote the piece');
}},
reversi:{label:'合法落点翻转对手棋子 · 无翻转点击被拒绝',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  const cell=(x,y)=>({px:196+x*51+25,py:45+y*51+25});
  e.board=Array(64).fill(0);e.board[3*8+3]=2;e.board[4*8+3]=1;e.board[3*8+4]=1;e.turn=1;e.moveCount=0;
  e.click(cell(2,3).px,cell(2,3).py);
  const legal={flipped:e.board[3*8+3],placed:e.board[3*8+2],moves:e.moveCount,turn:e.turn,score:T('scoreValue')};
  e.board=Array(64).fill(0);e.board[3*8+3]=2;e.board[4*8+3]=1;e.board[3*8+4]=1;e.turn=1;e.moveCount=0;
  e.click(cell(0,0).px,cell(0,0).py);
  return {legal,illegal:{moves:e.moveCount,turn:e.turn,cell:e.board[0]}};});
 assert.equal(v.legal.placed,1,'reversi: the black disc must be placed on the legal square');
 assert.equal(v.legal.flipped,1,'reversi: the bracketed white disc must flip to black');
 assert.equal(v.legal.moves,1,'reversi: a legal move must increment the move counter');
 assert.equal(v.legal.turn,2,'reversi: the turn must pass to the white AI after a legal move');
 assert.equal(v.legal.score,'40','reversi: four black discs score 40');
 assert.equal(v.illegal.moves,0,'reversi: a click that flips nothing must be rejected');
 assert.equal(v.illegal.cell,0,'reversi: the rejected click must not place a disc');
 assert.equal(v.illegal.turn,1,'reversi: the turn must not pass on an illegal click');
}},
gomoku:{label:'占用点被拒绝 · 旗下满判定线立即获胜',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  const cell=(x,y)=>({px:204+x*28,py:91+y*28});
  e.board=Array.from({length:15},()=>Array(15).fill(0));e.turn='you';e.moves=0;e.board[7][3]=2;
  e.click(cell(3,7).px,cell(3,7).py);
  const occupied={moves:e.moves,value:e.board[7][3]};
  e.board=Array.from({length:15},()=>Array(15).fill(0));
  for(let x=2;x<6;x++)e.board[7][x]=1;
  const four={win:e.win(5,7,1)};
  e.turn='you';e.click(cell(6,7).px,cell(6,7).py);
  return {occupied,four,win:{placed:e.board[7][6],line:e.board[7].filter(v=>v===1).length,status:T('statusPill'),title:T('overlayTitle'),score:T('scoreValue')}};});
 assert.equal(v.occupied.moves,0,'gomoku: clicking an occupied intersection must be ignored');
 assert.equal(v.occupied.value,2,'gomoku: the existing stone must not be overwritten');
 assert.equal(v.four.win,false,'gomoku: four in a row must not trigger a win');
 assert.equal(v.win.placed,1,'gomoku: the winning stone must be placed on the line');
 assert.equal(v.win.line,5,'gomoku: five in a row must trigger the win scan');
 assert.equal(v.win.status,'已完成','gomoku: a detected line must finish the round immediately');
 assert.match(v.win.title,/五子连珠/,'gomoku: the win card must announce the five-stone line');
 assert.equal(v.win.score,'3000','gomoku: a line win awards 3000 points');
}},
'tic-tac-toe':{label:'占用格不被覆盖 · 三连胜利计数',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  const cell=i=>({px:232+(i%3)*126+58,py:92+Math.floor(i/3)*126+58});
  e.b=Array(9).fill(0);e.b[0]=1;e.turn=1;
  e.click(cell(0).px,cell(0).py);
  const occupied={stones:e.b.filter(Boolean).length,first:e.b[0]};
  e.b=[1,1,0,0,2,0,0,0,0];e.turn=1;e.wins=0;
  e.click(cell(2).px,cell(2).py);
  return {occupied,win:{wins:e.wins,result:e.lastResult,score:T('scoreValue'),board:e.b}};});
 assert.equal(v.occupied.stones,1,'tic-tac-toe: clicking an occupied cell must not add a stone');
 assert.equal(v.occupied.first,1,'tic-tac-toe: the occupied cell content must be untouched');
 assert.equal(v.win.wins,1,'tic-tac-toe: completing a row must record one win');
 assert.equal(v.win.result,'你赢了！','tic-tac-toe: the winning line must be reported to the player');
 assert.equal(v.win.score,'100','tic-tac-toe: the first win scores 100');
 assert.ok(v.win.board.every(c=>c===0),'tic-tac-toe: the board must reset for the next round');
}},
});
const slidingRun=async page=>{
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  const size=e.n===3?104:84,g=9,sx=(800-(size+g)*e.n+g)/2,sy=88;
  const cell=i=>({px:sx+(i%e.n)*(size+g)+size/2,py:sy+Math.floor(i/e.n)*(size+g)+size/2});
  let far=-1;for(let i=0;i<e.n*e.n;i++)if(i!==e.empty&&!e.neighbors(e.empty).includes(i)){far=i;break;}
  const before={a:e.a.slice(),moves:e.moves,empty:e.empty};
  e.click(cell(far).px,cell(far).py);
  const illegal={same:JSON.stringify(e.a)===JSON.stringify(before.a),moves:e.moves};
  const nb=e.neighbors(e.empty)[0],val=e.a[nb];
  e.click(cell(nb).px,cell(nb).py);
  const legal={moved:e.a[before.empty]===val,moves:e.moves,empty:e.empty===nb};
  const N=e.n*e.n;e.a=Array.from({length:N},(_,i)=>(i+1)%N);e.a[N-2]=0;e.a[N-1]=N-1;e.empty=N-2;e.moves=0;
  e.click(cell(N-1).px,cell(N-1).py);
  return {illegal,legal,solved:{status:T('statusPill'),title:T('overlayTitle'),moves:e.moves}};});
 assert.equal(v.illegal.same,true,'sliding: clicking a non-adjacent tile must not change the board');
 assert.equal(v.illegal.moves,0,'sliding: a non-adjacent click must not count as a move');
 assert.equal(v.legal.moved,true,'sliding: clicking the tile next to the gap must swap it into the gap');
 assert.equal(v.legal.empty,true,'sliding: the gap must move to the clicked tile position');
 assert.equal(v.legal.moves,1,'sliding: a legal slide counts one move');
 assert.equal(v.solved.status,'已完成','sliding: restoring 1..n-1 must finish the puzzle');
 assert.match(v.solved.title,/解谜成功/,'sliding: the completion card must announce the solved board');
 await page.locator('#resetBtn').click();
 const clock=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  const limit=e.limit,budget=e.left;e.left=0.01;e.update(0.02);
  return {limit,budget,status:T('statusPill'),title:T('overlayTitle')};});
 assert.ok(clock.limit>=180,'sliding: the board must ship a real time budget');
 assert.ok(clock.budget>0,'sliding: the countdown must start from the full budget');
 assert.equal(clock.status,'已完成','sliding: an expired clock must end the round');
 assert.match(clock.title,/时间到/,'sliding: the timeout card must report the clock');
};
Object.assign(specs,{
puzzle:{label:'3×3 数字迷阵：非法点击不移动 · 邻格交换合法 · 复原后通关',run:slidingRun},
'sliding-puzzle':{label:'4×4 十五数码：非法点击不移动 · 邻格交换合法 · 复原后通关',run:slidingRun},
match3:{label:'三消交换计分 · 无消除交换自动回退',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  const base=[];for(let y=0;y<8;y++){base[y]=[];for(let x=0;x<8;x++)base[y][x]=(x+y)%6;}
  const g=base.map(r=>r.slice());g[0]=[1,1,0,1,4,5,0,1];
  e.board=g;e.selected=null;e.moves=0;e.total=0;e.chain=0;
  const cell=(x,y)=>({px:200+x*50+25,py:44+y*50+25});
  e.click(cell(2,0).px,cell(2,0).py);e.click(cell(3,0).px,cell(3,0).py);
  const matched={total:e.total,moves:e.moves,chain:e.chain,score:Number(T('scoreValue'))};
  e.board=base.map(r=>r.slice());e.selected=null;e.moves=0;e.total=0;e.chain=0;
  const snapshot=JSON.stringify(e.board);
  e.click(cell(6,7).px,cell(6,7).py);e.click(cell(7,7).px,cell(7,7).py);
  return {matched,revert:{same:JSON.stringify(e.board)===snapshot,moves:e.moves,total:e.total}};});
 assert.ok(v.matched.total>=45,'match3: clearing three gems must award at least 3 x 15 points');
 assert.equal(v.matched.moves,1,'match3: a scoring swap counts as one move');
 assert.ok(v.matched.chain>=1,'match3: a successful swap must start a combo chain');
 assert.equal(v.matched.score,v.matched.total,'match3: the HUD score must mirror the engine total');
 assert.equal(v.revert.same,true,'match3: a swap that forms no line must be reverted');
 assert.equal(v.revert.moves,0,'match3: a reverted swap must not count as a move');
 assert.equal(v.revert.total,0,'match3: a reverted swap must not award points');
}},
sokoban:{label:'推箱入位进入下一关 · 箱子推向墙被阻止 · 超出步数上限失败',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const S=()=>document.getElementById('resultStats')?.textContent||'';const e=window.__orbitStage.engine;
  e.w=7;e.h=7;e.walls=new Set([1*7+3]);e.goals=new Set([2*7+3]);e.boxes=new Set([1*7+2]);e.p={x:1,y:1};e.history=[];e.moves=0;e.totalMoves=0;e.spent=0;
  e.key('ArrowRight');
  const wall={x:e.p.x,y:e.p.y,box:e.boxes.has(1*7+2),moves:e.totalMoves};
  const L1=['#######','#     #','#  .  #','#  $  #','#  @  #','#     #','#######'];
  const L3=['#######','# . . #','# $ $ #','#  @  #','#     #','#######'];
  e.levels=[L1,L1];e.stage=0;e.load();const budget={optimal:e.optimal,limit:e.limit};e.key('ArrowUp');
  const win={stage:e.stage,moves:e.totalMoves,level:T('levelValue')};
  e.levels=[L3];e.stage=0;e.load();e.totalMoves=0;e.key('ArrowLeft');e.key('ArrowUp');
  const partial={stage:e.stage,box:e.boxes.has(1*7+2),moves:e.totalMoves};
  e.levels=[L1];e.stage=0;e.load();e.spent=e.limit;e.key('ArrowLeft');
  return {wall,budget,win,partial,fail:{spent:e.spent,limit:e.limit,undos:e.undos,status:T('statusPill'),title:T('overlayTitle'),desc:T('overlayDescription'),stats:S()}};});
 assert.deepEqual({x:v.wall.x,y:v.wall.y},{x:1,y:1},'sokoban: a box pushed into a wall must not move the player');
 assert.equal(v.wall.box,true,'sokoban: the blocked box must stay on its square');
 assert.equal(v.wall.moves,0,'sokoban: a blocked push must not count as a move');
 assert.ok(v.budget.limit>=v.budget.optimal+20,'sokoban: the step cap must keep twenty steps of margin over the optimal path');
 assert.equal(v.win.stage,1,'sokoban: covering every goal must advance to the next level');
 assert.equal(v.win.moves,1,'sokoban: the winning push is one move');
 assert.match(v.win.level,/LEVEL 2/,'sokoban: the level indicator must advance to level 2');
 assert.equal(v.partial.box,true,'sokoban: the pushed box must land on the goal cell');
 assert.equal(v.partial.stage,0,'sokoban: a single covered goal must not skip to the next level');
 assert.equal(v.partial.moves,2,'sokoban: the partial push takes two recorded moves');
 assert.equal(v.fail.spent,v.fail.limit+1,'sokoban: one step past the cap must register');
 assert.equal(v.fail.status,'已完成','sokoban: exceeding the step cap must end the run');
 assert.match(v.fail.title,/步数超出上限/,'sokoban: the loss card must report the step cap');
 assert.match(v.fail.desc,/撤销/,'sokoban: the settlement must report undo usage');
 assert.match(v.fail.stats,/评级/,'sokoban: the settlement panel must show a rating');
}},
nonogram:{label:'填满全部解格后自动进入下一幅 · 五处错误填色触发复盘',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const S=()=>document.getElementById('resultStats')?.textContent||'';const e=window.__orbitStage.engine;
  const sol=e.solution,n=e.n,ox=e.ox,oy=e.oy,cell=e.cell,stage0=e.stage;
  outer:for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(sol[y][x]){e.click(ox+x*cell+cell/2,oy+y*cell+cell/2);if(e.stage!==stage0)break outer;}
  const good={stage0,stage:e.stage,queue:e.queue.length,total:e.total,level:T('levelValue'),score:Number(T('scoreValue'))};
  const zeros=[];outer2:for(let y=0;y<e.n;y++)for(let x=0;x<e.n;x++)if(!e.solution[y][x]){zeros.push([x,y]);if(zeros.length>=e.maxMistakes)break outer2;}
  zeros.forEach(([x,y])=>e.click(e.ox+x*e.cell+e.cell/2,e.oy+y*e.cell+e.cell/2));
  return {good,fail:{mistakes:e.mistakes,reveal:e.reveal,status:T('statusPill'),title:T('overlayTitle'),desc:T('overlayDescription'),stats:S()}};});
 assert.equal(v.good.stage,v.good.stage0+1,'nonogram: filling every solution cell must load the next puzzle');
 assert.ok(v.good.queue>1,'nonogram: the content queue must hold more than one puzzle');
 assert.ok(v.good.total>=80,'nonogram: completing a picture must award points');
 assert.match(v.good.level,/PUZZLE 2\//,'nonogram: the puzzle counter must advance');
 assert.equal(v.good.score,v.good.total,'nonogram: the HUD score must mirror the engine total');
 assert.equal(v.fail.mistakes,5,'nonogram: five wrong fills must fill the mistake budget');
 assert.equal(v.fail.reveal,true,'nonogram: a failed puzzle must reveal its answer for review');
 assert.equal(v.fail.status,'已完成','nonogram: the fifth wrong fill must end the run');
 assert.match(v.fail.title,/错误已达上限/,'nonogram: the loss card must report the mistake cap');
 assert.match(v.fail.desc,/已填正确/,'nonogram: the review must list correct fills');
 assert.match(v.fail.stats,/评级/,'nonogram: the settlement panel must show a rating');
}},
sudoku:{label:'正确数字被接受 · 错误数字记入失误 · 补全棋盘通关',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  const empties=[];for(let y=0;y<9;y++)for(let x=0;x<9;x++)if(!e.lock[y][x])empties.push({x,y});
  const a=empties[0];e.selected={x:a.x,y:a.y};e.set(e.solution[a.y][a.x]);
  const correct={value:e.board[a.y][a.x],expect:e.solution[a.y][a.x],mistakes:e.mistakes};
  const b=empties[1];e.selected={x:b.x,y:b.y};const bad=e.solution[b.y][b.x]===1?2:1;e.set(bad);
  const wrong={value:e.board[b.y][b.x],expect:e.solution[b.y][b.x],mistakes:e.mistakes};
  let lockedCell=null;for(let y=0;y<9&&!lockedCell;y++)for(let x=0;x<9;x++)if(e.lock[y][x]){lockedCell={x,y};break;}
  e.selected=lockedCell;const before=e.board[lockedCell.y][lockedCell.x];e.set(before===9?1:9);
  const locked={before,after:e.board[lockedCell.y][lockedCell.x]};
  empties.forEach(c=>{e.selected={x:c.x,y:c.y};e.set(e.solution[c.y][c.x]);});
  return {correct,wrong,locked,status:T('statusPill'),title:T('overlayTitle')};});
 assert.equal(v.correct.value,v.correct.expect,'sudoku: the correct digit must be written to the board');
 assert.equal(v.correct.mistakes,0,'sudoku: a correct digit must not raise the mistake counter');
 assert.equal(v.wrong.mistakes,1,'sudoku: a digit that breaks the unique solution must count as a mistake');
 assert.notEqual(v.wrong.value,v.wrong.expect,'sudoku: the wrong digit must not be silently corrected');
 assert.equal(v.locked.after,v.locked.before,'sudoku: givens must reject any edit');
 assert.equal(v.status,'已完成','sudoku: completing every cell correctly must finish the puzzle');
 assert.match(v.title,/数独通关/,'sudoku: the finish card must announce the solved sudoku');
 await page.locator('#resetBtn').click();
 const cap=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  const empties=[];for(let y=0;y<9;y++)for(let x=0;x<9;x++)if(!e.lock[y][x])empties.push({x,y});
  const a=empties[0];e.selected={x:a.x,y:a.y};const before=e.hints;e.hint();
  const hint={before,left:e.hints,value:e.board[a.y][a.x],expect:e.solution[a.y][a.x]};
  e.mistakes=e.maxMistakes-1;const b=empties[1];e.selected={x:b.x,y:b.y};const bad=e.solution[b.y][b.x]===1?2:1;e.set(bad);
  return {hint,max:e.maxMistakes,mistakes:e.mistakes,status:T('statusPill'),title:T('overlayTitle')};});
 assert.equal(cap.max,5,'sudoku: the board must allow five mistakes before failing');
 assert.equal(cap.hint.left,cap.hint.before-1,'sudoku: a hint must spend one of the three hints');
 assert.equal(cap.hint.value,cap.hint.expect,'sudoku: a hint must fill the correct digit');
 assert.equal(cap.status,'已完成','sudoku: reaching the mistake cap must end the round');
 assert.match(cap.title,/错误已达上限/,'sudoku: the failure card must report the mistake cap');
}},
'sudoku-killer':{label:'笼和错误计数到 5 结束 · 正确填满进入下一题',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  const slots=[];for(let i=0;i<16;i++)if(!e.given.has(i)&&!e.board[i])slots.push(i);
  e.selected=slots[0];e.input(e.solution[slots[0]]);
  const correct={value:e.board[slots[0]],expect:e.solution[slots[0]],total:e.total,failures:e.failures};
  e.selected=slots[1];const bad=e.solution[slots[1]]===1?2:1;e.input(bad);
  const wrong={failures:e.failures};
  for(const i of slots){e.selected=i;e.input(e.solution[i]);}
  const done={stage:e.stage,total:e.total,score:Number(T('scoreValue'))};
  e.failures=4;const left=[];for(let i=0;i<16;i++)if(!e.given.has(i)&&!e.board[i])left.push(i);
  e.selected=left[0];e.input(e.solution[left[0]]===1?2:1);
  return {correct,wrong,done,fail:{failures:e.failures,status:T('statusPill'),title:T('overlayTitle')}};});
 assert.equal(v.correct.value,v.correct.expect,'sudoku-killer: a digit matching the cage solution must be accepted');
 assert.equal(v.correct.failures,0,'sudoku-killer: a correct entry must not raise the failure counter');
 assert.equal(v.correct.total,100,'sudoku-killer: each correct cell scores 100');
 assert.equal(v.wrong.failures,1,'sudoku-killer: a cage-inconsistent digit must increment failures');
 assert.equal(v.done.stage,1,'sudoku-killer: completing all 16 cells must advance the board');
 assert.ok(v.done.total>=1200,'sudoku-killer: filling the grid must bank the points');
 assert.equal(v.fail.failures,5,'sudoku-killer: failures accumulate to the five-error budget');
 assert.equal(v.fail.status,'已完成','sudoku-killer: exhausting the error budget must end the run');
 assert.match(v.fail.title,/错误次数/,'sudoku-killer: the failure card must explain the error budget');
}},
});
Object.assign(specs,{
crossword:{label:'正确填满整盘解锁下一题 · 错误字母保留为不匹配',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  const s=e.sets[e.round];
  for(const row of s.rows)for(const ch of row)e.type(ch);
  const full={round:e.round,total:e.total,score:Number(T('scoreValue')),level:T('levelValue')};
  e.init();const s2=e.sets[0];const bad=s2.rows[0][0]==='Z'?'Q':'Z';e.type(bad);
  return {full,wrong:{typed:bad,round:e.round,total:e.total,cell:e.grid[0][0],answer:s2.rows[0][0],score:Number(T('scoreValue'))}};});
 assert.equal(v.full.round,1,'crossword: typing the whole correct board must unlock the next puzzle');
 assert.equal(v.full.total,160,'crossword: a full 4x4 board banks 16x10 points');
 assert.equal(v.full.score,160,'crossword: the HUD must show the banked crossword score');
 assert.match(v.full.level,/PUZZLE 2\//,'crossword: the puzzle counter must advance');
 assert.equal(v.wrong.cell,v.wrong.typed,'crossword: the typed letter must stay in the cell');
 assert.notEqual(v.wrong.cell,v.wrong.answer,'crossword: a wrong letter must remain a visible mismatch');
 assert.equal(v.wrong.round,0,'crossword: a mismatch must not unlock the next puzzle');
 assert.equal(v.wrong.score,0,'crossword: a mismatched board scores nothing');
 await page.locator('#resetBtn').click();
 const clock=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  const limit=e.limit;e.left=0.01;e.update(0.02);
  return {limit,status:T('statusPill'),title:T('overlayTitle')};});
 assert.equal(clock.limit,300,'crossword: the round must carry a five minute budget');
 assert.equal(clock.status,'已完成','crossword: an expired clock must end the round');
 assert.match(clock.title,/时间到/,'crossword: the timeout card must report the clock');
}},
'word-search':{label:'选中已放置单词的首尾加入 found · 提示限量 · 超时结算',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const S=()=>document.getElementById('resultStats')?.textContent||'';const e=window.__orbitStage.engine;
  const hint={before:e.hintsUsed};e.hint();
  const hintAfter={used:e.hintsUsed,left:e.maxHints-e.hintsUsed,cells:e.hintCells?e.hintCells.length:0,arrow:e.hintArrow};
  const ox=e.ox,oy=e.oy,c=e.cell,pt=a=>({px:ox+a[0]*c+c/2,py:oy+a[1]*c+c/2});
  const p=e.positions[0],first=pt(p.cells[0]),last=pt(p.cells[p.cells.length-1]);
  e.click(first.px,first.py);e.click(last.px,last.py);
  const found={word:p.word,inSet:e.found.has(p.word),size:e.found.size,score:Number(T('scoreValue')),level:T('levelValue')};
  const before=e.found.size,a=pt([0,0]),b=pt([1,0]);
  e.click(a.px,a.py);e.click(b.px,b.py);
  const reject={before,after:e.found.size};
  e.time=0.01;e.update(0.02);
  return {hint,hintAfter,found,reject,end:{status:T('statusPill'),title:T('overlayTitle'),desc:T('overlayDescription'),stats:S()}};});
 assert.equal(v.hint.before,0,'word-search: a run must start with no hints used');
 assert.equal(v.hintAfter.used,1,'word-search: a hint must consume one use');
 assert.equal(v.hintAfter.left,2,'word-search: two hints must remain after the first use');
 assert.ok(v.hintAfter.cells>=3,'word-search: the hint must highlight a word');
 assert.match(v.hintAfter.arrow,/^[→←↑↓↗↘↙↖]$/,'word-search: the hint must expose a direction');
 assert.equal(v.found.inSet,true,'word-search: dragging over a placed word must add it to the found set');
 assert.equal(v.found.size,1,'word-search: exactly one word is found after the first selection');
 assert.ok(v.found.score>0,'word-search: finding a word must award points');
 assert.match(v.found.level,/^1 \//,'word-search: the found counter must show 1');
 assert.equal(v.reject.after,v.reject.before,'word-search: a non-word line must not change the found set');
 assert.equal(v.end.status,'已完成','word-search: an expired clock must end the round');
 assert.match(v.end.title,/寻词时间结束/,'word-search: the timeout card must report the clock');
 assert.match(v.end.desc,/提示 \d+ \/ 3 次/,'word-search: the settlement must report hint usage');
 assert.match(v.end.stats,/评级/,'word-search: the settlement panel must show a rating');
}},
'word-chain':{label:'正确接龙推进轮次 · 错误选项扣一条命',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  e.answer(e.options.indexOf(e.chain[e.round+1]));
  const good={round:e.round,lives:e.lives,total:e.total,score:Number(T('scoreValue'))};
  e.answer(e.options.findIndex(s=>s!==e.chain[e.round+1]));
  return {good,bad:{round:e.round,lives:e.lives,total:e.total,feedback:T('liveFeedback')}};});
 assert.equal(v.good.round,1,'word-chain: the correct idiom must advance the chain');
 assert.equal(v.good.lives,3,'word-chain: a correct link costs no life');
 assert.equal(v.good.total,130,'word-chain: round one scores 120 plus a 10 point round bonus');
 assert.equal(v.bad.lives,2,'word-chain: a wrong option must deduct one life');
 assert.equal(v.bad.round,1,'word-chain: a wrong option must not advance the round');
 assert.equal(v.bad.total,130,'word-chain: a wrong option must not award points');
 assert.match(v.bad.feedback,/首字错误/,'word-chain: the wrong pick must explain the required opening character');
}},
hangman:{label:'正确字母填满单词并计分 · 八次错误结束并复盘',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const S=()=>document.getElementById('resultStats')?.textContent||'';const e=window.__orbitStage.engine;
  const answer=e.answer;
  for(const ch of new Set(answer))e.guess(ch);
  const good={answer,total:e.total,round:e.round,score:Number(T('scoreValue'))};
  e.init();
  const wrong='ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').filter(ch=>!e.answer.includes(ch)).slice(0,8);
  wrong.forEach(ch=>e.guess(ch));
  return {good,bad:{wrong:e.wrong,wrongLetters:e.wrongLetters.length,status:T('statusPill'),title:T('overlayTitle'),desc:T('overlayDescription'),stats:S()}};});
 assert.ok(v.good.total>=20,'hangman: solving a word must award at least 20 points');
 assert.equal(v.good.round,1,'hangman: solving a word must advance the round counter');
 assert.ok(v.good.score>=20,'hangman: the HUD must show the solved-word score');
 assert.equal(v.bad.wrong,8,'hangman: eight wrong letters must fill the error budget');
 assert.equal(v.bad.wrongLetters,8,'hangman: every wrong letter must be recorded for review');
 assert.equal(v.bad.status,'已完成','hangman: the eighth wrong letter must end the game');
 assert.match(v.bad.title,/解码失败/,'hangman: the loss card must announce the decoding failure');
 assert.match(v.bad.desc,/正确词/,'hangman: the failure card must reveal the correct word');
 assert.match(v.bad.desc,/错猜字母/,'hangman: the failure card must list the wrong letters');
 assert.match(v.bad.desc,/剩余机会 0 \/ 8/,'hangman: the failure card must report zero remaining chances');
 assert.match(v.bad.stats,/评级/,'hangman: the shared settlement panel must show a rating');
 assert.match(v.bad.stats,/用时/,'hangman: the shared settlement panel must show the elapsed time');
}},
'typing-game':{label:'拼对单词计分并换词 · 拼错扣三秒',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  e.answer(e.word);
  const good={correct:e.correct,score:e.score,combo:e.combo,round:e.round,scoreText:Number(T('scoreValue'))};
  const before=e.time;e.answer('zzzz');
  return {good,bad:{timeBefore:before,time:e.time,combo:e.combo,correct:e.correct}};});
 assert.equal(v.good.correct,1,'typing-game: typing the shown word must count as correct');
 assert.equal(v.good.score,115,'typing-game: the first correct word scores 100 plus a 15 point combo');
 assert.equal(v.good.combo,1,'typing-game: a correct word starts the combo at one');
 assert.equal(v.good.round,2,'typing-game: a correct word must draw the next word');
 assert.equal(v.good.scoreText,115,'typing-game: the HUD must mirror the engine score');
 assert.ok(near(v.bad.time,v.bad.timeBefore-3,0.001),'typing-game: a wrong word must cost exactly three seconds');
 assert.equal(v.bad.combo,0,'typing-game: a wrong word resets the combo');
 assert.equal(v.bad.correct,1,'typing-game: a wrong word must not increase the correct count');
}},
});
Object.assign(specs,{
quiz:{label:'答对计分并推进 · 答错不计分',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  const row=e.order[0];e.choose(row[2]);
  const good={total:e.total,correct:e.correct,combo:e.combo,reveal:e.reveal,answer:row[2],score:Number(T('scoreValue'))};
  e.update(1.3);const after={i:e.i,reveal:e.reveal};
  const wrong=[0,1,2,3].find(i=>i!==e.order[e.i][2]);e.choose(wrong);
  return {good,after,bad:{total:e.total,correct:e.correct,combo:e.combo,reveal:e.reveal,wrong}};});
 assert.equal(v.good.reveal,v.good.answer,'quiz: choosing the correct option must reveal that option');
 assert.equal(v.good.correct,1,'quiz: the correct option must increment the correct counter');
 assert.equal(v.good.total,118,'quiz: the first correct answer scores 100 plus an 18 point combo');
 assert.equal(v.good.score,118,'quiz: the HUD must mirror the quiz total');
 assert.equal(v.after.i,1,'quiz: after the reveal delay the next question must load');
 assert.equal(v.after.reveal,null,'quiz: the next question starts unresolved');
 assert.equal(v.bad.total,118,'quiz: a wrong answer must not award points');
 assert.equal(v.bad.correct,1,'quiz: a wrong answer must not increment the correct counter');
 assert.equal(v.bad.combo,0,'quiz: a wrong answer resets the combo');
 assert.equal(v.bad.reveal,v.bad.wrong,'quiz: the chosen wrong option must be revealed as the miss');
}},
geography:{label:'点中目标城市得满分 · 偏移降低得分',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  const c=e.order[0],t=e.pos(c[2],c[3]);e.click(t.x,t.y);
  const exact={score:e.guess.score,distance:e.guess.distance,total:e.total};
  e.update(1.4);const advanced=e.index;
  e.guess=null;const c2=e.order[advanced],t2=e.pos(c2[2],c2[3]);const ox=t2.x>680?-60:60;e.click(t2.x+ox,t2.y);
  return {exact,advanced,offset:{score:e.guess.score,distance:e.guess.distance}};});
 assert.equal(v.exact.distance,0,'geography: clicking the exact city projection must be a zero-distance hit');
 assert.equal(v.exact.score,150,'geography: a perfect location scores the maximum 150');
 assert.equal(v.advanced,1,'geography: after the reveal delay the next city must load');
 assert.equal(v.offset.score,48,'geography: a 60px miss must score 150 - round(60*1.7) = 48');
 assert.ok(v.offset.distance>0,'geography: the miss distance must be recorded');
}},
cooking:{label:'三种正确食材交付成功 · 错误配方扣时',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  for(const it of e.order.items){const i=e.ingredients.indexOf(it);e.click(57+(i%6)*118+54,246+Math.floor(i/6)*82+34);}
  const picked=e.selected.length;e.click(400,445);
  const good={picked,stage:e.stage,total:e.total,score:Number(T('scoreValue'))};
  const before=e.time,stage0=e.stage;e.selected=e.ingredients.filter(x=>!e.order.items.includes(x)).slice(0,3);
  e.click(400,445);
  return {good,bad:{stage:e.stage,timeBefore:before,time:e.time,combo:e.combo}};});
 assert.equal(v.good.picked,3,'cooking: clicking the three order ingredients must select exactly three');
 assert.equal(v.good.stage,1,'cooking: a matching recipe must complete the order');
 assert.equal(v.good.total,175,'cooking: the first delivered order scores 150 plus a 25 point combo');
 assert.equal(v.good.score,175,'cooking: the HUD must mirror the cooking score');
 assert.equal(v.bad.stage,1,'cooking: a wrong recipe must not complete an order');
 assert.ok(near(v.bad.time,v.bad.timeBefore-7,0.001),'cooking: a wrong recipe must cost seven seconds');
 assert.equal(v.bad.combo,0,'cooking: a wrong recipe resets the combo');
}},
'dress-up':{label:'多维评分达标晋级 · 连续三次低于及格线失败',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const S=()=>document.getElementById('resultStats')?.textContent||'';const e=window.__orbitStage.engine;const p=window.ORBIT_CONTENT['dress-up'];
  const find=(theme,want)=>{for(let a=0;a<4;a++)for(let b=0;b<4;b++)for(let c=0;c<4;c++)for(let d=0;d<4;d++){const r=p.scoreOutfit(theme,[a,b,c,d]);if(r.passed===want)return {style:[a,b,c,d],r};}return null;};
  const goodPick=find(e.themes[0],true);e.style=goodPick.style;e.submit();
  const good={stage:e.stage,total:e.total,score:Number(T('scoreValue')),pass:goodPick.r.pass,last:e.last};
  e.init();
  const badPick=find(e.themes[0],false);
  for(let i=0;i<3;i++){e.style=badPick.style;e.submit();}
  return {good,bad:{stage:e.stage,total:e.total,attempts:e.attempts,tries:e.tries,last:e.last,status:T('statusPill'),title:T('overlayTitle'),desc:T('overlayDescription'),stats:S()}};});
 assert.equal(v.good.stage,1,'dress-up: a passing multi-dimension look must advance the theme');
 assert.ok(v.good.total>=v.good.pass,'dress-up: the awarded score must clear the theme pass line');
 assert.equal(v.good.score,v.good.total,'dress-up: the HUD must mirror the styling score');
 assert.ok(v.good.last.fit>=0&&v.good.last.color>=0&&v.good.last.complete>=0,'dress-up: the score must expose three dimensions');
 assert.equal(v.bad.stage,0,'dress-up: below-pass looks must not advance the theme');
 assert.equal(v.bad.attempts,3,'dress-up: three submissions must be recorded');
 assert.equal(v.bad.status,'已完成','dress-up: three below-pass looks must end the run');
 assert.match(v.bad.title,/未达及格线/,'dress-up: the loss card must report the pass line');
 assert.match(v.bad.desc,/三项评分/,'dress-up: the review must break the score into dimensions');
 assert.match(v.bad.stats,/评级/,'dress-up: the settlement panel must show a rating');
}},
'spot-difference':{label:'找齐五处差异换取下一幅星景 · 提示限量 · 误点扣时 · 超时结算',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const S=()=>document.getElementById('resultStats')?.textContent||'';const e=window.__orbitStage.engine;
  const sx=24,sy=113;
  const hintBefore=e.hintsLeft;e.hint();
  const hint={before:hintBefore,after:e.hintsLeft,index:e.hintIndex,timer:e.hintTimer};
  let spot=null,best=0;for(let yy=6;yy<300;yy+=8)for(let xx=6;xx<358;xx+=8){const d=Math.min(...e.objects.map(o=>Math.hypot(xx-o.x,yy-o.y)));if(d>best){best=d;spot=[xx,yy];}}
  const leftBefore=e.left,missBefore=e.misses;e.click(sx+spot[0],sy+spot[1]);
  const miss={before:missBefore,after:e.misses,leftBefore,leftAfter:e.left};
  for(const i of e.diffs){const o=e.objects[i];e.click(sx+o.x,sy+o.y);}
  const scene1={stage:e.stage,found:e.found.size,total:e.total,level:T('levelValue')};
  const o2=e.objects[e.diffs[0]];e.click(sx+o2.x,sy+o2.y);
  const next={found:e.found.size,total:e.total};
  e.left=0.01;e.update(0.02);
  return {hint,miss,scene1,next,end:{status:T('statusPill'),title:T('overlayTitle'),desc:T('overlayDescription'),stats:S()}};});
 assert.equal(v.hint.before,3,'spot-difference: a run must start with three hints');
 assert.equal(v.hint.after,2,'spot-difference: a hint must consume one use');
 assert.ok(v.hint.index>=0&&v.hint.timer>0,'spot-difference: the hint must highlight a real difference');
 assert.equal(v.miss.after,v.miss.before+1,'spot-difference: a misclick must be counted');
 assert.ok(v.miss.leftAfter<v.miss.leftBefore,'spot-difference: a misclick must cost time');
 assert.equal(v.scene1.stage,1,'spot-difference: finding all five differences must load the next scene');
 assert.equal(v.scene1.found,0,'spot-difference: the new scene starts with an empty found set');
 assert.equal(v.scene1.total,550,'spot-difference: five differences score 5x110 = 550');
 assert.match(v.scene1.level,/SCENE 2\//,'spot-difference: the scene counter must advance');
 assert.equal(v.next.found,1,'spot-difference: the first difference of the next scene must register');
 assert.equal(v.next.total,660,'spot-difference: the next scene difference adds another 110');
 assert.equal(v.end.status,'已完成','spot-difference: an expired clock must end the run');
 assert.match(v.end.title,/时间到/,'spot-difference: the timeout card must report the clock');
 assert.match(v.end.desc,/提示 \d+ \/ 3 次/,'spot-difference: the settlement must report hint usage');
 assert.match(v.end.stats,/评级/,'spot-difference: the settlement panel must show a rating');
}},
tangram:{label:'旋转不一致拒锁 · 旋转一致点中轮廓即归位',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  const center=p=>[p.reduce((s,q)=>s+q[0],0)/p.length,p.reduce((s,q)=>s+q[1],0)/p.length];
  const s0=e.slots[0],p0=e.pieces[0],shape=e.shapes[0].p;
  p0.r=(s0.r+1)%4;e.selected=0;
  const slotCenter=center(e.polygon(shape,s0.x,s0.y,s0.r));e.click(slotCenter[0],slotCenter[1]);
  const wrong={placed:e.placed[0],steps:e.steps,feedback:T('liveFeedback')};
  p0.r=s0.r;e.selected=0;e.click(slotCenter[0],slotCenter[1]);
  const ok={placed:e.placed[0],total:e.score};
  for(let i=1;i<7;i++){const s=e.slots[i],p=e.pieces[i];p.r=s.r;e.selected=i;
   const c=center(e.polygon(e.shapes[i].p,s.x,s.y,s.r));e.click(c[0],c[1]);}
  return {wrong,ok,done:{round:e.round,placed:e.placed.filter(Boolean).length,score:Number(T('scoreValue'))}};});
 assert.equal(v.wrong.placed,false,'tangram: a slot hit with the wrong rotation must not lock');
 assert.equal(v.wrong.steps,1,'tangram: the rejected attempt still counts as a probe');
 assert.match(v.wrong.feedback,/旋转/,'tangram: the rejected rotation must ask for a rotation adjustment');
 assert.equal(v.ok.placed,true,'tangram: matching rotation plus an in-polygon click must lock the piece');
 assert.ok(v.ok.total>0,'tangram: locking a piece must award points');
 assert.equal(v.done.placed,0,'tangram: completing the layout resets the placed flags for the next target');
 assert.equal(v.done.round,1,'tangram: all seven pieces must advance to the next tangram target');
 assert.ok(v.done.score>0,'tangram: the HUD must show accumulated tangram score');
 await page.locator('#resetBtn').click();
 const clock=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  const limit=e.limit;e.left=0.01;e.update(0.02);
  return {limit,status:T('statusPill'),title:T('overlayTitle')};});
 assert.equal(clock.limit,150,'tangram: every target must carry a 150 second budget');
 assert.equal(clock.status,'已完成','tangram: an expired target clock must end the round');
 assert.match(clock.title,/时间到/,'tangram: the timeout card must report the clock');
}},
'jigsaw-puzzle':{label:'错位拼接被拒绝 · 正确位置锁定并完成整幅',async run(page){
 const v=await page.evaluate(()=>{const e=window.__orbitStage.engine;
  const tray=i=>({px:34+(i%3)*90+41,py:100+Math.floor(i/3)*96+38});
  const slot=p=>({px:343+(p%3)*133+66,py:70+Math.floor(p/3)*120+60});
  const order=e.order;
  const i0=order.indexOf(0);e.click(tray(i0).px,tray(i0).py);e.click(slot(1).px,slot(1).py);
  const wrong={placed:e.placed[0],total:e.total};
  e.click(slot(0).px,slot(0).py);
  const ok={placed:e.placed[0],total:e.total};
  for(let p=1;p<9;p++){const i=order.indexOf(p);e.click(tray(i).px,tray(i).py);e.click(slot(p).px,slot(p).py);}
  return {wrong,ok,done:{stage:e.stage,placed:e.placed.filter(Boolean).length}};});
 assert.equal(v.wrong.placed,false,'jigsaw: a piece dropped on the wrong target must not lock');
 assert.equal(v.wrong.total,0,'jigsaw: a wrong drop must not award points');
 assert.equal(v.ok.placed,true,'jigsaw: the piece dropped on its own target must lock');
 assert.equal(v.ok.total,130,'jigsaw: each correct piece scores 130');
 assert.equal(v.done.stage,1,'jigsaw: completing all nine pieces must load the next scene');
 assert.equal(v.done.placed,0,'jigsaw: the next scene starts with an empty board');
 await page.locator('#resetBtn').click();
 const clock=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  const limit=e.limit;e.left=0.01;e.update(0.02);
  return {limit,status:T('statusPill'),title:T('overlayTitle')};});
 assert.equal(clock.limit,180,'jigsaw: each scene must carry a three minute budget');
 assert.equal(clock.status,'已完成','jigsaw: an expired scene clock must end the round');
 assert.match(clock.title,/时间到/,'jigsaw: the timeout card must report the clock');
}},
mahjong:{label:'两侧同牌配对消除 · 被夹住的牌不可选',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  const tile=(r,c)=>({px:62+c*56+10,py:92+r*79+10});
  e.click(tile(0,0).px,tile(0,0).py);e.click(tile(0,11).px,tile(0,11).py);
  const pair={removed:e.removed,score:e.score,scoreText:Number(T('scoreValue'))};
  const before=e.removed;e.click(tile(1,5).px,tile(1,5).py);
  return {pair,blocked:{selected:e.selected,removed:e.removed,same:e.removed===before}};});
 assert.equal(v.pair.removed,2,'mahjong: a matching free pair must remove exactly two tiles');
 assert.equal(v.pair.score,112,'mahjong: the first pair scores 100 plus a 12 point combo');
 assert.equal(v.pair.scoreText,112,'mahjong: the HUD must mirror the mahjong score');
 assert.equal(v.blocked.selected,null,'mahjong: a tile blocked on both sides must not be selectable');
 assert.equal(v.blocked.same,true,'mahjong: a blocked tile must not change the cleared count');
 await page.locator('#resetBtn').click();
 const clock=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  const limit=e.limit;e.left=0.01;e.update(0.02);
  return {limit,status:T('statusPill'),title:T('overlayTitle')};});
 assert.equal(clock.limit,240,'mahjong: the board must carry a four minute budget');
 assert.equal(clock.status,'已完成','mahjong: the countdown must end an unfinished board');
 assert.match(clock.title,/时间到/,'mahjong: the timeout card must report the clock');
}},
solitaire:{label:'空列只接受 K · 红黑递减叠牌合法 · 翻牌入废牌堆',async run(page){
 const v=await page.evaluate(()=>{const e=window.__orbitStage.engine;
  const stock0=e.stock.length;e.drawStock();
  const draw={stock:e.stock.length,waste:e.waste.length,up:e.waste.at(-1).up,stock0};
  e.cols[0]=[{s:0,r:7,up:true}];e.cols[1]=[];e.pick=null;e.select('c',0,0);
  const rejected=e.move('c',1);const after={col0:e.cols[0].length,col1:e.cols[1].length};
  e.cols[1]=[{s:1,r:8,up:true}];e.pick=null;e.select('c',0,0);
  const accepted=e.move('c',1);
  return {draw,rejected,after,accepted,legal:{col0:e.cols[0].length,col1:e.cols[1].length,top:e.cols[1].at(-1)}};});
 assert.equal(v.draw.stock,v.draw.stock0-1,'solitaire: drawing must move one card from the stock');
 assert.equal(v.draw.waste,1,'solitaire: the drawn card must land face-up on the waste pile');
 assert.equal(v.draw.up,true,'solitaire: the drawn card must be revealed');
 assert.equal(v.rejected,false,'solitaire: a non-King card must be rejected by an empty column');
 assert.equal(v.after.col1,0,'solitaire: the rejected column must stay empty');
 assert.equal(v.accepted,true,'solitaire: a black 7 may be stacked on a red 8');
 assert.equal(v.legal.col0,0,'solitaire: the moved card must leave its source column');
 assert.equal(v.legal.col1,2,'solitaire: the destination column must hold both cards');
 assert.equal(v.legal.top.r,7,'solitaire: the moved black 7 must sit on top');
 await page.locator('#resetBtn').click();
 const dead=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  e.cols=[[{s:0,r:13,up:true}],[{s:1,r:13,up:true}],[{s:2,r:13,up:true}],[{s:3,r:13,up:true}],[],[],[]];
  e.stock=[];e.waste=[];e.founds=[[],[],[],[]];e.pick=null;e.refresh();
  return {status:T('statusPill'),title:T('overlayTitle')};});
 assert.equal(dead.status,'已完成','solitaire: a dead board must end the round instead of deadlocking');
 assert.match(dead.title,/没有可行的移动/,'solitaire: the dead board card must offer a new deal');
}},
'math-game':{label:'答对连击加分 · 答错扣分',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  e.answerAt(e.options.indexOf(e.answer));
  const good={round:e.round,correct:e.correct,combo:e.combo,total:e.total,score:Number(T('scoreValue'))};
  e.answerAt(e.options.findIndex(o=>o!==e.answer));
  return {good,bad:{total:e.total,combo:e.combo,round:e.round}};});
 assert.equal(v.good.correct,1,'math-game: the correct option must increment the correct counter');
 assert.equal(v.good.combo,1,'math-game: a correct answer starts the combo');
 assert.equal(v.good.total,120,'math-game: the first correct answer scores 100 plus a 20 point combo');
 assert.equal(v.good.score,120,'math-game: the HUD must mirror the math score');
 assert.equal(v.bad.total,95,'math-game: a wrong answer deducts 25 points');
 assert.equal(v.bad.combo,0,'math-game: a wrong answer resets the combo');
 assert.equal(v.bad.round,2,'math-game: every answer, right or wrong, advances the round');
}},
});
const pairRun=async page=>{
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  const cols=5,rows=Math.ceil(e.cards.length/cols),w=116,h=Math.min(80,345/rows),sx=99,sy=96,gx=10,gy=10;
  const at=i=>({px:sx+(i%cols)*(w+gx)+w/2,py:sy+Math.floor(i/cols)*(h+gy)+h/2});
  const n=e.cards.length;
  e.cards=Array.from({length:n},(_,i)=>({v:'G'+i,done:false}));
  e.cards[0]={v:'A',done:false};e.cards[1]={v:'A',done:false};e.cards[2]={v:'B',done:false};e.cards[3]={v:'C',done:false};
  e.total=0;e.moves=0;e.streak=0;e.open=[];e.hold=0;
  e.click(at(0).px,at(0).py);e.click(at(1).px,at(1).py);
  const match={done0:e.cards[0].done,done1:e.cards[1].done,moves:e.moves,total:e.total,score:Number(T('scoreValue')),level:T('levelValue')};
  e.click(at(2).px,at(2).py);e.click(at(3).px,at(3).py);
  const miss={done2:e.cards[2].done,hold:e.hold,moves:e.moves,total:e.total};
  e.hold=0;e.open=[];
  e.cards=Array.from({length:n},()=>({v:'A',done:true}));e.cards[0].done=false;e.cards[1].done=false;e.moves=0;e.total=0;
  e.click(at(0).px,at(0).py);e.click(at(1).px,at(1).py);
  return {match,miss,end:{status:T('statusPill'),title:T('overlayTitle')}};});
 assert.equal(v.match.done0,true,'pairs: both cards of a matching pair must be locked');
 assert.equal(v.match.done1,true,'pairs: the second card of a matching pair must lock too');
 assert.equal(v.match.moves,1,'pairs: a pair attempt counts one move');
 assert.equal(v.match.total,140,'pairs: the first pair scores 120 plus a 20 point streak bonus');
 assert.equal(v.match.score,140,'pairs: the HUD must mirror the pair score');
 assert.match(v.match.level,/PAIRS 1 \//,'pairs: the pair counter must advance');
 assert.equal(v.miss.done2,false,'pairs: a mismatched card must not be locked');
 assert.ok(v.miss.hold>0,'pairs: a mismatch must hold both cards visible before flipping back');
 assert.equal(v.miss.moves,2,'pairs: the mismatch counts a second move');
 assert.equal(v.miss.total,140,'pairs: a mismatch must not award points');
 assert.equal(v.end.status,'已完成','pairs: clearing every pair must finish the round');
 assert.match(v.end.title,/星图完全复原/,'pairs: the completion card must announce the restored star map');
};
Object.assign(specs,{
'card-memory':{label:'星图记忆 8 对：配对锁定计分 · 错配翻回不锁定 · 全配对结束',run:pairRun},
'memory-game':{label:'记忆超频 10 对：配对锁定计分 · 错配翻回不锁定 · 全配对结束',run:pairRun},
'color-match':{label:'读墨水颜色答对加分 · 答错扣两秒',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  const t0=e.time;e.answer(e.opts.findIndex(o=>o!==e.ink));
  const wrong={timeBefore:t0,time:e.time,total:e.total};
  const total0=e.total;e.answer(e.opts.indexOf(e.ink));
  return {wrong,good:{total:e.total,combo:e.combo,score:Number(T('scoreValue'))}};});
 assert.ok(near(v.wrong.time,v.wrong.timeBefore-2,1e-9),'color-match: a wrong colour costs exactly two seconds');
 assert.equal(v.wrong.total,0,'color-match: a wrong colour scores nothing');
 assert.equal(v.good.total,60,'color-match: a correct colour scores 50 plus a 10 point combo');
 assert.equal(v.good.combo,1,'color-match: a correct answer starts the combo');
 assert.equal(v.good.score,60,'color-match: the HUD must mirror the colour score');
}},
'connect-dots':{label:'非相邻节点拒绝延伸 · 依次连接端点连通 · 填满全图进入下一星图',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine,c=e.core;
  const routes=window.OrbitRoutesCore.LEVELS[c.stage].routes;
  c.select(0);const moves0=c.moves;
  const rejected=c.step(routes[0][2]);
  const illegal={rejected,moves0,moves:c.moves,len:c.paths[0].length};
  for(const cell of routes[0].slice(1))c.step(cell);
  const connected={path:c.paths[0].slice(),active:c.active,ok:c.connected(0),expected:routes[0]};
  for(let color=1;color<routes.length;color++){c.select(color);for(const cell of routes[color].slice(1))c.step(cell);}
  const solved={solved:c.solved,coverage:c.coverage(),cells:c.size*c.size};
  e.proceed();
  return {illegal,connected,solved,next:{stage:c.stage,level:T('levelValue'),score:Number(T('scoreValue'))}};});
 assert.equal(v.illegal.rejected,false,'connect-dots: a non-adjacent node must be rejected');
 assert.equal(v.illegal.moves,v.illegal.moves0,'connect-dots: the rejected step must not count as a move');
 assert.equal(v.illegal.len,1,'connect-dots: the rejected step must leave the path length unchanged');
 assert.deepEqual(v.connected.path,v.connected.expected,'connect-dots: walking the authored route must join both endpoints');
 assert.equal(v.connected.active,null,'connect-dots: a joined route must release the active colour');
 assert.equal(v.connected.ok,true,'connect-dots: the finished route must count as connected');
 assert.equal(v.solved.solved,true,'connect-dots: covering every cell with joined routes must solve the map');
 assert.equal(v.solved.coverage,v.solved.cells,'connect-dots: the routes must fill the whole board');
 assert.equal(v.next.stage,1,'connect-dots: proceeding from a solved map must load the next star map');
 assert.match(v.next.level,/MAP 2\/5/,'connect-dots: the map counter must advance to 2/5');
 assert.ok(v.next.score>0,'connect-dots: solving a map must award route points');
}},
'number-memory':{label:'答对升级并计分 · 答错直接结束',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  e.phase='choose';e.answerAt(e.options.indexOf(e.answer));
  const good={round:e.round,total:e.total,score:Number(T('scoreValue'))};
  e.phase='choose';e.answerAt(e.options.findIndex(o=>o!==e.answer));
  return {good,bad:{status:T('statusPill'),title:T('overlayTitle')}};});
 assert.equal(v.good.round,1,'number-memory: a correct sequence must advance the level');
 assert.equal(v.good.total,150,'number-memory: round one scores 150 plus 0 bonus rounds');
 assert.equal(v.good.score,150,'number-memory: the HUD must mirror the memory score');
 assert.equal(v.bad.status,'已完成','number-memory: one wrong option must end the run');
 assert.match(v.bad.title,/记忆偏差/,'number-memory: the loss card must report the recalled digits');
}},
'reaction-test':{label:'抢跑记为一次抢跑 · 命中进入下一轮 · 五轮结束',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  e.state='ready';e.press();
  const early={falseStarts:e.falseStarts,state:e.state};
  e.state='go';e.signal=0.3;e.press();
  const hit={round:e.round,total:e.total,results:e.results.slice(),score:Number(T('scoreValue'))};
  e.round=4;e.state='go';e.signal=0.2;e.press();
  return {early,hit,end:{status:T('statusPill'),title:T('overlayTitle')}};});
 assert.equal(v.early.falseStarts,1,'reaction-test: pressing before the green light must record a false start');
 assert.equal(v.early.state,'early','reaction-test: a false start must enter the early-press state');
 assert.equal(v.hit.round,1,'reaction-test: a valid press must complete one round');
 assert.deepEqual(v.hit.results,[300],'reaction-test: a 0.3s signal must be recorded as 300ms');
 assert.equal(v.hit.total,200,'reaction-test: 300ms scores 500-300 = 200');
 assert.equal(v.hit.score,200,'reaction-test: the HUD must mirror the reaction score');
 assert.equal(v.end.status,'已完成','reaction-test: five rounds must end the test');
 assert.match(v.end.title,/五轮测试完成/,'reaction-test: the finish card must summarise the five rounds');
}},
'music-rhythm':{label:'±120ms 判定窗口内击打计分 · 空轨与漏谱记为失误 · 曲目结束评级',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  e.audioStartAt=null;e.score=0;e.combo=0;e.counts={perfect:0,great:0,good:0,miss:0};e.bestCombo=0;
  const lead=e.leadMs;
  e.notes=[{beat:0,lane:1,time:lead,hit:false,missed:false},{beat:3,lane:2,time:lead+e.chart.beatMs*3,hit:false,missed:false}];e.total=2;
  e.time=lead/1000;e.hitLane(1);
  const hit={score:e.score,combo:e.combo,perfect:e.counts.perfect,note:e.notes[0].hit,scoreText:Number(T('scoreValue'))};
  e.time=lead/1000;e.hitLane(3);
  const empty={miss:e.counts.miss,combo:e.combo};
  e.notes=[{beat:0,lane:0,time:lead,hit:false,missed:false}];e.total=1;e.time=(lead+400)/1000;e.update(0.016);
  return {hit,empty,missed:{miss:e.counts.miss,missedNotes:e.notes.filter(n=>n.missed).length,title:T('overlayTitle'),kicker:T('overlayKicker'),rows:document.querySelectorAll('#resultStats li').length}};});
 assert.equal(v.hit.note,true,'music-rhythm: an on-beat tap must be marked as a hit');
 assert.equal(v.hit.perfect,1,'music-rhythm: an on-beat tap must land in the perfect window');
 assert.equal(v.hit.combo,1,'music-rhythm: a hit starts the combo');
 assert.equal(v.hit.score,154,'music-rhythm: a perfect hit scores 150 plus a 4 point combo');
 assert.equal(v.hit.scoreText,154,'music-rhythm: the HUD must mirror the rhythm score');
 assert.equal(v.empty.miss,1,'music-rhythm: hitting an empty lane must count a miss');
 assert.equal(v.empty.combo,0,'music-rhythm: an empty hit must break the combo');
 assert.equal(v.missed.miss,2,'music-rhythm: a note that passes the 120ms window must count a miss');
 assert.equal(v.missed.missedNotes,1,'music-rhythm: the missed note must stay flagged instead of silently dropping');
 assert.equal(v.missed.kicker,'ROUND FAILED','music-rhythm: an all-miss song must settle as a failed round');
 assert.match(v.missed.title,/D 级/,'music-rhythm: zero-accuracy accuracy must rank D');
 assert.ok(v.missed.rows>=3,'music-rhythm: the settlement panel must report time, moves and rank');
}},
'pac-man':{label:'吃豆计分 · 墙阻挡移动 · 幽灵接触扣命',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  e.ghosts=[];e.tick=1;e.power=0;e.lives=3;const dots0=e.dots;
  e.x=1;e.y=1;e.intent=[1,0];e.step();
  const eat={dots0,dots:e.dots,total:e.total,x:e.x,score:Number(T('scoreValue'))};
  e.x=3;e.y=1;e.intent=[1,0];e.step();
  const wall={x:e.x,y:e.y};
  e.x=1;e.y=1;e.intent=[1,0];e.ghosts=[{x:2,y:1}];e.tick=1;e.lives=3;e.step();
  return {eat,wall,ghost:{lives:e.lives,x:e.x,y:e.y}};});
 assert.equal(v.eat.dots,v.eat.dots0-1,'pac-man: entering a dot cell must decrement the dot counter');
 assert.equal(v.eat.total,20,'pac-man: a normal dot is worth 20 points');
 assert.equal(v.eat.x,2,'pac-man: the player must move into the free cell');
 assert.equal(v.eat.score,20,'pac-man: the HUD must mirror the dot score');
 assert.equal(v.wall.x,3,'pac-man: a wall must block the player from moving');
 assert.equal(v.ghost.lives,2,'pac-man: touching a ghost without power must cost one life');
 assert.deepEqual({x:v.ghost.x,y:v.ghost.y},{x:1,y:1},'pac-man: a ghost hit must respawn the player at the start');
}},
pong:{label:'球出界判分 · 先到七分获胜 · 挡板反弹',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  e.cool=0;e.player=260;e.ai=260;e.left=0;e.right=0;e.ball={x:99,y:260,vx:-200,vy:0};e.update(0.016);
  const point={left:e.left,right:e.right,level:T('levelValue')};
  e.left=6;e.cool=0;e.ball={x:701,y:260,vx:200,vy:0};e.update(0.016);
  const win={left:e.left,status:T('statusPill'),title:T('overlayTitle')};
  e.init();e.cool=0;e.player=260;e.ball={x:143,y:260,vx:-200,vy:0};e.update(0.016);
  return {point,win,paddle:{vx:e.ball.vx}};});
 assert.equal(v.point.right,1,'pong: a ball past the left paddle must score for the AI');
 assert.equal(v.point.left,0,'pong: the player must not score on that point');
 assert.equal(v.point.level,'0 : 1','pong: the scoreboard must show 0 : 1');
 assert.equal(v.win.left,7,'pong: the seventh player point must register');
 assert.equal(v.win.status,'已完成','pong: reaching seven points must end the match');
 assert.match(v.win.title,/你赢了/,'pong: the win card must announce the player victory');
 assert.ok(v.paddle.vx>0,'pong: a paddle hit must reverse and speed up the ball');
}},
racing:{label:'撞车损失护盾 · 能量拾取加分',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  e.health=3;e.inv=0;e.t=0;e.dist=0;e.bonus=0;e.spawn=99;e.cars=[];e.x=215+e.lane*105;
  e.cars=[{lane:e.lane,y:400,kind:'traffic',color:'#fff'}];e.update(0.016);
  const hit={health:e.health,inv:e.inv,level:T('levelValue')};
  e.cars=[{lane:e.lane,y:400,kind:'charge'}];e.inv=0;e.update(0.016);
  return {hit,charge:{health:e.health,bonus:e.bonus,score:Number(T('scoreValue'))}};});
 assert.equal(v.hit.health,2,'racing: hitting traffic must remove one shield layer');
 assert.ok(v.hit.inv>1,'racing: the hit must grant brief invulnerability');
 assert.match(v.hit.level,/LV 1/,'racing: the level indicator must reflect the travelled distance');
 assert.equal(v.charge.bonus,75,'racing: collecting a charge must add 75 bonus points');
 assert.equal(v.charge.health,2,'racing: a charge pickup must not cost shield');
 assert.ok(v.charge.score>=75,'racing: the HUD must include the charge bonus');
}},
});
Object.assign(specs,{
'brick-breaker':{label:'砖块受击计分 · 漏球耗尽生命',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  e.b={x:160,y:130,vx:0,vy:-100};e.bricks[0].hp=2;e.score=0;e.update(0.02);
  const hit={score:e.score,hp:e.bricks[0].hp,scoreText:Number(T('scoreValue'))};
  e.lives=1;e.b={x:400,y:456,vx:0,vy:200};e.update(0.02);
  return {hit,end:{lives:e.lives,status:T('statusPill'),title:T('overlayTitle')}};});
 assert.equal(v.hit.hp,1,'brick-breaker: hitting a 2hp brick must drop it to 1hp');
 assert.equal(v.hit.score,15,'brick-breaker: each brick hit scores 15');
 assert.equal(v.hit.scoreText,15,'brick-breaker: the HUD must mirror the brick score');
 assert.equal(v.end.lives,0,'brick-breaker: a missed ball must consume the last life');
 assert.equal(v.end.status,'已完成','brick-breaker: the last life loss must finish the round');
 assert.match(v.end.title,/能量球耗尽/,'brick-breaker: the loss card must report the depleted ball');
}},
'bubble-shooter':{label:'三连同色才消除计分 · 两连不消除',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  e.grid=Array.from({length:11},()=>Array(10).fill(-1));e.grid[4][3]=0;e.grid[4][5]=0;e.pop=0;e.shots=1;
  const p=e.xy(4,4);e.snap({x:p.x,y:p.y,kind:0});
  const pop3={pop:e.pop,score:Number(T('scoreValue')),cell:e.grid[4][4]};
  e.grid=Array.from({length:11},()=>Array(10).fill(-1));e.grid[4][3]=0;e.pop=0;e.shots=1;
  const q=e.xy(4,4);e.snap({x:q.x,y:q.y,kind:0});
  return {pop3,two:{pop:e.pop,cell:e.grid[4][4]}};});
 assert.equal(v.pop3.pop,3,'bubble-shooter: three connected bubbles must all pop');
 assert.equal(v.pop3.score,60,'bubble-shooter: popping three bubbles scores 3x20 = 60');
 assert.equal(v.pop3.cell,-1,'bubble-shooter: the popped cluster must be removed from the grid');
 assert.equal(v.two.cell,0,'bubble-shooter: a two-bubble cluster must stay on the board');
 assert.equal(v.two.pop,0,'bubble-shooter: fewer than three bubbles must not score');
}},
'city-builder':{label:'建造扣费并重算人口 · 税率影响幸福 · 2 电厂 4 住宅无法达标 · 达标/失败结算',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine,s=e.s;
  const cell=i=>[222+(i%8)*72+34,84+Math.floor(i/8)*56+26];
  s.selected=1;const cash=s.cash,free=s.grid.indexOf(0);e.click(...cell(free));
  const built={cash:s.cash,cell:s.grid[free],people:s.stats.people,baseHappy:s.stats.happy};
  s.cash=10;const other=s.grid.indexOf(0);e.click(...cell(other));
  const poor={cash:s.cash,cell:s.grid[other]};
  e.click(60,260);const lowTax=s.tax;e.click(60,316);const highTax=s.tax,highHappy=s.stats.happy;
  return {built,poor,lowTax,highTax,highHappy};});
 assert.equal(v.built.cash,255,'city-builder: a 45-cost home must be deducted from cash');
 assert.equal(v.built.cell,1,'city-builder: the chosen empty plot must hold a home');
 assert.equal(v.built.people,50,'city-builder: two homes stay inside the one-plant capacity of 55 residents');
 assert.equal(v.poor.cash,10,'city-builder: an unaffordable build must not spend cash');
 assert.equal(v.poor.cell,0,'city-builder: an unaffordable build must not place a building');
 assert.equal(v.lowTax,0.12,'city-builder: the low tax button must set 12%');
 assert.equal(v.highTax,0.24,'city-builder: the high tax button must set 24%');
 assert.ok(v.highHappy<v.built.baseHappy,'city-builder: raising tax must cost happiness');
 const win=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine,s=e.s;
  s.grid=Array(48).fill(0);
  for(let i=0;i<6;i++)s.grid[i]=1;
  for(let i=6;i<11;i++)s.grid[i]=2;
  for(let i=11;i<15;i++)s.grid[i]=3;
  for(let i=15;i<19;i++)s.grid[i]=4;
  s.cash=200;s.day=6;s.time=60;s.tax=0.18;s.status='playing';s.stats=e.model.recalc();
  e.model.settle();e.update(0.01);
  return {status:T('statusPill'),title:T('overlayTitle'),kicker:T('overlayKicker'),rows:document.querySelectorAll('#resultStats li').length,st:s.stats};});
 assert.equal(win.status,'已完成','city-builder: meeting the goals on day six must win');
 assert.match(win.title,/达标/,'city-builder: the win card must announce the target');
 assert.equal(win.kicker,'ROUND COMPLETE');
 assert.ok(win.rows>=4,'city-builder: the settlement panel must list time, moves, rank and best');
 assert.ok(win.st.people>=140&&win.st.happy>=65,'city-builder: the win state must satisfy both targets');
 await page.locator('#resetBtn').click();
 const exploit=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine,s=e.s;
  s.grid=Array(48).fill(0);
  [19,20,21,22].forEach(i=>{s.grid[i]=1;});[23,24].forEach(i=>{s.grid[i]=2;});
  s.stats=e.model.recalc();s.cash=500;s.day=16;s.time=151;
  e.model.settle();e.update(0.01);
  return {status:T('statusPill'),title:T('overlayTitle'),kicker:T('overlayKicker'),people:s.stats.people,happy:s.stats.happy};});
 assert.equal(exploit.status,'已完成','city-builder: the term must end');
 assert.equal(exploit.kicker,'ROUND FAILED','city-builder: an unmet city must use the failure panel');
 assert.equal(exploit.people,90,'city-builder: 2 plants cap 4 homes at 90 residents');
 assert.ok(exploit.happy<65,'city-builder: the 2+4 city must also miss the happiness target');
}},farm:{label:'播种浇水成熟收获出售 · 多品订单交付 · 季末失败结算',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine,s=e.s;
  const tool=i=>e.click(206+i*112+40,460),plot=i=>e.click(206+(i%6)*98+46,88+Math.floor(i/6)*60+27);
  e.click(50,294);const crop=e.crop;
  tool(0);plot(0);
  const seeded={crop:s.plots[0].crop,seeds:s.seeds.melon};
  tool(1);plot(0);const watered={water:s.plots[0].water};
  e.model.tick(16);const mature={ready:s.plots[0].ready};
  tool(2);plot(0);const harvested={storage:s.storage.melon,plot:s.plots[0].crop};
  const priceBefore=e.model.price('melon');tool(3);
  const sold={storage:s.storage.melon,glut:s.glut.melon,cash:s.cash,priceAfter:e.model.price('melon')};
  const order=s.orders[0];for(const item of order.items)s.storage[item.crop]=item.qty;
  const cashBefore=s.cash;e.deliver(0);
  const delivered={count:s.delivered,cash:s.cash,orders:s.orders.length,pay:cashBefore,need:order.items.length};
  e.model.tick(200);e.update(0.01);
  return {crop,seeded,watered,mature,harvested,priceBefore,sold,delivered,status:T('statusPill'),title:T('overlayTitle'),kicker:T('overlayKicker'),rows:document.querySelectorAll('#resultStats li').length,stats:(document.getElementById('resultStats')||{}).textContent||''};});
 assert.equal(v.crop,'melon','farm: clicking a market row must select that crop');
 assert.equal(v.seeded.crop,'melon','farm: planting must use the selected crop');
 assert.equal(v.seeded.seeds,0,'farm: planting must spend one seed');
 assert.equal(v.watered.water,true,'farm: the watering tool must water the seedling');
 assert.equal(v.mature.ready,true,'farm: a watered melon must mature after 15 seconds');
 assert.equal(v.harvested.storage,1,'farm: harvesting a mature plot must store one crop');
 assert.equal(v.harvested.plot,null,'farm: harvesting must free the plot');
 assert.ok(v.sold.cash>120,'farm: selling must add cash for the harvested crop');
 assert.equal(v.sold.storage,0,'farm: selling must empty the storage');
 assert.ok(v.sold.glut>0,'farm: selling must add market glut');
 assert.ok(v.sold.priceAfter<v.priceBefore,'farm: dumping crops must lower the next price');
 assert.equal(v.delivered.count,1,'farm: a contract with the required crops must be delivered');
 assert.ok(v.delivered.cash>v.delivered.pay,'farm: delivering must pay the contract');
 assert.equal(v.delivered.orders,3,'farm: a delivered contract must be replaced');
 assert.ok(v.delivered.need>=1);
 assert.equal(v.status,'已完成','farm: running out of season must end the round');
 assert.equal(v.kicker,'ROUND FAILED','farm: an unfinished season must use the failure panel');
 assert.match(v.title,/经营季结束/,'farm: the failure card must explain the season ending');
 assert.ok(v.rows>=4,'farm: the settlement panel must list time, moves, rank and best');
 assert.match(v.stats,/评级/);
}},
fishing:{label:'张力满百断线 · 收线满百上鱼 · 五条通关',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  e.phase='bite';e.click();e.progress=95;e.tension=10;e.click();
  const caught={catch:e.catch,phase:e.phase,score:Number(T('scoreValue'))};
  e.phase='reel';e.tension=99;e.click();
  const broke={misses:e.misses,phase:e.phase};
  e.init();for(let i=0;i<5;i++){e.phase='bite';e.click();e.progress=95;e.tension=10;e.click();}
  return {caught,broke,end:{catch:e.catch,status:T('statusPill'),title:T('overlayTitle')}};});
 assert.equal(v.caught.catch,1,'fishing: reeling to 100% must land the fish');
 assert.equal(v.caught.phase,'idle','fishing: a landed fish must return to the idle phase');
 assert.ok(v.caught.score>=180,'fishing: a landed fish scores at least 180');
 assert.equal(v.broke.misses,1,'fishing: 100% tension must snap the line and count a miss');
 assert.equal(v.broke.phase,'idle','fishing: a snapped line must return to the idle phase');
 assert.equal(v.end.catch,5,'fishing: five landed fish must complete the session');
 assert.equal(v.end.status,'已完成','fishing: the fifth fish must finish the round');
 assert.match(v.end.title,/垂钓大师/,'fishing: the win card must announce the fishing master');
}},
'pet-care':{label:'技能选择与折扣 · 每日目标与事件 · 状态归零失败结算',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine,s=e.s;
  e.click(200,440);const skill=s.skill;
  const coins=s.coins,hunger=s.stats.hunger;e.click(192,449);
  const fed={coins:s.coins,hunger:s.stats.hunger,actions:s.actions};
  const goal=e.model.goal();
  s.stats={hunger:100,clean:100,joy:100,energy:100};e.model.tick(24.1);
  const day={day:s.day,event:!!s.event,hearts:s.hearts};
  s.stats={hunger:0,clean:20,joy:20,energy:20};e.model.tick(0.1);e.update(0.01);
  return {skill,fed,goal:goal.goal,missing:goal.missing,day,status:T('statusPill'),title:T('overlayTitle'),kicker:T('overlayKicker'),rows:document.querySelectorAll('#resultStats li').length,stats:(document.getElementById('resultStats')||{}).textContent||''};});
 assert.equal(v.skill,'chef','pet-care: clicking the first skill card must unlock the chef skill');
 assert.equal(v.fed.coins,30,'pet-care: chef feeding must cost 15 coins');
 assert.equal(v.fed.hunger,100,'pet-care: feeding must top hunger up to one hundred');
 assert.equal(v.fed.actions,1,'pet-care: feeding counts one care action');
 assert.deepEqual(v.goal,{hunger:50,clean:50,joy:50,energy:45},'pet-care: day one must publish its own stage goal');
 assert.deepEqual(v.missing,[],'pet-care: a fresh pet must start inside the day-one goal');
 assert.equal(v.day.day,2,'pet-care: meeting the daily goal must advance the day');
 assert.equal(v.day.event,true,'pet-care: a new day must bring an event');
 assert.equal(v.day.hearts,2,'pet-care: a met goal must not cost a heart');
 assert.equal(v.status,'已完成','pet-care: a stat at zero must end the run');
 assert.equal(v.kicker,'ROUND FAILED','pet-care: a neglected pet must use the failure panel');
 assert.match(v.title,/照护失败|归零/,'pet-care: the failure card must explain the neglect');
 assert.ok(v.rows>=4,'pet-care: the settlement panel must list time, moves, rank and best');
 assert.match(v.stats,/评级/);
}},
'flappy-bird':{label:'穿门得分 · 撞柱立即结束',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  e.started=true;e.y=247;e.v=0;e.timer=99;e.score=0;e.pipes=[{x:285,gap:247,scored:false}];
  e.update(0.016);e.update(0.05);
  const pass={score:e.score,scoreText:Number(T('scoreValue'))};
  e.y=150;e.pipes=[{x:280,gap:247,scored:false}];e.update(0.016);
  return {pass,end:{status:T('statusPill'),title:T('overlayTitle')}};});
 assert.equal(v.pass.score,1,'flappy-bird: passing a pipe must increment the gate score');
 assert.equal(v.pass.scoreText,100,'flappy-bird: each passed gate scores 100');
 assert.equal(v.end.status,'已完成','flappy-bird: hitting a pipe must end the flight');
 assert.match(v.end.title,/飞翼碰撞/,'flappy-bird: the loss card must report the wing collision');
}},
'maze-runner':{label:'墙阻挡移动 · 抵达出口进入下一关 · 每关倒计时',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  const start={x:e.x,y:e.y};const first={limit:e.limit,left:e.left};e.key('ArrowUp');
  const wall={x:e.x,y:e.y,start};
  e.grid[e.h-2][e.w-2]=0;e.x=e.w-3;e.y=e.h-2;e.key('ArrowRight');
  return {wall,first,win:{level:e.levelNum,score:e.totalScore,left:e.left,limit:e.limit,levelText:T('levelValue')}};});
 assert.deepEqual({x:v.wall.x,y:v.wall.y},{x:v.wall.start.x,y:v.wall.start.y},'maze-runner: a boundary wall must block the move');
 assert.equal(v.first.limit,70,'maze-runner: the first maze must carry a 70 second countdown');
 assert.equal(v.first.left,v.first.limit,'maze-runner: the countdown must start at the full budget');
 assert.equal(v.win.level,2,'maze-runner: reaching the exit must load the next maze');
 assert.ok(v.win.score>0,'maze-runner: completing a maze must award a time-based reward');
 assert.equal(v.win.limit,60,'maze-runner: the second maze must tighten the countdown to 60 seconds');
 assert.equal(v.win.left,60,'maze-runner: the next maze must restart its own countdown');
 assert.match(v.win.levelText,/MAZE 2/,'maze-runner: the level indicator must advance to maze 2');
 await page.locator('#resetBtn').click();
 const clock=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  e.left=0.01;e.update(0.02);
  return {status:T('statusPill'),title:T('overlayTitle')};});
 assert.equal(clock.status,'已完成','maze-runner: the countdown must end the run');
 assert.match(clock.title,/时间耗尽/,'maze-runner: the timeout card must report the expired countdown');
}},
'snake-ladder':{label:'梯子前进 · 蛇回退 · 到 100 获胜',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  const real=Math.random;Math.random=()=>0;
  e.you=3;e.turn=1;e.roll();const ladder={you:e.you,dice:e.dice};
  e.you=15;e.turn=1;e.roll();const snake={you:e.you,dice:e.dice};
  e.you=99;e.turn=1;e.roll();const win={you:e.you,status:T('statusPill'),title:T('overlayTitle')};
  Math.random=real;
  return {ladder,snake,win};});
 assert.equal(v.ladder.dice,1,'snake-ladder: a deterministic roll of one must be recorded');
 assert.equal(v.ladder.you,14,'snake-ladder: landing on 4 must climb the ladder to 14');
 assert.equal(v.snake.you,6,'snake-ladder: landing on 16 must slide down the snake to 6');
 assert.equal(v.win.you,100,'snake-ladder: reaching 100 must clamp at the final cell');
 assert.equal(v.win.status,'已完成','snake-ladder: reaching 100 must finish the match');
 assert.match(v.win.title,/你赢了蛇梯棋/,'snake-ladder: the win card must announce the snake-ladder victory');
}},
'tower-defense':{label:'建塔扣能量并杀敌回能 · 建在路上被拒 · 漏怪扣血',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  e.cash=180;e.towers=[];e.enemies=[];e.kills=0;e.wave=1;e.health=12;e.queue=8;
  e.click(80,80);
  const built={towers:e.towers.length,cash:e.cash,feedback:T('liveFeedback')};
  e.click(185,238);
  const offPath={towers:e.towers.length,cash:e.cash};
  e.click(250,180);
  const second={towers:e.towers.length,cash:e.cash};
  e.enemies=[{d:280,hp:1,maxhp:30,speed:0}];e.update(0.016);
  const kill={kills:e.kills,cash:e.cash,score:Number(T('scoreValue'))};
  e.enemies=[{d:e.total+10,hp:10,maxhp:10,speed:0}];e.update(0.016);
  return {built,offPath,second,kill,leak:{health:e.health}};});
 assert.equal(v.built.towers,1,'tower-defense: clicking valid open ground must build a tower');
 assert.equal(v.built.cash,100,'tower-defense: building a tower costs 80 energy');
 assert.match(v.built.feedback,/部署完成/,'tower-defense: the build must confirm the deployment');
 assert.equal(v.offPath.towers,1,'tower-defense: building on the path must be rejected');
 assert.equal(v.offPath.cash,100,'tower-defense: the rejected placement must not spend energy');
 assert.equal(v.second.towers,2,'tower-defense: a second valid plot must add a tower');
 assert.equal(v.second.cash,20,'tower-defense: the second tower takes the remaining energy');
 assert.equal(v.kill.kills,1,'tower-defense: a tower in range must kill the passing enemy');
 assert.ok(v.kill.cash>20,'tower-defense: a kill must refund energy');
 assert.equal(v.leak.health,11,'tower-defense: an enemy reaching the core must cost one health');
}},
'time-guardian':{label:'时缓消耗能量 · 敌人接触损失生命',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  e.p={x:400,y:250,hp:5,energy:100,inv:0};e.slow=0;e.enemies=[];e.shots=[];e.spawn=99;e.fire=99;e.time=0;
  e.key('Space');const dash={energy:e.p.energy,slow:e.slow};
  e.p.energy=55;e.p.inv=0;e.enemies=[{x:e.p.x,y:e.p.y,hp:1,speed:0}];e.update(0.016);
  return {dash,hit:{hp:e.p.hp,inv:e.p.inv},status:T('statusPill')};});
 assert.equal(v.dash.energy,55,'time-guardian: the time-slow skill must consume 45 energy');
 assert.equal(v.dash.slow,2,'time-guardian: the time-slow window must last two seconds');
 assert.equal(v.hit.hp,4,'time-guardian: enemy contact must remove one life');
 assert.ok(v.hit.inv>0,'time-guardian: a hit must grant brief invulnerability');
 assert.equal(v.status,'进行中','time-guardian: a single hit must not end the survival run');
}},
'plane-combat':{label:'子弹击落敌机计分 · 弹幕命中结束',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  e.player={x:400,y:420,hp:3,cool:0,inv:0};e.enemies=[{x:400,y:300,hp:1,speed:0,phase:0,fire:99}];
  e.bullets=[{x:400,y:300,vy:0}];e.shots=[];e.spawn=99;e.fireTime=99;e.score=0;e.kills=0;e.combo=0;
  e.update(0.016);
  const kill={kills:e.kills,score:e.score,scoreText:Number(T('scoreValue'))};
  e.player.hp=1;e.player.inv=0;e.shots=[{x:e.player.x,y:e.player.y,vx:0,vy:0}];e.update(0.016);
  return {kill,end:{hp:e.player.hp,status:T('statusPill'),title:T('overlayTitle')}};});
 assert.equal(v.kill.kills,1,'plane-combat: a bullet colliding with an enemy must destroy it');
 assert.equal(v.kill.score,46,'plane-combat: the first kill scores 40 plus a 6 point combo');
 assert.equal(v.kill.scoreText,46,'plane-combat: the HUD must mirror the air-combat score');
 assert.equal(v.end.hp,0,'plane-combat: an enemy shot must remove the last shield point');
 assert.equal(v.end.status,'已完成','plane-combat: losing all shields must end the run');
 assert.match(v.end.title,/防线失守/,'plane-combat: the loss card must report the broken defence');
}},
'space-invaders':{label:'子弹击毁入侵者计分 · 弹幕命中结束',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  e.bullets=[{x:170+e.shift,y:112,vy:0}];e.score=0;e.kills=0;e.shots=[];e.wave=1;e.player.hp=3;e.player.inv=0;
  e.update(0.016);
  const kill={kills:e.kills,score:e.score,alive:e.formation[0].alive,scoreText:Number(T('scoreValue'))};
  e.player.hp=1;e.player.inv=0;e.shots=[{x:e.player.x,y:e.player.y,vx:0,vy:0}];e.update(0.016);
  return {kill,end:{hp:e.player.hp,status:T('statusPill'),title:T('overlayTitle')}};});
 assert.equal(v.kill.alive,false,'space-invaders: a bullet must remove the targeted invader');
 assert.equal(v.kill.kills,1,'space-invaders: destroying an invader must increment the kill count');
 assert.equal(v.kill.score,60,'space-invaders: a wave-1 invader scores 50 plus a 10 point wave bonus');
 assert.equal(v.kill.scoreText,60,'space-invaders: the HUD must mirror the invader score');
 assert.equal(v.end.hp,0,'space-invaders: an enemy shot must remove the last shield point');
 assert.equal(v.end.status,'已完成','space-invaders: losing all shields must end the run');
 assert.match(v.end.title,/防线失守/,'space-invaders: the loss card must report the broken defence');
}},
platformer:{label:'收集星币计分 · 掉落损失生命 · 抵达终点通关',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  e.p={x:70,y:390,w:27,h:40,vy:0,ground:false};e.lives=3;e.picked=0;e.safe={x:70,y:390};
  e.coins[0].x=e.p.x+13;e.coins[0].y=e.p.y+18;e.coins[0].taken=false;
  e.update(0.016);
  const coin={picked:e.picked,score:Number(T('scoreValue'))};
  e.p.y=700;e.update(0.016);
  const fall={lives:e.lives,x:e.p.x,y:e.p.y};
  e.p.x=2390;e.update(0.016);
  return {coin,fall,end:{status:T('statusPill'),title:T('overlayTitle')}};});
 assert.equal(v.coin.picked,1,'platformer: overlapping a star coin must collect it');
 assert.ok(v.coin.score>=100,'platformer: collecting a coin must add at least 100 points');
 assert.equal(v.fall.lives,2,'platformer: falling off the stage must cost one life');
 assert.ok(v.fall.y<610,'platformer: a fall must respawn above the kill plane');
 assert.equal(v.end.status,'已完成','platformer: reaching the goal must finish the stage');
 assert.match(v.end.title,/成功抵达/,'platformer: the win card must announce the planet landing');
}},
pinball:{label:'撞柱加分 · 漏球耗尽三颗球结束',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const e=window.__orbitStage.engine;
  e.score=0;e.balls=3;e.ball={x:300,y:140,vx:0,vy:0,r:10};e.update(0.016);
  const bump={score:e.score,scoreText:Number(T('scoreValue'))};
  e.balls=1;e.ball={x:400,y:483,vx:0,vy:0,r:10};e.update(0.016);
  return {bump,end:{balls:e.balls,status:T('statusPill'),title:T('overlayTitle')}};});
 assert.equal(v.bump.score,120,'pinball: hitting a bumper must add 120 points');
 assert.equal(v.bump.scoreText,120,'pinball: the HUD must mirror the pinball score');
 assert.equal(v.end.balls,0,'pinball: a ball below the table must consume the last ball');
 assert.equal(v.end.status,'已完成','pinball: losing the last ball must finish the run');
 assert.match(v.end.title,/弹珠挑战结束/,'pinball: the finish card must report the pinball result');
}},
'dual-arena':{label:'坦克/相扑/曲棍球三模式 · 双人键盘与双区触控 · 三局两胜结算',async run(page){
 const v=await page.evaluate(()=>{const T=id=>document.getElementById(id).textContent;const S=()=>document.getElementById('resultStats')?.textContent||'';const e=window.__orbitStage.engine;
  const zones=e.touchZones().map(z=>({player:z.player,w:z.w,h:z.h,r:z.joystick.r,x:z.x}));
  const p1=e.p1.x,p2=e.p2.x;e.keys.add('KeyD');e.keys.add('ArrowLeft');e.update(0.2);e.keys.clear();
  const keyboard={p1:e.p1.x-p1,p2:p2-e.p2.x};
  e.touchStart(11,100,250);e.touchMove(11,160,250);e.touchStart(12,700,250);e.touchMove(12,640,250);
  const touch={d1:e.touchDir[0].x,d2:e.touchDir[1].x};
  e.update(0.2);const touchMove={p1:e.p1.x>p1,p2:e.p2.x<p2};e.touchEnd(11);e.touchEnd(12);
  const strike=()=>{e.p2.hp=1;e.bullets.push({x:e.p2.x-30,y:e.p2.y,vx:330,owner:1});e.update(0.05);};
  strike();const round1={wins:[...e.roundWins],score:e.score,level:T('levelValue')};
  e.update(1.3);strike();
  const end={status:T('statusPill'),title:T('overlayTitle'),desc:T('overlayDescription'),stats:S()};
  const modes={};for(const m of ['sumo','hockey']){e.mode=m;e.init();modes[m]={running:e.running,round:e.round,ring:!!e.ring,rink:!!e.rink};}
  return {zones,keyboard,touch,touchMove,round1,end,modes};});
 assert.equal(v.zones.length,2,'dual-arena: two split touch zones');
 for(const z of v.zones){assert.ok(z.w>=44&&z.h>=44,'dual-arena: each half must be at least 44px');assert.ok(z.r*2>=44,'dual-arena: joystick must be at least 44px');}
 assert.ok(v.zones[0].x+v.zones[0].w<=v.zones[1].x,'dual-arena: the touch zones must not overlap');
 assert.ok(v.keyboard.p1>5&&v.keyboard.p2>5,'dual-arena: WASD and arrows must move both players');
 assert.ok(v.touch.d1>0.9&&v.touch.d2<-0.9,'dual-arena: left/right drags must steer the right player');
 assert.ok(v.touchMove.p1&&v.touchMove.p2,'dual-arena: simultaneous touches must move both players');
 assert.equal(v.round1.wins[0],1,'dual-arena: destroying the tank must win the round');
 assert.ok(v.round1.score>=120,'dual-arena: hits and rounds must score');
 assert.match(v.round1.level,/P1 1 : 0 P2/,'dual-arena: the round score must update');
 assert.equal(v.end.status,'已完成','dual-arena: two round wins must finish the match');
 assert.match(v.end.title,/P1 获胜 2 : 0/,'dual-arena: the settlement must report the 2:0 score');
 assert.match(v.end.desc,/局分 P1 2 : 0 P2/,'dual-arena: the settlement must list the round score');
 assert.match(v.end.desc,/共用时/,'dual-arena: the settlement must show elapsed time');
 assert.match(v.end.stats,/评级/,'dual-arena: the settlement panel must show a rating');
 assert.match(v.end.stats,/个人最佳/,'dual-arena: the settlement panel must show the mode best');
 assert.equal(v.modes.sumo.running,true,'dual-arena: sumo mode must start');
 assert.equal(v.modes.hockey.running,true,'dual-arena: hockey mode must start');
 assert.ok(v.modes.hockey.rink&&v.modes.sumo.ring,'dual-arena: each mode needs its own arena');
}},
'star-survivor':{label:'三武器伤害冷却 · 波次与碰撞 · 升级三选一 · Boss 胜负结算 · 双区触控',async run(page){
 const weapons=await page.evaluate(()=>window.__orbitModes.options.map(o=>o.id));
 assert.deepEqual(weapons,['pulse','arc','blade'],'star-survivor: three starting weapons');
 const v=await page.evaluate(()=>{
  const T=id=>document.getElementById(id).textContent,S=()=>document.getElementById('resultStats')?.textContent||'';
  const e=window.__orbitStage.engine;
  const zones=e.touchZones().map(z=>({kind:z.kind,w:z.w,h:z.h,r:z.r,x:z.x}));
  const startX=e.player.x;e.keys.add('KeyD');e.update(.2);e.keys.clear();const moved=e.player.x-startX;
  e.pointerDown(7,100,250);e.pointerMove(7,160,250);e.update(.2);const touchMoved=e.player.x>startX;e.pointerUp(7);
  e.pointerDown(8,690,410);const dashed=e.dashCd>0&&e.invuln>0;e.pointerUp(8);
  const foe={type:'drifter',x:e.player.x+60,y:e.player.y,r:14,hp:100,maxHp:100,speed:0,dmg:8,xp:3,flash:0,phase:0};
  e.enemies=[foe];e.weaponTimer=0;e.update(.01);const fired=e.bullets.length;
  if(e.bullets[0]){e.bullets[0].x=foe.x;e.tickBullets(.01);}
  const damaged=foe.hp<100;
  e.gainXp(e.xpNeed);const choosing=e.choosing,choiceCount=e.choices.length,choiceIds=new Set(e.choices.map(c=>c.id)).size;
  e.choose(0);const upgraded=e.upgrades.length;
  e.time=299.9;e.update(.2);const boss={spawned:!!e.boss,phase:e.boss?.phase||0};
  if(e.boss){e.boss.hp=e.boss.maxHp*.6;e.tickBoss(.016);boss.phase2=e.boss.phase;e.boss.hp=0;e.killBoss();}
  return {zones,moved,touchMoved,dashed,fired,damaged,choosing,choiceCount,choiceIds,upgraded,boss,status:T('statusPill'),title:T('overlayTitle'),desc:T('overlayDescription'),stats:S()};
 });
 for(const z of v.zones)assert.ok(z.w>=44&&z.h>=44&&z.r*2>=44,'star-survivor: touch targets must be at least 44px');
 assert.ok(v.zones[0].x+v.zones[0].w<=v.zones[1].x,'star-survivor: movement and skill zones must not overlap');
 assert.ok(v.moved>5,'star-survivor: keyboard movement must work');
 assert.equal(v.touchMoved,true,'star-survivor: virtual joystick must move the character');
 assert.equal(v.dashed,true,'star-survivor: the skill button must dash and grant invulnerability');
 assert.equal(v.fired,1,'star-survivor: the weapon must fire on cooldown');
 assert.equal(v.damaged,true,'star-survivor: bullets must damage enemies');
 assert.equal(v.choosing,true,'star-survivor: XP must pause for an upgrade');
 assert.equal(v.choiceCount,3,'star-survivor: level-up must offer three cards');
 assert.equal(v.choiceIds,3,'star-survivor: the three upgrade cards must be distinct');
 assert.equal(v.upgraded,1,'star-survivor: the chosen upgrade must apply');
 assert.equal(v.boss.spawned,true,'star-survivor: the boss must spawn at five minutes');
 assert.equal(v.boss.phase2,2,'star-survivor: the boss must enter phase two at 60% HP');
 assert.equal(v.status,'已完成','star-survivor: killing the boss must finish the run');
 assert.match(v.title,/BOSS 已击破/,'star-survivor: a boss kill must settle as a win');
 assert.match(v.desc,/存活 /,'star-survivor: settlement must show survival time');
 assert.match(v.desc,/击杀 /,'star-survivor: settlement must show kills');
 assert.match(v.desc,/武器 /,'star-survivor: settlement must show the weapon');
 assert.match(v.desc,/升级组合/,'star-survivor: settlement must show the upgrade combination');
 assert.match(v.stats,/评级/,'star-survivor: settlement panel must show a rating');
 assert.match(v.stats,/个人最佳/,'star-survivor: settlement panel must show the best');
}},
});
(async()=>{
 for(const key of Object.keys(specs))assert.ok(ids.includes(key),'Rule spec does not match any 2D game id: '+key);
 assert.equal(Object.keys(specs).length,ids.length,'Every 2D game needs an explicit spec: '+ids.filter(id=>!specs[id]).join(', '));
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const errors=[];
 try{
  const page=await browser.newPage({viewport:{width:1024,height:768}});
  page.on('pageerror',e=>errors.push(e.message));
  for(const id of ids){
   const spec=specs[id];
   assert.ok(spec&&typeof spec.run==='function','No explicit rule spec for 2D game: '+id);
   await page.goto('http://127.0.0.1:4173/'+id+'.html',{waitUntil:'domcontentloaded'});
   await page.locator('#startBtn').click();
   assert.ok(await page.evaluate(()=>!!(window.__orbitStage&&window.__orbitStage.engine)),'Engine did not attach for '+id);
   await spec.run(page);
   console.log('OK '+id+' · '+spec.label);
  }
  assert.deepEqual(errors,[],'Page errors:\n'+errors.join('\n'));
  console.log(ids.length+' 2D rule specs passed');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
