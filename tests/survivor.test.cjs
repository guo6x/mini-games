const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const pressure=require('../arcade-pressure-core.js');

function boot(){
 const canvas={style:{},__survivorBound:false,listeners:{},addEventListener(t,f){this.listeners[t]=f;},setPointerCapture(){},getBoundingClientRect(){return{left:0,top:0,width:800,height:500};}};
 const math=Object.create(Math);math.random=()=>.99;
 const sandbox={Math:math,Set,Map,console,Date,document:{getElementById:id=>id==='stage'?canvas:null},ORBIT_PRESSURE:pressure};
 sandbox.window=sandbox;vm.createContext(sandbox);
 vm.runInContext(read('arcade-survivor.js'),sandbox,{filename:'arcade-survivor.js'});
 const finished=[];
 const api={ctx:new Proxy({},{get:()=>()=>{}}),fill(){},text(){},points(){},level(){},finish(m,d){finished.push({m,d});},notify(){},tone(){},clamp:(n,a,b)=>Math.min(b,Math.max(a,n)),rand:(a,b)=>b-1e-6,keys:new Set()};
 return {sandbox,api,finished};
}
const create=(b,mode='pulse')=>{const e=b.sandbox.ORBIT_SURVIVOR(b.api)['star-survivor']();e.mode=mode;e.init();return e;};
const enemy=(x,y,type='drifter')=>({type,x,y,r:14,hp:100,maxHp:100,speed:0,dmg:8,xp:3,flash:0,phase:0});

test('one character, three starting weapons, three enemy families and one boss',()=>{
 const b=boot();
 const modes=b.sandbox.ORBIT_CONTENT_MODES['star-survivor'];
 assert.deepEqual(Array.from(modes.options,x=>x.id),['pulse','arc','blade']);
 assert.equal(modes.options.length,3);
 for(const mode of ['pulse','arc','blade']){
  const e=create(b,mode);
  assert.equal(e.mode,mode);assert.equal(e.running,true);
  assert.ok(e.maxHp>=100&&e.speed>0&&e.player&&e.weaponTimer>=0,'base stats must exist');
  assert.equal(e.boss,null,'the boss must not spawn before five minutes');
 }
 const e=create(b,'pulse');
 assert.deepEqual(Array.from(Object.keys(e.spawnCounts)),['drifter','dart','brute']);
 assert.match(read('star-survivor.html'),/data-game="star-survivor"/);
 assert.match(read('star-survivor.html'),/arcade-survivor\.js[\s\S]*arcade-play\.js/);
});

test('weapons deal their damage and respect cooldowns',()=>{
 const b=boot();const e=create(b,'pulse');
 const w=e.meta(),foe=enemy(e.player.x+120,e.player.y);
 e.enemies=[foe];e.weaponTimer=0;e.update(.01);
 assert.equal(e.bullets.length,1,'a shot must be fired');
 assert.equal(foe.hp,100,'damage only lands on collision');
 e.bullets[0].x=foe.x;e.tickBullets(.01);
 assert.equal(foe.hp,100-w.damage,'pulse damage must match its stat');
 assert.equal(e.bullets.length,0,'the hit bullet must be consumed');
 const shotTimer=e.weaponTimer;
 e.update(.08);
 assert.equal(e.bullets.length,0,'the weapon must not fire again during cooldown');
 e.update(shotTimer);
 assert.equal(e.bullets.length,1,'the weapon must fire again after cooldown');
});

test('arc chains three targets and blade pierces through two',()=>{
 const b=boot();const e=create(b,'arc');
 e.enemies=[enemy(e.player.x+50,e.player.y),enemy(e.player.x+90,e.player.y+30),enemy(e.player.x+130,e.player.y-20),enemy(e.player.x+400,e.player.y+180)];
 e.weaponTimer=0;e.update(.01);
 assert.equal(e.zaps.length,1,'arc must draw a chain');
 assert.ok(e.enemies.slice(0,3).every(x=>x.hp<100),'arc must damage three targets');
 assert.equal(e.enemies[3].hp,100,'arc must not reach a target outside its chain');
 const blade=create(b,'blade');
 blade.enemies=[enemy(blade.player.x+80,blade.player.y),enemy(blade.player.x+160,blade.player.y+20)];
 blade.weaponTimer=0;blade.update(.01);
 const shot=blade.bullets[0];
 shot.x=blade.enemies[0].x;blade.tickBullets(.01);
 shot.x=blade.enemies[1].x;blade.tickBullets(.01);
 assert.ok(blade.enemies.every(x=>x.hp<100),'blade must pierce both targets');
});

test('enemy waves add all three families and accelerate before the boss',()=>{
 const b=boot();const e=create(b,'pulse');
 assert.equal(e.spawnWave(0),undefined);
 e.spawnTimer=0;e.time=0;e.spawnWave(0);
 assert.equal(e.spawnTimer,1.55,'early waves start slow');
 for(let i=0;i<8;i++){e.spawnTimer=0;e.time=50;e.spawnWave(0);}
 assert.ok(e.spawnCounts.dart>=1,'dart enemies unlock after 35 seconds');
 for(let i=0;i<40;i++){e.spawnTimer=0;e.time=100;e.spawnWave(0);}
 assert.ok(e.spawnCounts.drifter>0&&e.spawnCounts.dart>0&&e.spawnCounts.brute>0,'all three families must enter the wave pool');
 e.spawnTimer=0;e.time=240;e.spawnWave(0);
 assert.equal(e.spawnTimer,.55,'late waves reach the fastest interval');
});

test('contact damage respects invulnerability and ends the run at zero HP',()=>{
 const b=boot();const e=create(b,'pulse');
 e.enemies=[enemy(e.player.x,e.player.y)];
 e.update(.016);
 assert.equal(e.hp,92,'a drifter must remove eight HP');
 e.update(.016);
 assert.equal(e.hp,92,'invulnerability must block a second hit in the same window');
 e.invuln=0;e.hp=8;e.enemies=[enemy(e.player.x,e.player.y)];
 e.update(.016);
 assert.equal(b.finished.length,1,'zero HP must finish the run');
 assert.equal(b.finished[0].d.fail,true);
 assert.equal(b.finished[0].d.rank,'D');
 assert.ok(b.finished[0].d.lines[0].startsWith('存活 '));
});

test('level-up offers exactly three distinct upgrades and applies the pick',()=>{
 const b=boot();const e=create(b,'pulse');
 e.gainXp(e.xpNeed);
 assert.equal(e.choosing,true,'reaching the XP threshold must pause for a choice');
 assert.equal(e.choices.length,3);
 assert.equal(new Set(e.choices.map(c=>c.id)).size,3,'the three cards must be distinct');
 const score=e.score;
 e.choose(0);
 assert.equal(e.upgrades.length,1,'the chosen upgrade must be recorded');
 assert.equal(e.score,score+25);
 assert.equal(e.choosing,false,'one level must consume one choice');
 e.gainXp(e.xpNeed);
 const before=e.meta().cooldown*e.cdMul;
 e.choose(0);
 assert.ok(e.upgrades.length>=2,'later levels keep offering upgrades');
 assert.ok(e.pendingLevels>=0&&Number.isFinite(e.hp));
 assert.ok(e.xpNeed>8,'the XP curve must grow');
 assert.ok(before>0);
});

test('the boss appears at five minutes, escalates through three phases and rewards a win',()=>{
 const b=boot();const e=create(b,'pulse');
 e.time=299.9;e.update(.2);
 assert.ok(e.boss,'the boss must spawn at 300 seconds');
 assert.equal(e.boss.phase,1);
 assert.equal(e.bossSpawned,true);
 const max=e.boss.maxHp;
 e.boss.hp=max*.6;e.tickBoss(.016);
 assert.equal(e.boss.phase,2,'66% HP must enter phase two');
 e.boss.hp=max*.2;e.tickBoss(.016);
 assert.equal(e.boss.phase,3,'33% HP must enter phase three');
 e.boss.hp=0;e.killBoss();
 assert.equal(b.finished.length,1);
 const {m,d}=b.finished[0];
 assert.match(m,/BOSS 已击破/);
 assert.equal(d.fail,false);
 assert.match(d.rank,/^[SABC]$/);
 assert.ok(d.lines.some(x=>x.includes('存活 ')));
 assert.ok(d.lines.some(x=>x.includes('击杀 ')));
 assert.ok(d.lines.some(x=>x.includes('武器 ')));
 assert.ok(d.lines.some(x=>x.includes('升级组合')));
});

test('split touch controls expose 44px targets and drive movement plus dash',()=>{
 const b=boot();const e=create(b,'pulse');
 const zones=e.touchZones();
 assert.equal(zones.length,2);
 for(const z of zones){assert.ok(z.w>=44&&z.h>=44,'touch target must be at least 44px');assert.ok(z.r*2>=44,'touch radius must be at least 44px across');}
 assert.ok(zones[0].x+zones[0].w<=zones[1].x,'move and dash zones must not overlap');
 const x=e.player.x;
 e.pointerDown(1,100,250);e.pointerMove(1,160,250);e.update(.2);
 assert.ok(e.player.x>x,'the left virtual joystick must move the character');
 e.pointerUp(1);
 assert.equal(e.dashCd,0);
 e.pointerDown(2,690,410);
 assert.ok(e.dashCd>0,'the right skill button must trigger a dash');
 assert.ok(e.invuln>0,'dash must grant brief invulnerability');
 assert.equal(e.dash(),false,'dash cannot be chained while cooling down');
});
