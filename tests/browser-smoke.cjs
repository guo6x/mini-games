const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const vmContext={};vm.runInNewContext(fs.readFileSync('games-data.js','utf8')+'\n;globalThis.items=GAMES_DATA;',vmContext);const games=Array.from(vmContext.items);const legacy=games.filter(g=>g.dimension==='2d');
const TAP_ONLY=['chess','gomoku','reversi','match3','mahjong','nonogram','word-search','jigsaw-puzzle','dress-up','hangman','checkers','tower-defense','spot-difference','cooking','farm','color-match','card-memory','memory-game','number-memory','quiz','geography','bubble-shooter','city-builder','fishing','pet-care','sudoku-killer','typing-game','math-game','dual-arena','star-survivor'];
(async()=>{const browser=await chromium.launch({headless:true,args:['--no-sandbox']});const errors=[];
try{
 const desktop=await browser.newPage({viewport:{width:1440,height:960}});
 desktop.on('pageerror',e=>errors.push('desktop: '+e.message));
 await desktop.goto('http://127.0.0.1:4173/index.html',{waitUntil:'domcontentloaded'});
 
 assert.equal(await desktop.locator('.game-card').count(),49,'Main catalog must avoid showing laboratory games');
 await desktop.locator('[data-view="lab"]').click();
 assert.equal(await desktop.locator('.game-card').count(),12,'12 lab games must remain reachable');
 assert.equal(await desktop.locator('.quality-note').count(),12,'Each lab game should declare its limitations');
 await desktop.locator('[data-view="all"]').click();
 assert.equal(await desktop.locator('.game-card').count(),61,'All 61 games remain browseable');
 await desktop.locator('[data-view="playable"]').click();

 assert.equal(await desktop.locator('canvas.game-poster').count(),49,'Curated homepage posters should render');
 const posterPixels=await desktop.locator('canvas.game-poster').first().evaluate(c=>{const d=c.getContext('2d').getImageData(15,20,1,1).data;return d[3]});
 assert.ok(posterPixels>0,'Poster canvas must actually draw pixels');
 await desktop.locator('#gameSearch').fill('赛车');assert.equal(await desktop.locator('.game-card').count(),1);
 for(const g of legacy){
  await desktop.goto('http://127.0.0.1:4173/'+g.file,{waitUntil:'domcontentloaded'});
  assert.equal(await desktop.locator('#stage').count(),1,'Missing stage '+g.id);
  assert.equal(await desktop.locator('#immersiveBtn').count(),1,'Missing fullscreen control '+g.id);
  await desktop.locator('#startBtn').click();
  assert.equal(await desktop.locator('#statusPill').textContent(),'进行中','Start '+g.id);
  await desktop.keyboard.press('ArrowRight');
  await desktop.locator('#pauseBtn').click();
  assert.equal(await desktop.locator('#statusPill').textContent(),'已暂停','Pause '+g.id);
  await desktop.locator('#pauseBtn').click();
  await desktop.locator('#resetBtn').click();
  assert.equal(await desktop.locator('#statusPill').textContent(),'进行中','Reset '+g.id);
 }

 await desktop.goto('http://127.0.0.1:4173/crossword.html',{waitUntil:'domcontentloaded'});
 await desktop.locator('#startBtn').click();
 await desktop.keyboard.press('KeyR');
 await desktop.keyboard.press('KeyP');
 assert.equal(await desktop.locator('#statusPill').textContent(),'进行中','R/P typing must not restart or pause crossword');
 await desktop.goto('http://127.0.0.1:4173/music-rhythm.html',{waitUntil:'domcontentloaded'});
 assert.equal(await desktop.locator('.lab-notice').count(),1,'Lab game must carry experimental status on its own page');
 
 await desktop.goto('http://127.0.0.1:4173/space-shooter.html',{waitUntil:'domcontentloaded'});
 assert.equal(await desktop.locator('#gameName').textContent(),'NEBULA STRIKE · 星云突围');
 assert.equal(await desktop.locator('#overlayTitle').textContent(),'星云战役 · 即将启航');

 await desktop.locator('#startBtn').click();
 await desktop.keyboard.press('Space');
 await desktop.waitForTimeout(900);
 assert.equal(await desktop.locator('#statusPill').textContent(),'进行中');
 assert.ok((await desktop.locator('#levelValue').textContent()).includes('WAVE'));

 await desktop.goto('http://127.0.0.1:4173/vector-run.html',{waitUntil:'domcontentloaded'});
 assert.equal(await desktop.locator('#startBtn').count(),1);
 assert.match(await desktop.locator('#rendererText').textContent(),/WEBGL|3D SOFTWARE/);
 await desktop.locator('#startBtn').click();
 assert.equal(await desktop.locator('#vectorView').getAttribute('data-phase'),'running');
 const origin=Number(await desktop.locator('#vectorView').getAttribute('data-player-x'));
 await desktop.keyboard.down('ArrowRight');await desktop.waitForTimeout(220);await desktop.keyboard.up('ArrowRight');
 const after=Number(await desktop.locator('#vectorView').getAttribute('data-player-x'));
 assert.ok(after>origin,'3D keyboard movement changes real world X coordinate');
 await desktop.keyboard.press('Space');
 assert.match(await desktop.locator('#abilityText').textContent(),/ACTIVE|COOLDOWN/);
 await desktop.locator('#pauseBtn').click();
 assert.match(await desktop.locator('#gameState').textContent(),/PAUSED/);
 await desktop.locator('#pauseBtn').click();
 await desktop.locator('#resetBtn').click();
 assert.equal(await desktop.locator('#vectorView').getAttribute('data-phase'),'running');

 /* P0-1: landscape-first play page. Complete stage, pause and restart must be visible without scrolling. */
 const landscape=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
 landscape.on('pageerror',e=>errors.push('landscape: '+e.message));
 for(const g of legacy){
  await landscape.goto('http://127.0.0.1:4173/'+g.file,{waitUntil:'domcontentloaded'});
  await landscape.locator('#startBtn').tap();
  assert.equal(await landscape.locator('#statusPill').textContent(),'进行中','Landscape start '+g.id);
  assert.equal(await landscape.locator('.orientation-chip').count(),1,'Landscape should declare recommended orientation '+g.id);
  const box=await landscape.evaluate(()=>{const c=document.getElementById('stage').getBoundingClientRect(),p=document.getElementById('pauseBtn').getBoundingClientRect(),r=document.getElementById('resetBtn').getBoundingClientRect();return {iw:innerWidth,ih:innerHeight,sw:document.documentElement.scrollWidth,canvas:{t:c.top,b:c.bottom,l:c.left,r:c.right,w:c.width,h:c.height},pause:{t:p.top,b:p.bottom},reset:{t:r.top,b:r.bottom},scrollY};});
  assert.ok(box.sw<=box.iw+1,'Landscape horizontal overflow '+g.id+': '+box.sw);
  assert.ok(box.canvas.t>=0&&box.canvas.b<=box.ih+1,'Landscape canvas clipped '+g.id+': '+JSON.stringify(box.canvas));
  assert.ok(box.canvas.h>=240,'Landscape stage too short '+g.id+': '+box.canvas.h);
  assert.ok(box.pause.b<=box.ih+1&&box.pause.t>=0,'Landscape pause hidden '+g.id+': '+JSON.stringify(box.pause));
  assert.ok(box.reset.b<=box.ih+1&&box.reset.t>=0,'Landscape restart hidden '+g.id+': '+JSON.stringify(box.reset));
  const stageInfo=await landscape.evaluate(()=>({controls:window.__orbitStage.controls(),board:window.__orbitStage.board,zoom:window.__orbitStage.zoom,cell:window.__orbitStage.cellCss(),tapOnly:document.querySelector('.touch-panel').hidden,labels:[...document.querySelectorAll('.touch-panel button')].map(b=>b.textContent),tapHint:!!document.querySelector('.tap-hint')&&!document.querySelector('.tap-hint').hidden,inputCount:window.__orbitInput.count}));
  if(TAP_ONLY.includes(g.id)){
   assert.ok(!stageInfo.controls.some(c=>c.startsWith('Arrow')),'Tap-only page must not expose direction keys: '+g.id);
   assert.ok(stageInfo.tapOnly&&stageInfo.tapHint,'Tap-only page must advertise tapping the stage: '+g.id);
  }
  for(const label of stageInfo.labels)assert.notEqual(label.trim(),'动作','Generic action label must not appear: '+g.id);
  const buttons=landscape.locator('.touch-panel [data-key]');
  const count=await buttons.count();
  for(let i=0;i<count;i++){
   const size=await buttons.nth(i).evaluate(b=>{const r=b.getBoundingClientRect();return {w:r.width,h:r.height,aria:b.getAttribute('aria-label')||''};});
   assert.ok(size.w>=43.5&&size.h>=43.5,'Touch target under 44px '+g.id+': '+JSON.stringify(size));
   assert.ok(size.aria.length>0,'Touch target needs an accessible name '+g.id);
  }
  for(let i=0;i<count;i++)await buttons.nth(i).click();
  if(count>0)assert.equal(await landscape.evaluate(()=>window.__orbitInput.count),stageInfo.inputCount+count,'Visible touch keys must reach the engine '+g.id);
  if(stageInfo.board){
   await landscape.locator('#immersiveBtn').click();
   await landscape.waitForTimeout(320);
   const zoomed=await landscape.evaluate(()=>({fullscreen:!!document.fullscreenElement,zoom:window.__orbitStage.zoom,cell:window.__orbitStage.cellCss()}));
   assert.equal(zoomed.fullscreen,true,'Immersive fullscreen failed '+g.id);
   assert.ok(zoomed.zoom>=1,'Board zoom state invalid '+g.id+': '+zoomed.zoom);
   assert.ok(zoomed.cell>=44,'Immersive board cell under 44px '+g.id+': '+zoomed.cell);
   await landscape.keyboard.press('Escape');
   await landscape.waitForTimeout(180);
  }
 }

 const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 mobile.on('pageerror',e=>errors.push('mobile: '+e.message));
 for(const g of legacy){
  await mobile.goto('http://127.0.0.1:4173/'+g.file,{waitUntil:'domcontentloaded'});
  await mobile.locator('#startBtn').tap();
  assert.equal(await mobile.locator('#statusPill').textContent(),'进行中','Mobile start '+g.id);
  assert.ok(await mobile.locator('#stage').isVisible(),'Stage hidden '+g.id);
  assert.ok(await mobile.locator('.orientation-guide').isVisible(),'Portrait must offer rotate-to-landscape guidance '+g.id);
  const canvasHeight=await mobile.locator('#stage').evaluate(c=>c.getBoundingClientRect().height);
  assert.ok(canvasHeight>=220,'Portrait canvas collapsed '+g.id+': '+canvasHeight);
  const touchSizes=await mobile.locator('.touch-panel [data-key]').evaluateAll(bs=>bs.map(b=>{const r=b.getBoundingClientRect();return {w:r.width,h:r.height};}));
  for(const size of touchSizes)assert.ok(size.w>=43.5&&size.h>=43.5,'Portrait touch target under 44px '+g.id+': '+JSON.stringify(size));

  if(g.id==='space-shooter'){
   const c=mobile.locator('#stage'),b=await c.boundingBox();
   await mobile.mouse.move(b.x+b.width*.5,b.y+b.height*.75);
   await mobile.mouse.down();await mobile.mouse.move(b.x+b.width*.62,b.y+b.height*.60,{steps:5});await mobile.mouse.up();
   await mobile.locator('.touch-panel [data-key="Space"]').tap();
   assert.equal(await mobile.locator('#statusPill').textContent(),'进行中');
  }
  const right=await mobile.locator('.touch-panel [data-key="ArrowRight"]').count();
  if(right)await mobile.locator('.touch-panel [data-key="ArrowRight"]').tap();
  else await mobile.locator('#stage').tap({position:{x:14,y:14}});
  await mobile.locator('#pauseBtn').tap();
  assert.equal(await mobile.locator('#statusPill').textContent(),'已暂停','Mobile pause '+g.id);
  await mobile.locator('#resetBtn').tap();
  assert.equal(await mobile.locator('#statusPill').textContent(),'进行中','Mobile reset '+g.id);
  const overflow=await mobile.evaluate(()=>Math.max(0,document.documentElement.scrollWidth-innerWidth));
  assert.ok(overflow<=20,'Horizontal overflow in '+g.id+': '+overflow+'px');
 }

 await mobile.goto('http://127.0.0.1:4173/vector-run.html',{waitUntil:'domcontentloaded'});
 await mobile.locator('#startBtn').tap();
 assert.equal(await mobile.locator('#vectorView').getAttribute('data-phase'),'running');
 const canvas=mobile.locator('#vectorView'),box=await canvas.boundingBox();
 const startX=Number(await canvas.getAttribute('data-player-x'));
 await mobile.mouse.move(box.x+box.width*.5,box.y+box.height*.5);
 await mobile.mouse.down();await mobile.mouse.move(box.x+box.width*.8,box.y+box.height*.5,{steps:8});await mobile.waitForTimeout(150);await mobile.mouse.up();
 const finalX=Number(await canvas.getAttribute('data-player-x'));
 assert.ok(finalX>startX,'Touch drag changes the 3D spacecraft position');
 await mobile.locator('#pulseBtn').tap();
 assert.match(await mobile.locator('#abilityText').textContent(),/ACTIVE|COOLDOWN/);
 await mobile.locator('#pauseBtn').tap();
 assert.match(await mobile.locator('#gameState').textContent(),/PAUSED/);
 await mobile.locator('#resetBtn').tap();
 assert.equal(await mobile.locator('#vectorView').getAttribute('data-phase'),'running');
 const overflow3d=await mobile.evaluate(()=>Math.max(0,document.documentElement.scrollWidth-innerWidth));
 assert.ok(overflow3d<=20,'3D mobile horizontal overflow: '+overflow3d);
  assert.deepEqual(errors,[],'Runtime JS errors: '+errors.join('\n'));
 console.log('59 legacy + 1 WebGL 3D desktop/portrait/landscape smoke passed');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
