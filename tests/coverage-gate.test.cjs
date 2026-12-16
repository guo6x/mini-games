const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const data={};vm.runInNewContext(fs.readFileSync(path.join(root,'games-data.js'),'utf8')+'\n;globalThis.items=GAMES_DATA;',data);
const ids=data.items.filter(g=>g.dimension==='2d').map(g=>g.id);
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');

test('every 2D entry has an explicit rules-audit spec and a mobile smoke loop',()=>{
 assert.equal(ids.length,58);
 const audit=read('tests/rules-audit.cjs');
 for(const id of ids){
  const re=new RegExp("(?:'|\")?"+esc(id)+"(?:'|\")?\\s*:\\s*\\{\\s*label:",'m');
  assert.match(audit,re,'rules-audit.cjs missing spec for '+id);
 }
 assert.match(audit,/Object\.keys\(specs\)\.length,ids\.length/,'rules-audit must fail when a spec is missing');
 assert.match(audit,/dimension==='2d'/,'rules-audit must enumerate the 2D catalog');

 const smoke=read('tests/browser-smoke.cjs');
 assert.match(smoke,/const legacy=games\.filter\(g=>g\.dimension==='2d'\)/,'browser-smoke must loop the 2D catalog');
 assert.ok((smoke.match(/for\(const g of legacy\)/g)||[]).length>=2,'browser-smoke needs both landscape and portrait per-entry loops');
 assert.match(smoke,/viewport:\{width:390,height:844\}/,'missing 390x844 portrait pass');
 assert.match(smoke,/viewport:\{width:844,height:390\}/,'missing 844x390 landscape pass');
 assert.match(smoke,/touch-panel \[data-key\]/,'missing touch-control size/response assertions');
 assert.match(smoke,/orientation-guide/,'missing portrait rotate guidance assertion');
 assert.match(smoke,/canvasHeight/,'missing canvas height assertion');
 assert.match(smoke,/scrollWidth-innerWidth/,'missing horizontal overflow assertion');
});

test('all 13 content packs are covered by the content test and loaded by their page',()=>{
 const packs=['typing','quiz','geography','hangman','word-chain','cooking','dress-up','nonogram','sokoban','crossword','word-search','tangram','spot-difference'];
 const content=read('tests/content-packs.test.cjs');
 for(const p of packs){
  assert.ok(content.includes("pack('"+p+"')")||content.includes("C['"+p+"']")||content.includes('content/'+p+'.js'),'content-packs.test.cjs missing '+p);
  assert.ok(fs.existsSync(path.join(root,'content',p+'.js')),'missing content file '+p);
 }
});

test('every 2D page loads the shared shell and the content pages load their pack first',()=>{
 for(const g of data.items.filter(x=>x.dimension==='2d')){
  const html=read(g.file);
  assert.ok(/arcade-play\.js|orbit-nebula-strike\.js|orbit-routes-game\.js/.test(html),g.id+' missing shared engine script');
 }
 const map={'typing-game':'typing','quiz':'quiz','geography':'geography','hangman':'hangman','word-chain':'word-chain','cooking':'cooking','dress-up':'dress-up','nonogram':'nonogram','sokoban':'sokoban','crossword':'crossword','word-search':'word-search','tangram':'tangram','spot-difference':'spot-difference'};
 for(const [id,pack] of Object.entries(map)){
  const html=read(id+'.html');
  assert.ok(html.includes('content/'+pack+'.js'),id+' must load its content pack');
  assert.ok(html.indexOf('content/'+pack+'.js')<html.indexOf('arcade-play.js'),id+' pack must load before arcade-play.js');
 }
});
