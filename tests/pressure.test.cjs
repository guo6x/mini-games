const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),P=require('../arcade-pressure-core.js');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');

const card=(s,r,up=true)=>({s,r,up});

test('pressure budgets exist for every entry that needs a clock or an error cap',()=>{
 for(const id of ['solitaire','mahjong','sudoku','crossword','jigsaw-puzzle','tangram','puzzle','sliding-puzzle','maze-runner']){
  assert.ok(P.pressureFor(id),id+' needs a pressure budget');
 }
 assert.equal(P.pressureFor('chess'),null);
 assert.equal(P.pressureFor('mahjong').time,240);
 assert.equal(P.pressureFor('sudoku').mistakes,5);
 assert.equal(P.pressureFor('sudoku').hints,3);
 assert.ok(P.pressureFor('puzzle').time>0&&P.pressureFor('sliding-puzzle').time>0);
});

test('maze-runner countdown shrinks per level and clamps at the last level',()=>{
 assert.equal(P.mazeLevelLimit(1),70);
 assert.equal(P.mazeLevelLimit(2),60);
 assert.equal(P.mazeLevelLimit(3),50);
 assert.equal(P.mazeLevelLimit(4),50,'extra levels keep the hardest budget');
 assert.ok(P.mazeLevelLimit(1)>P.mazeLevelLimit(3));
});

test('run score rewards speed and accuracy but a failed run scores zero',()=>{
 assert.equal(P.runScore({success:false,time:1,limit:100,moves:1,par:10}),0);
 const slow=P.runScore({time:300,limit:300,moves:120,par:100});
 const fast=P.runScore({time:30,limit:300,moves:100,par:100});
 assert.ok(fast>slow,'faster clears must rank higher');
 const clean=P.runScore({time:60,limit:300,moves:100,par:100,mistakes:0,maxMistakes:5});
 const messy=P.runScore({time:60,limit:300,moves:100,par:100,mistakes:4,maxMistakes:5});
 assert.ok(clean>messy,'fewer mistakes must rank higher');
 assert.ok(clean>=0&&clean<=100);
 assert.equal(P.rankOf(95,true),'S');
 assert.equal(P.rankOf(80,true),'A');
 assert.equal(P.rankOf(64,true),'B');
 assert.equal(P.rankOf(20,true),'C');
 assert.equal(P.rankOf(95,false),'D');
});

test('gradeRun reports rank and an honest label',()=>{
 const win=P.gradeRun({success:true,time:20,limit:200,moves:20,par:20});
 assert.equal(win.rank,'S');
 assert.match(win.label,/通关/);
 const loss=P.gradeRun({success:false});
 assert.equal(loss.rank,'D');
 assert.match(loss.label,/未达标/);
});

test('solitaire deadlock is reported when no draw, flip, foundation or stack exists',()=>{
 const locked={cols:[[card(0,13)],[card(1,13)],[card(2,13)],[card(3,13)]],founds:[[],[],[],[]],stock:[],waste:[]};
 assert.equal(P.solitaireHasMoves(locked),false,'four kings with no A and no free run cannot move');
 const shuffling={cols:[[card(0,13)],[card(1,13)],[]],founds:[[],[],[],[]],stock:[],waste:[]};
 assert.equal(P.solitaireHasMoves(shuffling),false,'shuffling a lone king into an empty column makes no progress');
 const openRun={cols:[[card(2,12)],[card(1,13)],[],[],[]],founds:[[],[],[],[]],stock:[],waste:[]};
 assert.equal(P.solitaireHasMoves(openRun),true,'a king that heads a run can still open a column');
});

test('solitaire still counts stock, waste, hidden cards, foundations and stacking as playable',()=>{
 const empty={cols:[[card(0,9)]],founds:[[],[],[],[]],stock:[],waste:[]};
 assert.equal(P.solitaireHasMoves({...empty,stock:[card(1,3,false)]}),true,'stock draw is a legal action');
 assert.equal(P.solitaireHasMoves({...empty,waste:[card(1,3)]}),true,'waste recycle is a legal action');
 assert.equal(P.solitaireHasMoves({cols:[[card(0,3,false)]],founds:[[],[],[],[]],stock:[],waste:[]}),true,'turning over a face-down card is a legal action');
 assert.equal(P.solitaireHasMoves({cols:[[card(2,6)],[card(0,1)]],founds:[[],[],[],[]],stock:[],waste:[]}),true,'an ace can enter an empty foundation');
 assert.equal(P.solitaireHasMoves({cols:[[card(0,7)],[card(1,8)]],founds:[[],[],[],[]],stock:[],waste:[]}),true,'a black 7 can be stacked on a red 8');
 assert.equal(P.solitaireHasMoves({cols:[[card(2,8)]],founds:[[],[],[],[]],stock:[],waste:[]}),false,'a lone 9 with no stock is stuck');
});

test('validRun and canStack follow alternating colour and descending rank',()=>{
 const col=[card(0,9),card(1,8),card(2,7)];
 assert.equal(P.validRun(col,0),true);
 assert.equal(P.validRun(col,1),true);
 assert.equal(P.validRun([card(0,9),card(2,8)],0),false,'same colour cannot stack');
 assert.equal(P.validRun([card(0,9),card(1,7)],0),false,'ranks must descend by one');
 assert.equal(P.validRun([card(0,9,false),card(1,8)],0),false,'a hidden card cannot lead a run');
 assert.equal(P.validRun([card(0,9,false),card(1,8)],1),true,'the visible part of a pile is still movable');
 assert.equal(P.canStack(card(1,8),card(0,9)),true);
 assert.equal(P.canStack(card(2,8),card(0,9)),false);
 assert.equal(P.canStack(card(0,13),null),true,'only a king may start an empty column');
 assert.equal(P.canStack(card(0,12),null),false);
});

test('every pressured catalog entry declares a failure ending and loads the shared kernel',()=>{
 const state={};vm.runInNewContext(read('games-data.js')+'\n;globalThis.items=GAMES_DATA;',state);
 const games=Array.from(state.items);
 for(const id of Object.keys(P.PRESSURE)){
  const g=games.find(x=>x.id===id);assert.ok(g,id+' is missing from games-data.js');
  assert.equal(g.ending,'有失败结局',id+' now has a clock or an error cap, so it needs a failure ending');
  assert.match(g.description,/限时|倒计时|错误|无解|超时|分钟/,id+' description must mention its pressure rule');
  const html=read(g.file);
  assert.ok(html.includes('arcade-pressure-core.js'),id+' must load arcade-pressure-core.js');
  assert.ok(html.indexOf('arcade-pressure-core.js')<html.indexOf('arcade-play.js'),id+' must load the kernel before the shell');
 }
 assert.equal(games.find(g=>g.id==='chess').ending,'有失败结局','untouched entries keep their own claims');
});

test('engine sources use the shared pressure kernel instead of private timers',()=>{
 for(const f of ['arcade-play.js','arcade-cortex.js','arcade-completion.js','arcade-final.js','arcade-more.js'])assert.match(read(f),/ORBIT_PRESSURE/,f+' must read the shared pressure kernel');
 const shell=read('arcade-play.js');
 assert.match(shell,/function resultStats/,'the shell must render the shared settlement panel');
 assert.match(shell,/resultStats\(detail\)/,'finish() must populate the settlement panel');
 assert.match(read('arcade-play.css'),/\.result-stats/,'the settlement panel needs styles');
 const maze=read('arcade-play.js');
 assert.match(maze,/mazeLevelLimit/,'maze-runner must read its countdown budget');
 assert.doesNotMatch(maze,/600-this\.time\*9/,'maze-runner must not score from an up-counting timer any more');
});

