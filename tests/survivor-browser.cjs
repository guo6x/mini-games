const {chromium}=require('playwright'),assert=require('node:assert/strict');
const URL='http://127.0.0.1:4173/star-survivor.html';
const finishRun=async page=>{
 await page.evaluate(()=>{
  const e=window.__orbitStage.engine;
  e.time=299.9;e.update(.2);
  if(e.boss){e.boss.hp=1;e.boss.x=e.player.x+40;e.boss.y=e.player.y;e.weaponTimer=0;}
 });
 await page.waitForFunction(()=>document.getElementById('statusPill').textContent==='已完成',{timeout:5000});
};
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const errors=[];
 try{
  /* Desktop: keyboard movement, dash, keyboard upgrade and a complete boss run. */
  const desktop=await browser.newPage({viewport:{width:1440,height:960}});
  desktop.on('pageerror',e=>errors.push('desktop: '+e.message));
  await desktop.goto(URL,{waitUntil:'domcontentloaded'});
  await desktop.locator('#startBtn').click();
  assert.equal(await desktop.locator('#statusPill').textContent(),'进行中');
  const moved=await desktop.evaluate(()=>{const e=window.__orbitStage.engine,x=e.player.x;e.keys.add('KeyD');e.update(.2);e.keys.clear();return e.player.x-x;});
  assert.ok(moved>5,'desktop WASD must move the survivor');
  await desktop.keyboard.press('Space');
  assert.ok(await desktop.evaluate(()=>window.__orbitStage.engine.dashCd>0),'desktop Space must dash');
  await desktop.evaluate(()=>window.__orbitStage.engine.gainXp(window.__orbitStage.engine.xpNeed));
  assert.equal(await desktop.evaluate(()=>window.__orbitStage.engine.choosing),true,'level-up must pause gameplay');
  await desktop.keyboard.press('Digit1');
  assert.equal(await desktop.evaluate(()=>window.__orbitStage.engine.upgrades.length),1,'key 1 must take the first upgrade');
  await finishRun(desktop);
  assert.match(await desktop.locator('#overlayTitle').textContent(),/BOSS 已击破/);
  assert.match(await desktop.locator('#overlayDescription').textContent(),/存活 /);
  assert.match(await desktop.locator('#overlayDescription').textContent(),/击杀 /);
  assert.match(await desktop.locator('#overlayDescription').textContent(),/武器 /);
  assert.match(await desktop.locator('.result-stats').textContent(),/评级/);

  /* Landscape phone: split joystick and skill button, 44px targets and a full touch-driven run. */
  const landscape=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
  landscape.on('pageerror',e=>errors.push('landscape: '+e.message));
  await landscape.goto(URL,{waitUntil:'domcontentloaded'});
  await landscape.locator('#startBtn').tap();
  assert.equal(await landscape.locator('.orientation-chip').count(),1);
  assert.equal(await landscape.locator('.touch-panel').evaluate(el=>el.hidden),true,'star-survivor is tap-only');
  assert.equal(await landscape.locator('.tap-hint').isVisible(),true,'the page must advertise touch');
  const zones=await landscape.evaluate(()=>window.__orbitStage.engine.touchZones().map(z=>({kind:z.kind,w:z.w,h:z.h,r:z.r,x:z.x})));
  assert.equal(zones.length,2);
  for(const z of zones)assert.ok(z.w>=44&&z.h>=44&&z.r*2>=44,'landscape target under 44px: '+JSON.stringify(z));
  assert.ok(zones[0].x+zones[0].w<=zones[1].x,'move and dash zones must not overlap');
  const before=await landscape.evaluate(()=>window.__orbitStage.engine.player.x);
  await landscape.evaluate(()=>{
   const c=document.getElementById('stage'),r=c.getBoundingClientRect();
   const send=(t,id,x,y)=>c.dispatchEvent(new PointerEvent(t,{bubbles:true,pointerId:id,pointerType:'touch',clientX:r.left+x*r.width/800,clientY:r.top+y*r.height/500}));
   send('pointerdown',21,100,250);send('pointermove',21,180,250);
  });
  await landscape.waitForTimeout(260);
  assert.ok(await landscape.evaluate(()=>window.__orbitStage.engine.player.x)>before,'landscape joystick must move the survivor');
  await landscape.evaluate(()=>{const c=document.getElementById('stage');c.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:21,pointerType:'touch'}));});
  await landscape.evaluate(()=>{
   const c=document.getElementById('stage'),r=c.getBoundingClientRect();
   c.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:22,pointerType:'touch',clientX:r.left+690*r.width/800,clientY:r.top+410*r.height/500}));
   c.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:22,pointerType:'touch'}));
  });
  assert.ok(await landscape.evaluate(()=>window.__orbitStage.engine.dashCd>0),'landscape dash button must dash');
  await finishRun(landscape);
  assert.match(await landscape.locator('#overlayTitle').textContent(),/BOSS 已击破/,'touch play must settle a win');

  /* Portrait phone: rotation guidance and a playable stage. */
  const portrait=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  portrait.on('pageerror',e=>errors.push('portrait: '+e.message));
  await portrait.goto(URL,{waitUntil:'domcontentloaded'});
  await portrait.locator('#startBtn').tap();
  assert.equal(await portrait.locator('.orientation-guide').isVisible(),true,'portrait must offer rotate guidance');
  const h=await portrait.locator('#stage').evaluate(c=>c.getBoundingClientRect().height);
  assert.ok(h>=220,'portrait stage collapsed: '+h);
  assert.equal(await portrait.locator('.touch-panel').evaluate(el=>el.hidden),true);
  assert.deepEqual(errors,[],'page errors:\n'+errors.join('\n'));
  console.log('star-survivor browser: desktop keyboard, landscape touch run, portrait guidance passed');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
