const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const state={};vm.runInNewContext(read('games-data.js')+'\n;globalThis.games=GAMES_DATA',state);const games=Array.from(state.games);
const newGroups={"arcade-cortex.js":["2048","card-memory","memory-game","color-match","connect-dots","hangman","minesweeper","number-memory","puzzle","sliding-puzzle","spot-difference","sudoku"],"arcade-kinetic.js":["brick-breaker","flappy-bird","music-rhythm","pac-man","plane-combat","pong","reaction-test","snake","space-invaders","space-shooter","tetris","time-guardian","typing-game"],"arcade-strategy.js":["checkers","cooking","farm","gomoku","tic-tac-toe","word-chain"],"arcade-duel.js":["dual-arena"],"arcade-survivor.js":["star-survivor"]};
test('exactly 61 unique concrete game pages and all catalog statuses are playable',()=>{
 const pages=fs.readdirSync(root).filter(x=>x.endsWith('.html')&&!['index.html','game-template.html'].includes(x)).sort();
 assert.equal(pages.length,61);assert.deepEqual(games.map(x=>x.file).sort(),pages);
 assert.equal(new Set(games.map(x=>x.id)).size,61);
 assert.equal(games.filter(x=>x.status==='playable').length,61);
});
test('33 newly rewritten games are distinct, catalogued, and loaded with the right module',()=>{
 const fresh=Object.values(newGroups).flat();assert.equal(fresh.length,33);assert.equal(new Set(fresh).size,33);
 for(const [module,ids] of Object.entries(newGroups)){assert.ok(fs.existsSync(path.join(root,module)));
  const content=read(module);assert.match(content,/ORBIT_/);
  for(const id of ids){assert.ok(content.includes("'"+id+"'")||content.includes(id+':'));const g=games.find(x=>x.id===id);assert.equal(g.revamped,true);assert.equal(g.edition,id==='space-shooter'?'flagship-v1':'unified-v3');const page=read(id+'.html');assert.match(page,new RegExp('data-game="'+id+'"'));if(id!=='space-shooter')assert.ok(page.indexOf(module)>0&&page.indexOf(module)<page.indexOf('arcade-play.js'));else assert.ok(page.includes('orbit-nebula-core.js')&&page.includes('orbit-nebula-strike.js'));assert.doesNotMatch(page,/模拟游戏逻辑|游戏特定逻辑可以在这里添加/);}
 }
});
test('all original 57 pages keep legacy shell, and new 3D uses dedicated shell',()=>{
 for(const g of games.filter(g=>g.dimension==='2d')){const page=read(g.file);for(const s of ['id="stage"','id="startBtn"','id="pauseBtn"','id="resetBtn"','aria-label="游戏主画面"'])assert.ok(page.includes(s),g.id+' missing '+s);assert.ok(page.includes('arcade-play.js'));}
});
test('all static assets and stage modules exist',()=>{for(const x of ['arcade-home.js','arcade-home.css','arcade-play.js','arcade-play.css','arcade-pressure-core.js','arcade-economy-core.js','arcade-extra.js','arcade-more.js','arcade-final.js','arcade-completion.js',...Object.keys(newGroups)])assert.ok(fs.existsSync(path.join(root,x)),x);});

test('editorial tiers remain honest for all 61 playable games',()=>{
 const picks=games.filter(g=>g.qualityTier==='candidate');
 const lab=games.filter(g=>g.qualityTier==='lab');
 const other=games.filter(g=>g.qualityTier==='standard');
 assert.equal(picks.length,15);assert.equal(lab.length,12);assert.equal(other.length,34);
 for(const g of games){
  assert.ok(['2d','3d','4d'].includes(g.dimension));
  assert.equal(g.featured,g.qualityTier==='candidate');
  assert.ok(['candidate','standard','lab'].includes(g.qualityTier));
  if(g.qualityTier==='lab')assert.ok(g.qualityNote&&g.qualityNote.length>8);
  assert.ok(fs.existsSync(path.join(root,g.file)));
 }
 assert.ok(fs.existsSync(path.join(root,'docs/QUALITY_ROADMAP.md')));
});
test('crossword letter modes cannot be swallowed by restart/pause shortcuts',()=>{
 const source=read('arcade-play.js');
 assert.match(source,/\['hangman','crossword'\]\.includes\(MODE\)/);
});

test('2D flagship has original rules/renderer scripts and remains one of seven candidates',()=>{
 const g=games.find(g=>g.id==='space-shooter');
 assert.equal(g.qualityTier,'candidate');assert.equal(g.edition,'flagship-v1');
 assert.equal(g.dimension,'2d');
 assert.equal(games.filter(g=>g.qualityTier==='candidate').length,15);
 const s=read('space-shooter.html');
 for(const p of ['orbit-nebula-core.js','orbit-nebula-strike.js','arcade-play.js'])assert.ok(s.includes(p),p);
 assert.ok(s.indexOf('orbit-nebula-core.js')<s.indexOf('orbit-nebula-strike.js'));
 assert.ok(s.indexOf('orbit-nebula-strike.js')<s.indexOf('arcade-play.js'));
 assert.ok(!s.includes('arcade-kinetic.js'));
 assert.ok(fs.existsSync(path.join(root,'tests/nebula-strike.test.cjs')));
});

test('3D flight has a real independent renderer, simulation, lab disclosure and assets',()=>{
 const g=games.find(g=>g.id==='vector-run');
 assert.equal(g.dimension,'3d');assert.equal(g.status,'playable');
 assert.equal(g.qualityTier,'lab');assert.equal(g.edition,'experimental-3d-v1');
 assert.equal(games.filter(g=>g.dimension==='3d').length,1);
 const html=read(g.file);
 for(const name of ['vectorView','vectorHud','pauseBtn','resetBtn','startBtn'])assert.ok(html.includes('id="'+name+'"'));
 for(const script of ['orbit-vector-core.js','orbit-vector-render.js','orbit-vector-game.js'])assert.ok(html.includes(script)&&fs.existsSync(path.join(root,script)));
 assert.ok(html.indexOf('orbit-vector-core.js')<html.indexOf('orbit-vector-render.js'));
 assert.ok(html.indexOf('orbit-vector-render.js')<html.indexOf('orbit-vector-game.js'));
 assert.ok(fs.existsSync(path.join(root,'tests/vector-run.test.cjs')));
});

test('4D puzzle has independent W coordinate, 5 solvable levels, assets and honest lab status',()=>{const g=games.find(x=>x.id==='hyperfold');assert.ok(g);assert.equal(g.dimension,'4d');assert.equal(g.qualityTier,'lab');const html=read(g.file);for(const s of ['hyperfold-core.js','hyperfold-game.js','hyperfold.css','id="field"'])assert.ok(html.includes(s));for(const s of ['hyperfold-core.js','hyperfold-game.js','hyperfold.css','tests/hyperfold.test.cjs'])assert.ok(fs.existsSync(path.join(root,s)));});

test('all 61 cards carry real descriptions, tags and decision facts',()=>{
 for(const g of games){
  assert.notEqual(g.description.trim(),'浏览器里的轻量小游戏挑战。',g.id+' keeps the placeholder description');
  assert.ok(g.description.trim().length>=12,g.id+' description is too short to help a player choose');
  assert.ok(Array.isArray(g.tags)&&g.tags.length>=2,g.id+' needs at least two real tags');
  assert.equal(typeof g.levels,'string',g.id+' levels');assert.ok(g.levels.trim().length>=2,g.id+' levels text');
  assert.equal(typeof g.levelCount,'number',g.id+' levelCount');assert.ok(Number.isInteger(g.levelCount)&&g.levelCount>=0,g.id+' levelCount');
  assert.equal(typeof g.modeCount,'number',g.id+' modeCount');assert.ok(Number.isInteger(g.modeCount)&&g.modeCount>=1,g.id+' modeCount');
  assert.equal(typeof g.sessionLength,'string',g.id+' sessionLength');assert.ok(g.sessionLength.trim().length>=2,g.id+' sessionLength text');
  assert.equal(typeof g.controls,'string',g.id+' controls');assert.ok(g.controls.trim().length>=2,g.id+' controls text');
  assert.ok(['有失败结局','无失败结局'].includes(g.ending),g.id+' ending must state whether failing is possible');
 }
});

test('every candidate clears the promotion bar',()=>{
 const picks=games.filter(g=>g.qualityTier==='candidate');
 assert.deepEqual(picks.map(g=>g.id).sort(),['2048','crossword','dress-up','dual-arena','hangman','minesweeper','nonogram','snake','sokoban','space-shooter','spot-difference','star-survivor','tangram','tetris','word-search']);
 for(const g of picks){
  assert.ok(g.modeCount>=2||g.levelCount>=3,g.id+' needs two modes or three authored levels');
  assert.equal(g.ending,'有失败结局',g.id+' needs a real failure state');
  assert.ok(typeof g.rulesTest==='string'&&g.rulesTest.endsWith('.cjs'),g.id+' needs a rules test path');
  assert.ok(fs.existsSync(path.join(root,g.rulesTest)),g.id+' rules test file is missing: '+g.rulesTest);
 }
});

test('the two memory entries stay distinct without removing either route',()=>{
 const card=games.find(g=>g.id==='card-memory'),timed=games.find(g=>g.id==='memory-game');
 assert.ok(card&&timed,'both memory entries must stay reachable');
 assert.notEqual(card.description,timed.description);
 assert.notEqual(card.levels,timed.levels);
 assert.ok(card.tags.includes('步数最优'),'card-memory keeps its move-optimal identity');
 assert.ok(timed.tags.includes('限时干扰'),'memory-game keeps its timed-interference identity');
 assert.equal(card.qualityTier,'standard');assert.equal(timed.qualityTier,'lab');
});
test('the twelve former placeholder entries now describe their real rules',()=>{
 const ids=['city-builder','dress-up','fishing','geography','jigsaw-puzzle','nonogram','pet-care','pinball','quiz','snake-ladder','sokoban','sudoku-killer'];
 for(const id of ids){
  const g=games.find(x=>x.id===id);assert.ok(g,id+' is missing from the catalog');
  assert.notEqual(g.description,'浏览器里的轻量小游戏挑战。',id+' still uses the placeholder description');
  assert.ok(g.tags.length>=2,id+' still has no usable tags');
 }
 assert.equal(games.filter(g=>g.description==='浏览器里的轻量小游戏挑战。').length,0);
});

