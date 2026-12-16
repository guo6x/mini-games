const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const state={};vm.runInNewContext(read('games-data.js')+'\n;globalThis.games=GAMES_DATA',state);
const games=Array.from(state.games);
const pressure=require('../arcade-pressure-core.js');

/* Load every content pack exactly the way the pages do. */
const packs={};
{
 const ctx={window:{},document:{},console};ctx.globalThis=ctx;vm.createContext(ctx);
 for(const file of fs.readdirSync(path.join(root,'content')))vm.runInContext(read('content/'+file),ctx,{filename:file});
 Object.assign(packs,ctx.window.ORBIT_CONTENT||{});
}
const review={
 'typing-game':'standard','quiz':'standard','geography':'standard','hangman':'standard',
 'word-chain':'standard','cooking':'standard','dress-up':'lab','nonogram':'standard',
 'sokoban':'standard','crossword':'candidate','word-search':'standard','tangram':'candidate',
 'spot-difference':'lab'
};
const upgraded=['typing-game','quiz','geography','word-chain','cooking','crossword','tangram'];
const contentFiles={
 'typing-game':'content/typing.js','quiz':'content/quiz.js','geography':'content/geography.js',
 hangman:'content/hangman.js','word-chain':'content/word-chain.js',cooking:'content/cooking.js',
 'dress-up':'content/dress-up.js',nonogram:'content/nonogram.js',sokoban:'content/sokoban.js',
 crossword:'content/crossword.js','word-search':'content/word-search.js',tangram:'content/tangram.js',
 'spot-difference':'content/spot-difference.js'
};

test('tier review keeps the 13 content games at their evidence-backed levels',()=>{
 const counts={candidate:0,standard:0,lab:0};
 for(const g of games)counts[g.qualityTier]++;
 assert.deepEqual(counts,{candidate:7,standard:38,lab:14},'the catalogue must match the reviewed split');
 for(const [id,tier] of Object.entries(review)){
  const g=games.find(x=>x.id===id);
  assert.ok(g,id+' is missing from the catalogue');
  assert.equal(g.qualityTier,tier,id+' tier');
  assert.equal(g.featured,tier==='candidate',id+' featured must equal candidate');
  if(tier==='lab')assert.ok(g.qualityNote&&g.qualityNote.length>8,id+' lab entry keeps its limitation note');
 }
 const picks=games.filter(g=>g.qualityTier==='candidate').map(g=>g.id).sort();
 assert.deepEqual(picks,['2048','crossword','minesweeper','snake','space-shooter','tangram','tetris'],'only the seven reviewed editorial candidates');
});
test('every promoted game meets the objective promotion gates',()=>{
 for(const id of upgraded){
  const g=games.find(x=>x.id===id);
  assert.ok(g.modeCount>=3||g.levelCount>=3,id+' needs three difficulties or authored levels');
  assert.ok(['candidate','standard'].includes(g.qualityTier),id+' must leave the lab');
  const page=read(id+'.html');
  const script=contentFiles[id];
  assert.ok(fs.existsSync(path.join(root,script)),id+' content pack file is missing');
  assert.ok(page.includes(script),id+' page must load its content pack');
  const audit=read('tests/rules-audit.cjs');
  assert.ok(audit.includes(id+':{label:')||audit.includes("'"+id+"':{label:"),id+' needs a rules-audit spec');
 }
});
test('the two new candidates have timers, ratings and authored level pools',()=>{
 for(const id of ['crossword','tangram']){
  const g=games.find(x=>x.id===id);
  assert.equal(g.ending,'有失败结局');
  assert.ok(g.rulesTest&&fs.existsSync(path.join(root,g.rulesTest)),id+' must declare a rules test');
 }
 assert.equal(pressure.pressureFor('crossword').time,300);
 assert.equal(pressure.pressureFor('tangram').time,150);
 assert.equal(pressure.gradeRun({success:false}).rank,'D','a timed loss must settle as D rank');
 assert.equal(packs.crossword.sets.length,10,'crossword keeps ten authored boards');
 assert.equal(packs.crossword.modes.expert.to,10);
 assert.equal(packs.tangram.targets.length,12,'tangram keeps twelve authored targets');
 assert.equal(packs.tangram.targets.reduce((n,t)=>n+t.slots.length,0),84,'every tangram target keeps seven slots');
 assert.match(read('arcade-completion.js'),/时间到 · 填字挑战结束/,'crossword must end on timeout');
 assert.match(read('arcade-completion.js'),/幅未完成/,'tangram must end on timeout');
});
test('promoted standard games keep their failure path and content volume',()=>{
 const totalWords=mode=>mode.words.length;
 assert.equal(['easy','normal','hard'].map(m=>totalWords(packs.typing.modes[m])).reduce((a,b)=>a+b),210,'typing keeps 210 words');
 assert.equal(['general','advanced','expert'].map(m=>packs.quiz.modes[m].questions.length).reduce((a,b)=>a+b),108,'quiz keeps 108 questions');
 assert.equal(packs.geography.cities.length,40,'geography keeps 40 cities');
 assert.equal(['short','medium','long'].map(m=>packs.hangman.modes[m].words.length).reduce((a,b)=>a+b),60,'hangman keeps 60 words');
 assert.equal(packs['word-chain'].chains.length,5,'word-chain keeps five chains');
 assert.equal(packs['word-search'].modes.space.words.length,16,'each word-search theme keeps sixteen words');
 assert.equal(packs.cooking.recipes.length,20,'cooking keeps twenty recipes');
 for(const pack of [packs.typing,packs.quiz,packs.geography,packs.hangman,packs['word-chain'],packs.cooking,packs.crossword,packs['word-search'],packs.tangram])assert.equal(Object.keys(pack.modes).length,3);
 assert.match(read('arcade-more.js'),/时间用尽，地理探索结束/,'geography must fail on timeout');
 assert.match(read('arcade-more.js'),/寻词时间结束/,'word-search must fail on timeout');
 assert.match(read('arcade-cortex.js'),/解码失败/,'hangman must fail after eight wrong letters');
 assert.match(read('arcade-strategy.js'),/餐厅打烊/,'cooking must close on timeout');
 assert.match(read('arcade-strategy.js'),/星链中断/,'word-chain must fail when lives run out');
});
test('the remaining lab entries keep documented gaps instead of silent promotions',()=>{
 for(const id of ['dress-up','spot-difference']){
  const g=games.find(x=>x.id===id);
  assert.equal(g.qualityTier,'lab');
  assert.equal(g.ending,'无失败结局',id+' has no failure state yet');
  assert.ok(g.qualityNote.includes('仍')||g.qualityNote.includes('缺少'),id+' keeps a concrete gap note');
 }
 for(const id of ['crossword','tangram'])assert.equal(games.find(g=>g.id===id).qualityNote,undefined,'promoted candidates should not carry lab notes');
});
