'use strict';
/* ORBIT SURVIVOR · 星火协议 — single-character roguelite survivor.
   Five-minute run, three starting weapons, three enemy families, one boss, in-run 1-of-3 upgrades.
   Zero dependencies, zero external assets. */
(function(){
 const W=800,H=500,RUN=300;
 const WEAPONS={
  pulse:{label:'脉冲手枪',cooldown:0.42,damage:12,range:440,color:'#7fe9ff',desc:'自动锁定最近的敌人，稳定单发'},
  arc:{label:'电弧线圈',cooldown:0.95,damage:9,range:330,chain:3,color:'#b69bff',desc:'电弧在三个目标之间跳跃'},
  blade:{label:'回旋刃',cooldown:1.15,damage:20,range:470,pierce:2,color:'#ffd28a',desc:'高伤穿透飞刃，可贯穿两名敌人'}
 };
 const ENEMIES={
  drifter:{hp:32,speed:55,dmg:8,r:14,xp:3,label:'漂泊者'},
  dart:{hp:18,speed:112,dmg:6,r:11,xp:2,label:'疾刺'},
  brute:{hp:92,speed:42,dmg:15,r:20,xp:7,label:'重壳'}
 };
 const POOL=[
  {id:'damage',label:'超载弹芯',desc:'全部武器伤害 +18%',apply:o=>{o.damageMul*=1.18;}},
  {id:'haste',label:'冷却矩阵',desc:'武器冷却 -12%',apply:o=>{o.cdMul=Math.max(.45,o.cdMul*.88);}},
  {id:'speed',label:'轻量骨架',desc:'移动速度 +10%',apply:o=>{o.speed*=1.1;}},
  {id:'vitality',label:'备用氧舱',desc:'最大生命 +25 并回复 25',apply:o=>{o.maxHp+=25;o.hp=Math.min(o.maxHp,o.hp+25);}},
  {id:'magnet',label:'引力拾取',desc:'经验拾取范围 +35%',apply:o=>{o.pickup*=1.35;}},
  {id:'dash',label:'相位引擎',desc:'闪避冷却 -15%',apply:o=>{o.dashCdMax=Math.max(1.2,o.dashCdMax*.85);}},
  {id:'multi',label:'分裂枪管',desc:'每次攻击额外发射 1 发',apply:o=>{o.shots++;}},
  {id:'pierce',label:'穿甲弹头',desc:'子弹可多穿透 1 个目标',apply:o=>{o.pierceBonus++;}},
  {id:'armor',label:'星尘护层',desc:'受到伤害 -10%',apply:o=>{o.armor=Math.max(.55,o.armor*.9);}},
  {id:'focus',label:'经验虹吸',desc:'经验获取 +20%',apply:o=>{o.xpMul*=1.2;}}
 ];
 window.ORBIT_SURVIVOR_META={
  'star-survivor':{
   name:'星火协议',sub:'5 分钟生存 · 三武器 · 三敌群 · 一个 Boss · 升级三选一',
   instruction:'移动躲避敌群，武器会自动攻击最近的敌人。按空格 / Shift 闪避并获得短暂无敌；手机横屏后左半区拖动移动，右半区点击闪避。击杀敌人收集经验，每次升级从三项强化中选一。撑到 5:00 后击败 Boss 即胜利，生命归零即失败。',
   hint:'先点冷却与移速，再补伤害；Boss 全场弹幕时优先横向绕行，不要贴边。',
   accent:'#ffd28a',controls:[]
  }
 };
 window.ORBIT_CONTENT_MODES=Object.assign(window.ORBIT_CONTENT_MODES||{},{
  'star-survivor':{default:'pulse',options:[
   {id:'pulse',label:'脉冲手枪 · 稳定单发'},
   {id:'arc',label:'电弧线圈 · 三目标连锁'},
   {id:'blade',label:'回旋刃 · 高伤穿透'}
  ]}
 });
 window.ORBIT_SURVIVOR=function(api){
  const {ctx,fill,text,points,level,finish,notify,tone,clamp,rand,keys}=api;
  const P=window.ORBIT_PRESSURE;
  let current=null;
  function ensurePointer(){
   const canvas=document.getElementById('stage');
   if(!canvas||canvas.__survivorBound)return;
   canvas.__survivorBound=true;
   try{canvas.style.touchAction='none';}catch(_){}
   const at=e=>{const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*W/(r.width||W),y:(e.clientY-r.top)*H/(r.height||H)};};
   canvas.addEventListener('pointerdown',e=>{
    if(!current||!current.running)return;
    e.preventDefault();const p=at(e);current.pointerDown(e.pointerId,p.x,p.y);
    try{canvas.setPointerCapture(e.pointerId);}catch(_){}
   });
   canvas.addEventListener('pointermove',e=>{
    if(!current||!current.running||!current.pointers.has(e.pointerId))return;
    e.preventDefault();const p=at(e);current.pointerMove(e.pointerId,p.x,p.y);
   });
   const up=e=>{if(!current)return;current.pointers.delete(e.pointerId);current.pointerUp(e.pointerId);};
   canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
  }
  const base={
   init(){
    if(!WEAPONS[this.mode])this.mode='pulse';
    current=this;
    this.keys=keys||new Set();this.pointers=new Map();this.running=true;this.choosing=false;this.pendingLevels=0;
    this.time=0;this.kills=0;this.score=0;this.levelNo=1;this.xp=0;this.xpNeed=8;this.xpMul=1;
    this.maxHp=100;this.hp=100;this.speed=190;this.damageMul=1;this.cdMul=1;this.armor=1;
    this.pickup=44;this.shots=1;this.pierceBonus=0;this.dashCdMax=3;this.dashCd=0;this.invuln=0;
    this.player={x:400,y:250,r:14,face:{x:1,y:0}};
    this.player.vx=0;this.player.vy=0;this.player.dashTime=0;this.player.dashVx=0;this.player.dashVy=0;
    this.enemies=[];this.bullets=[];this.enemyBullets=[];this.gems=[];this.zaps=[];this.choices=[];
    this.upgrades=[];this.spawnTimer=.8;this.spawnCounts={drifter:0,dart:0,brute:0};this.weaponTimer=.2;
    this.boss=null;this.bossSpawned=false;this.flash=0;
    ensurePointer();this.levelText();
   },
   levelText(){level('LV '+this.levelNo+' · '+Math.floor(this.xp)+' / '+this.xpNeed+' XP');},
   meta(){return WEAPONS[this.mode];},
   pointerDown(id,x,y){
    this.pointers.set(id,{x,y});
    if(this.choosing){const i=this.cardAt(x,y);if(i>=0)this.choose(i);return;}
    if(x<470)this.joystick={id,x0:x,y0:y,x:0,y:0};
    else this.dash();
   },
   pointerMove(id,x,y){
    if(this.choosing||!this.joystick||this.joystick.id!==id)return;
    const j=this.joystick;j.x=clamp((x-j.x0)/52,-1,1);j.y=clamp((y-j.y0)/52,-1,1);
   },
   pointerUp(id){
    if(this.joystick&&this.joystick.id===id){this.joystick=null;}
   },
   touchZones(){
    return [
     {kind:'move',x:0,y:0,w:470,h:H,r:56,joystick:{x:124,y:412,r:56}},
     {kind:'dash',x:566,y:316,w:194,h:164,r:50,joystick:{x:690,y:410,r:50}}
    ];
   },
   cardAt(x,y){
    for(let i=0;i<3;i++){const px=92+i*212,py=168;if(x>=px&&x<px+196&&y>=py&&y<py+220)return i;}
    return -1;
   },
   moveInput(){
    let x=0,y=0;const k=this.keys;
    if(k.has('KeyA')||k.has('ArrowLeft'))x--;
    if(k.has('KeyD')||k.has('ArrowRight'))x++;
    if(k.has('KeyW')||k.has('ArrowUp'))y--;
    if(k.has('KeyS')||k.has('ArrowDown'))y++;
    if(this.joystick){x+=this.joystick.x;y+=this.joystick.y;}
    const m=Math.hypot(x,y);if(m>1){x/=m;y/=m;}
    return {x,y,m:Math.min(1,m)};
   },
   dash(){
    if(this.dashCd>0||!this.running||this.choosing)return false;
    const inp=this.moveInput();
    const dir=inp.m>.1?inp:this.player.face;
    const m=Math.hypot(dir.x,dir.y)||1;
    this.player.dashTime=.17;this.player.dashVx=dir.x/m*720;this.player.dashVy=dir.y/m*720;
    this.dashCd=this.dashCdMax;this.invuln=Math.max(this.invuln,.34);tone(760);notify('相位闪避');
    return true;
   },
   update(dt){
    if(!this.running||this.choosing)return;
    this.time+=dt;this.flash=Math.max(0,this.flash-dt*4);
    if(this.dashCd>0)this.dashCd=Math.max(0,this.dashCd-dt);
    if(this.invuln>0)this.invuln=Math.max(0,this.invuln-dt);
    this.movePlayer(dt);
    if(this.time>=RUN&&!this.bossSpawned)this.spawnBoss();
    if(!this.bossSpawned)this.spawnWave(dt);
    for(const e of this.enemies)this.tickEnemy(e,dt);
    for(const z of this.zaps)z.life-=dt;
    this.zaps=this.zaps.filter(z=>z.life>0);
    this.tickWeapon(dt);
    this.tickBullets(dt);
    if(this.boss)this.tickBoss(dt);
    this.tickGems(dt);
    this.enemies=this.enemies.filter(e=>e.hp>0);
    this.levelText();
   },
   movePlayer(dt){
    const p=this.player;
    if(p.dashTime>0){p.dashTime-=dt;p.x+=p.dashVx*dt;p.y+=p.dashVy*dt;}
    else{
     const inp=this.moveInput();
     p.x+=inp.x*this.speed*dt;p.y+=inp.y*this.speed*dt;
     if(inp.m>.1){p.face={x:inp.x,y:inp.y};}
    }
    p.x=clamp(p.x,20,W-20);p.y=clamp(p.y,42,H-20);
   },
   spawnWave(dt){
    this.spawnTimer-=dt;
    if(this.spawnTimer>0)return;
    this.spawnTimer=Math.max(.5,1.55-this.time/240);
    const pool=['drifter'];if(this.time>35)pool.push('dart');if(this.time>95)pool.push('brute');if(this.time>170)pool.push('dart');
    const type=pool[Math.floor(rand(0,pool.length))],def=ENEMIES[type];
    const edge=Math.floor(rand(0,4));let x=0,y=0;
    if(edge===0){x=rand(40,W-40);y=46;}else if(edge===1){x=W-24;y=rand(60,H-30);}else if(edge===2){x=rand(40,W-40);y=H-24;}else{x=24;y=rand(60,H-30);}
    this.enemies.push({type,x,y,r:def.r,hp:def.hp,maxHp:def.hp,speed:def.speed,dmg:def.dmg,xp:def.xp,flash:0,phase:rand(0,6)});
    this.spawnCounts[type]=(this.spawnCounts[type]||0)+1;
   },
   tickEnemy(e,dt){
    if(e.hp<=0)return;
    e.flash=Math.max(0,e.flash-dt*6);
    const p=this.player,dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;
    let speed=e.speed;
    if(e.type==='dart'){e.phase+=dt*7;speed*=1+Math.sin(e.phase)*.28;}
    e.x+=dx/d*speed*dt;e.y+=dy/d*speed*dt;
    if(d<e.r+p.r+2)this.hurt(e.dmg);
   },
   hurt(n){
    if(!this.running||this.invuln>0)return;
    this.hp-=n*this.armor;this.invuln=.62;this.flash=1;tone(150);
    if(this.hp<=0){this.hp=0;this.settle(false);}
   },
   nearest(){
    const p=this.player;let best=null,bd=1e9;
    for(const e of this.enemies){if(e.hp<=0)continue;const d=Math.hypot(e.x-p.x,e.y-p.y);if(d<bd){bd=d;best=e;}}
    if(this.boss&&this.boss.hp>0){const d=Math.hypot(this.boss.x-p.x,this.boss.y-p.y);if(d<bd){bd=d;best=this.boss;}}
    return best;
   },
   tickWeapon(dt){
    this.weaponTimer-=dt;
    if(this.weaponTimer>0)return;
    const w=this.meta(),target=this.nearest();
    if(!target){this.weaponTimer=.15;return;}
    this.weaponTimer=Math.max(.12,w.cooldown*this.cdMul);
    if(this.mode==='arc')this.fireArc(target,w);
    else this.fireShot(target,w);
    tone(this.mode==='blade'?420:640);
   },
   fireShot(target,w){
    const p=this.player,dx=target.x-p.x,dy=target.y-p.y,d=Math.hypot(dx,dy)||1;
    const shots=this.shots;
    for(let i=0;i<shots;i++){
     const spread=(i-(shots-1)/2)*.12;
     const ang=Math.atan2(dy,dx)+spread;
     this.bullets.push({x:p.x,y:p.y,vx:Math.cos(ang)*(this.mode==='blade'?440:520),vy:Math.sin(ang)*(this.mode==='blade'?440:520),r:this.mode==='blade'?9:5,dmg:w.damage*this.damageMul,life:this.mode==='blade'?1.1:.95,pierce:(w.pierce||0)+this.pierceBonus,hits:new Set(),spin:this.mode==='blade',color:w.color});
    }
   },
   fireArc(target,w){
    const p=this.player,hit=[],pointsList=[p.x,p.y];let cur=target;
    for(let n=0;n<Math.min(w.chain,3+this.pierceBonus);n++){
     if(!cur)break;
     cur.hp-=w.damage*this.damageMul;cur.flash=1;hit.push(cur);
     pointsList.push(cur.x,cur.y);
     if(cur.hp<=0)this.killEnemy(cur);
     let best=null,bd=1e9;
     for(const e of this.enemies){if(e.hp<=0||hit.includes(e))continue;const d=Math.hypot(e.x-cur.x,e.y-cur.y);if(d<bd&&d<150){bd=d;best=e;}}
     cur=best;
    }
    this.zaps.push({points:pointsList,life:.16,color:w.color});
    if(hit.length>=w.chain)tone(820);
   },
   tickBullets(dt){
    for(const b of this.bullets){
     b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
     if(b.life<=0)continue;
     if(this.boss&&this.boss.hp>0&&Math.hypot(b.x-this.boss.x,b.y-this.boss.y)<this.boss.r+b.r){
      this.boss.hp-=b.dmg;this.boss.flash=.1;this.score+=2;
      if(b.pierce>0){b.pierce--;}else{b.life=0;}
      if(this.boss.hp<=0)this.killBoss();
      continue;
     }
     for(const e of this.enemies){
      if(e.hp<=0||b.hits.has(e))continue;
      if(Math.hypot(b.x-e.x,b.y-e.y)<e.r+b.r){
       e.hp-=b.dmg;e.flash=1;b.hits.add(e);this.score+=1;
       if(e.hp<=0)this.killEnemy(e);
       if(b.pierce>0)b.pierce--;else{b.life=0;}
       break;
      }
     }
    }
    this.bullets=this.bullets.filter(b=>b.life>0&&b.x>-20&&b.x<W+20&&b.y>-20&&b.y<H+20);
   },
   killEnemy(e){
    if(e.dead)return;e.dead=true;this.kills++;this.score+=10;
    this.gems.push({x:e.x,y:e.y,r:4,value:e.xp,vx:rand(-40,40),vy:rand(-40,40)});
    points(this.score);
   },
   tickGems(dt){
    const p=this.player;
    for(const g of this.gems){
     g.x+=g.vx*dt;g.y+=g.vy*dt;g.vx*=.94;g.vy*=.94;
     const d=Math.hypot(g.x-p.x,g.y-p.y);
     if(d<this.pickup){
      const m=d||1;g.x+=(p.x-g.x)/m*260*dt;g.y+=(p.y-g.y)/m*260*dt;
      if(d<24){g.dead=true;this.gainXp(g.value);}
     }
    }
    this.gems=this.gems.filter(g=>!g.dead);
   },
   gainXp(n){
    this.xp+=n*this.xpMul;
    while(this.xp>=this.xpNeed){
     this.xp-=this.xpNeed;this.levelNo++;this.pendingLevels++;
     this.xpNeed=Math.ceil(8*Math.pow(1.19,this.levelNo-1));
    }
    this.levelText();
    if(this.pendingLevels>0&&!this.choosing)this.openUpgrade();
   },
   openUpgrade(){
    if(this.pendingLevels<=0)return;
    const pick=POOL.slice().sort(()=>Math.random()-.5).slice(0,3);
    this.choices=pick;this.choosing=true;notify('升级 · 三选一');tone(880);
   },
   choose(i){
    if(!this.choosing||!this.choices[i])return;
    const c=this.choices[i];c.apply(this);this.upgrades.push(c.label);this.pendingLevels--;
    this.score+=25;points(this.score);this.choosing=false;this.choices=[];tone(700);
    notify('获得强化 · '+c.label);
    if(this.pendingLevels>0)this.openUpgrade();
    else this.weaponTimer=Math.min(this.weaponTimer,.12);
   },
   spawnBoss(){
    this.bossSpawned=true;this.boss={x:400,y:92,r:36,hp:960,maxHp:960,phase:1,fire:1.3,flash:0};
    this.enemies=[];this.enemyBullets=[];notify('警告：BOSS · 轨道吞噬者');tone(120);this.score+=100;
   },
   tickBoss(dt){
    const b=this.boss;if(!b||b.hp<=0)return;
    b.flash=Math.max(0,b.flash-dt*5);
    const ratio=b.hp/b.maxHp;
    const phase=ratio<=.33?3:ratio<=.66?2:1;
    if(phase!==b.phase){b.phase=phase;notify('BOSS 阶段 '+phase+' / 3');tone(phase===3?140:180);}
    const p=this.player,dx=p.x-b.x,dy=p.y-b.y,d=Math.hypot(dx,dy)||1;
    const speed=26+phase*10;
    b.x=clamp(b.x+dx/d*speed*dt,60,W-60);b.y=clamp(b.y+dy/d*speed*dt,72,H-60);
    if(d<b.r+p.r)this.hurt(16);
    b.fire-=dt;
    if(b.fire<=0){
     b.fire=Math.max(.55,1.4-phase*.22);
     const n=6+phase*2;
     for(let i=0;i<n;i++){const a=Math.PI*2*i/n+this.time*.4;this.enemyBullets.push({x:b.x,y:b.y,vx:Math.cos(a)*(120+phase*22),vy:Math.sin(a)*(120+phase*22),r:6,life:4,dmg:10});}
     tone(240);
    }
    for(const s of this.enemyBullets){s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt;if(Math.hypot(s.x-p.x,s.y-p.y)<s.r+p.r){this.hurt(s.dmg);s.life=0;}}
    this.enemyBullets=this.enemyBullets.filter(s=>s.life>0&&s.x>-20&&s.x<W+20&&s.y>-20&&s.y<H+20);
   },
   killBoss(){
    if(!this.boss||this.boss.hp>0)return;
    this.kills++;this.score+=500;points(this.score);this.settle(true);
   },
   settle(win){
    if(!this.running)return;this.running=false;this.choosing=false;
    const g=P?P.gradeRun({success:win,time:this.time,limit:RUN,moves:this.kills,par:45,mistakes:win?0:1,maxMistakes:1}):{rank:''};
    const combo=this.upgrades.length?this.upgrades.join(' / '):'无强化';
    finish(win?'5 分钟生存 · BOSS 已击破':'生命归零 · 星火熄灭',{
     fail:!win,rank:g.rank,best:this.score,
     lines:[
      '存活 '+Math.round(this.time)+' 秒 · 等级 '+this.levelNo,
      '击杀 '+this.kills+' · 经验 '+Math.floor(this.xp)+' / '+this.xpNeed,
      '武器 '+WEAPONS[this.mode].label+' · 升级组合 '+combo,
      '升级 '+this.upgrades.length+' 次 · BOSS 阶段 '+(this.boss?this.boss.phase:0)+' / 3'
     ]
    });
   },
   key(c){
    if(this.choosing){const i={Digit1:0,Digit2:1,Digit3:2}[c];if(i!=null)this.choose(i);return;}
    if(c==='Space'||c==='ShiftLeft'||c==='ShiftRight')this.dash();
   },
   draw(){
    fill(0,0,W,H,'#0b1020');
    for(let i=0;i<16;i++){const x=i*50,y=(i*37)%H;fill(x,y,2,2,'#26345a');}
    this.drawGems();this.drawEnemies();this.drawBullets();this.drawZaps();
    if(this.boss)this.drawBoss();
    this.drawPlayer();this.drawHud();
    this.drawJoystick();
    if(this.choosing)this.drawUpgrade();
   },
   drawPlayer(){
    const p=this.player;const blink=this.invuln>0&&Math.floor(this.time*20)%2===0;
    if(blink)return;
    ctx.fillStyle='#ffe6b8';ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill();
    fill(p.x-5,p.y-5,10,10,'#ff9d6b',5);
    const f=p.face,m=Math.hypot(f.x,f.y)||1;
    ctx.strokeStyle='#ffd28a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x+f.x/m*20,p.y+f.y/m*20);ctx.stroke();
  },
   drawEnemies(){
    for(const e of this.enemies){
     if(e.hp<=0)continue;
     const color=e.flash>0?'#fff':e.type==='brute'?'#ff8a8a':e.type==='dart'?'#ffc2d4':'#b7a4ff';
     ctx.fillStyle=color;ctx.beginPath();
     if(e.type==='dart'){ctx.moveTo(e.x,e.y-e.r);ctx.lineTo(e.x+e.r,e.y);ctx.lineTo(e.x,e.y+e.r);ctx.lineTo(e.x-e.r,e.y);}
     else if(e.type==='brute'){ctx.rect(e.x-e.r,e.y-e.r,e.r*2,e.r*2);}
     else{ctx.arc(e.x,e.y,e.r,0,7);}
     ctx.fill();
     if(e.hp<e.maxHp)fill(e.x-e.r,e.y-e.r-8,e.r*2,4,'#40213a',2),fill(e.x-e.r,e.y-e.r-8,e.r*2*(e.hp/e.maxHp),4,'#ff9db8',2);
    }
  },
   drawBullets(){
    for(const b of this.bullets){
     if(b.spin){ctx.save();ctx.translate(b.x,b.y);ctx.rotate(this.time*12);ctx.strokeStyle=b.color;ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,0,b.r,0,5);ctx.stroke();ctx.restore();}
     else fill(b.x-b.r,b.y-b.r,b.r*2,b.r*2,b.color,b.r);
    }
    for(const s of this.enemyBullets)fill(s.x-s.r,s.y-s.r,s.r*2,s.r*2,'#ff7a9e',s.r);
  },
   drawZaps(){
    for(const z of this.zaps){ctx.strokeStyle=z.color;ctx.lineWidth=3;ctx.globalAlpha=Math.max(0,z.life/.16);ctx.beginPath();ctx.moveTo(z.points[0],z.points[1]);for(let i=2;i<z.points.length;i+=2)ctx.lineTo(z.points[i],z.points[i+1]);ctx.stroke();ctx.globalAlpha=1;}
  },
   drawBoss(){
    const b=this.boss;const color=b.flash>0?'#fff':'#ff5f8f';
    fill(b.x-b.r,b.y-b.r,b.r*2,b.r*2,'#33172b',14);
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,7);ctx.fill();
    fill(b.x-14,b.y-14,28,28,'#2b1020',8);
    const bar=clamp(b.hp/b.maxHp,0,1);
    fill(180,54,440,12,'#3a2034',6);fill(180,54,440*bar,12,'#ff5f8f',6);
    text('BOSS '+Math.round(bar*100)+'% · 阶段 '+b.phase,400,38,14,'#ffd6e1','center');
  },
   drawGems(){
    for(const g of this.gems){ctx.fillStyle='#8ef0c8';ctx.beginPath();ctx.moveTo(g.x,g.y-5);ctx.lineTo(g.x+5,g.y);ctx.lineTo(g.x,g.y+5);ctx.lineTo(g.x-5,g.y);ctx.fill();}
  },
   drawHud(){
    fill(20,16,220,14,'#273355',7);fill(20,16,220*clamp(this.hp/this.maxHp,0,1),14,'#ff7a9e',7);
    text('HP '+Math.ceil(this.hp)+' / '+this.maxHp,20,42,13,'#ffd6e1');
    fill(20,52,220,8,'#273355',4);fill(20,52,220*clamp(this.xp/this.xpNeed,0,1),8,'#8ef0c8',4);
    text('LV '+this.levelNo,250,58,13,'#b9f3dd');
    text('TIME '+(this.time>=RUN?'BOSS':this.fmt(this.time)),400,26,20,'#f0f7ff','center');
    text('击杀 '+this.kills,620,26,16,'#cbe6ff','right');
    text(this.meta().label+' · '+this.upgrades.length+' 次强化',20,H-18,14,'#ffd28a');
    text(this.dashCd>0?'闪避 '+this.dashCd.toFixed(1)+'s':'闪避就绪',596,H-18,14,this.dashCd>0?'#8aa0c4':'#8ef0c8');
   },
   drawJoystick(){
    const z=this.touchZones()[0].joystick,j=this.joystick||{x:0,y:0};
    ctx.save();ctx.globalAlpha=.38;ctx.strokeStyle='#9fd8ff';ctx.lineWidth=3;ctx.beginPath();ctx.arc(z.x,z.y,z.r,0,7);ctx.stroke();ctx.fillStyle='#9fd8ff';ctx.beginPath();ctx.arc(z.x+(j.x||0)*38,z.y+(j.y||0)*38,22,0,7);ctx.fill();ctx.restore();
    text('移动',z.x,z.y-z.r-14,13,'#9fd8ff','center');
    const d=this.touchZones()[1].joystick;
    fill(d.x-d.r,d.y-d.r,d.r*2,d.r*2,this.dashCd>0?'#2c3756':'#3a2a4f',d.r);
    ctx.strokeStyle=this.dashCd>0?'#5b6a8f':'#ffd28a';ctx.lineWidth=3;ctx.beginPath();ctx.arc(d.x,d.y,d.r,0,7);ctx.stroke();
    text(this.dashCd>0?this.dashCd.toFixed(1):'闪避',d.x,d.y,18,this.dashCd>0?'#8aa0c4':'#ffe6b8','center');
   },
   drawUpgrade(){
    fill(0,0,W,H,'rgba(6,10,22,.82)');
    text('升级 · 三选一',400,100,30,'#ffe6b8','center');
    text('按 1 / 2 / 3 或点击卡牌',400,134,14,'#a9c7e8','center');
    for(let i=0;i<3;i++){
     const c=this.choices[i],x=92+i*212,y=168;
     fill(x,y,196,220,i===0?'#243a5e':'#202c48',16);
     ctx.strokeStyle='#ffd28a';ctx.lineWidth=2;ctx.strokeRect(x,y,196,220);
     text(String(i+1),x+24,y+30,22,'#ffd28a');
     text(c.label,x+98,y+116,21,'#f0f7ff','center');
     text(c.desc,x+98,y+158,13,'#a9c7e8','center');
    }
   },
   fmt(t){const m=Math.floor(t/60),s=Math.floor(t%60);return m+':'+String(s).padStart(2,'0');}
  };
  return {'star-survivor':()=>Object.assign(Object.create(base),{mode:'pulse'})};
 };
})();
