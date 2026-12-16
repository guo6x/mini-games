const {chromium}=require('playwright'),assert=require('node:assert/strict');
const URL='http://127.0.0.1:4173/dual-arena.html';
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const errors=[];
 try{
  /* Desktop: both keyboard players move, and a round resolves in real play. */
  const desktop=await browser.newPage({viewport:{width:1440,height:960}});
  desktop.on('pageerror',e=>errors.push('desktop: '+e.message));
  await desktop.goto(URL,{waitUntil:'domcontentloaded'});
  await desktop.locator('#startBtn').click();
  assert.equal(await desktop.locator('#statusPill').textContent(),'进行中');
  const moved=await desktop.evaluate(()=>{
   const e=window.__orbitStage.engine,p1=e.p1.x,p2=e.p2.x;
   e.keys.add('KeyD');e.keys.add('ArrowLeft');e.update(0.2);e.keys.clear();
   return {p1:e.p1.x-p1,p2:p2-e.p2.x};
  });
  assert.ok(moved.p1>5,'desktop WASD must move P1');
  assert.ok(moved.p2>5,'desktop arrow keys must move P2');
  await desktop.waitForFunction(()=>{const e=window.__orbitStage.engine;return e.roundWins[0]+e.roundWins[1]>=1;},{timeout:9000});
  assert.equal(await desktop.locator('#statusPill').textContent(),'进行中','a round must resolve while the match continues');
  assert.match(await desktop.locator('#levelValue').textContent(),/P1 \d+ : \d+ P2/);

  /* Landscape phone: split touch zones, 44px targets, real drag on both halves. */
  const landscape=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
  landscape.on('pageerror',e=>errors.push('landscape: '+e.message));
  await landscape.goto(URL,{waitUntil:'domcontentloaded'});
  await landscape.locator('#startBtn').tap();
  assert.equal(await landscape.locator('.orientation-chip').count(),1);
  assert.equal(await landscape.locator('.touch-panel').evaluate(el=>el.hidden),true,'dual-arena is tap-only');
  assert.equal(await landscape.locator('.tap-hint').isVisible(),true,'the page must advertise dragging');
  const zones=await landscape.evaluate(()=>window.__orbitStage.engine.touchZones().map(z=>({p:z.player,w:z.w,h:z.h,r:z.joystick.r,x:z.x})));
  for(const z of zones){
   assert.ok(z.w>=44&&z.h>=44,'landscape touch zone under 44px: '+JSON.stringify(z));
   assert.ok(z.r*2>=44,'landscape joystick under 44px: '+JSON.stringify(z));
  }
  assert.ok(zones[0].x+zones[0].w<=zones[1].x,'landscape zones must not overlap');
  const before=await landscape.evaluate(()=>{const e=window.__orbitStage.engine;return {p1:e.p1.x,p2:e.p2.x};});
  await landscape.evaluate(()=>{
   const c=document.getElementById('stage'),r=c.getBoundingClientRect();
   const send=(type,id,x,y)=>c.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:id,pointerType:'touch',clientX:r.left+x*r.width/800,clientY:r.top+y*r.height/500}));
   send('pointerdown',11,100,250);send('pointermove',11,180,250);
   send('pointerdown',12,700,250);send('pointermove',12,620,250);
  });
  await landscape.waitForTimeout(280);
  const during=await landscape.evaluate(()=>{const e=window.__orbitStage.engine;return {p1:e.p1.x,p2:e.p2.x,d1:e.touchDir[0].x,d2:e.touchDir[1].x};});
  assert.ok(during.d1>0.9,'left half drag must steer P1');
  assert.ok(during.d2<-0.9,'right half drag must steer P2');
  assert.ok(during.p1>before.p1&&during.p2<before.p2,'both players must move from simultaneous touches');
  await landscape.evaluate(()=>{
   const c=document.getElementById('stage');
   c.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:11,pointerType:'touch'}));
   c.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:12,pointerType:'touch'}));
  });
  await landscape.waitForFunction(()=>{const e=window.__orbitStage.engine;return e.roundWins[0]+e.roundWins[1]>=1;},{timeout:9000});
  assert.ok(await landscape.evaluate(()=>{const e=window.__orbitStage.engine;return e.roundWins[0]+e.roundWins[1]>=1;}),'touch play must complete a round');

  /* Portrait phone: rotation guidance, playable stage and the same split zones. */
  const portrait=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  portrait.on('pageerror',e=>errors.push('portrait: '+e.message));
  await portrait.goto(URL,{waitUntil:'domcontentloaded'});
  await portrait.locator('#startBtn').tap();
  assert.equal(await portrait.locator('.orientation-guide').isVisible(),true,'portrait must offer rotate guidance');
  assert.ok(await portrait.locator('#stage').isVisible());
  const h=await portrait.locator('#stage').evaluate(c=>c.getBoundingClientRect().height);
  assert.ok(h>=220,'portrait stage collapsed: '+h);
  assert.equal(await portrait.locator('.touch-panel').evaluate(el=>el.hidden),true);
  assert.deepEqual(errors,[],'page errors:\n'+errors.join('\n'));
  console.log('dual-arena browser: desktop keyboard, landscape split touch, portrait guidance passed');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
