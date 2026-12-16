'use strict';
/* ORBIT VERSUS · 双轨对决 — local two-player couch versus, zero dependencies.
   Three modes, one arena each, best-of-three rounds, keyboard and split-screen touch. */
(function(){
 const W=800,H=500;
 const MODES={
  tank:{label:'坦克对决',tip:'自动射击 · 三格装甲 · 先击毁对手两局'},
  sumo:{label:'相扑推挤',tip:'把对手推出圆环 · 先赢两局'},
  hockey:{label:'空气曲棍球',tip:'把冰球打进对方球门 · 每局先得 2 分'}
 };
 window.ORBIT_DUEL_META={
  'dual-arena':{
   name:'双轨对决',sub:'本地双人同屏 · 坦克 / 相扑 / 曲棍球 · 三局两胜',
   instruction:'同一台设备上的双人对战：P1 使用 W A S D，P2 使用方向键；手机横屏后左半区拖动控制 P1，右半区拖动控制 P2。每局先赢两盘者拿下比赛。坦克对决自动射击、三格装甲；相扑把对手推出圆环；空气曲棍球每局先得 2 分。',
   hint:'坦克模式上下移动躲子弹；相扑沿圆环切向推；曲棍球先占住中线再补射。',
   accent:'#ffd28a',controls:[]
  }
 };
 window.ORBIT_CONTENT_MODES=Object.assign(window.ORBIT_CONTENT_MODES||{},{
  'dual-arena':{default:'tank',options:[
   {id:'tank',label:'坦克对决 · 三局两胜'},
   {id:'sumo',label:'相扑推挤 · 三局两胜'},
   {id:'hockey',label:'空气曲棍球 · 三局两胜'}
  ]}
 });
 window.ORBIT_DUEL=function(api){
  const {ctx,fill,text,points,level,finish,notify,tone,clamp,keys}=api;
  const P=window.ORBIT_PRESSURE;
  let current=null;
  const pointers=new Map();
  function ensurePointer(){
   const canvas=document.getElementById('stage');
   if(!canvas||canvas.__duelBound)return;
   canvas.__duelBound=true;
   try{canvas.style.touchAction='none';}catch(_){}
   const at=e=>{const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*W/(r.width||W),y:(e.clientY-r.top)*H/(r.height||H)};};
   canvas.addEventListener('pointerdown',e=>{
    if(!current||!current.running)return;
    e.preventDefault();const p=at(e);pointers.set(e.pointerId,p);current.touchStart(e.pointerId,p.x,p.y);
    try{canvas.setPointerCapture(e.pointerId);}catch(_){}
   });
   canvas.addEventListener('pointermove',e=>{
    if(!current||!current.running||!pointers.has(e.pointerId))return;
    e.preventDefault();const p=at(e);current.touchMove(e.pointerId,p.x,p.y);
   });
   const up=e=>{if(!current)return;pointers.delete(e.pointerId);current.touchEnd(e.pointerId);};
   canvas.addEventListener('pointerup',up);
   canvas.addEventListener('pointercancel',up);
  }
  const vec=(x,y)=>{const m=Math.hypot(x,y);return m>1?{x:x/m,y:y/m}:{x,y};};
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const base={
   init(){
    if(!MODES[this.mode])this.mode='tank';
    current=this;
    this.keys=keys||new Set();this.running=true;this.roundWins=[0,0];this.round=0;this.score=0;this.elapsed=0;
    this.touch=new Map();this.touchDir=[{x:0,y:0},{x:0,y:0}];this.maxWins=2;
    ensurePointer();this.startRound();
   },
   startRound(){
    this.round++;this.roundState='play';this.restart=0;this.roundTime=0;this.bullets=[];this.goals=[0,0];
    if(this.mode==='tank'){
     this.arena={x:60,y:78,w:680,h:344};
     const first=this.round%2?0.95:0.5;
     this.p1={x:150,y:250,r:20,hp:3,fire:first};
     this.p2={x:650,y:250,r:20,hp:3,fire:this.round%2?0.5:0.95};
    }else if(this.mode==='sumo'){
     this.ring={x:400,y:250,r:172};
     this.p1={x:330,y:250,vx:0,vy:0,r:26};
     this.p2={x:470,y:250,vx:0,vy:0,r:26};
    }else{
     this.rink={x:70,y:80,w:660,h:340};this.goalTop=198;this.goalBottom=302;
     this.p1={x:250,y:250,vx:0,vy:0,r:24};
     this.p2={x:550,y:250,vx:0,vy:0,r:24};
     this.puck={x:400,y:250,vx:0,vy:0,r:13};
    }
    this.levelText();notify('第 '+this.round+' 局开始 · '+MODES[this.mode].tip);
   },
   levelText(){level('P1 '+this.roundWins[0]+' : '+this.roundWins[1]+' P2 · 第 '+this.round+' 局');},
   input(player){
    let x=0,y=0;
    if(player===1){if(this.keys.has('KeyA'))x--;if(this.keys.has('KeyD'))x++;if(this.keys.has('KeyW'))y--;if(this.keys.has('KeyS'))y++;}
    else{if(this.keys.has('ArrowLeft'))x--;if(this.keys.has('ArrowRight'))x++;if(this.keys.has('ArrowUp'))y--;if(this.keys.has('ArrowDown'))y++;}
    const t=this.touchDir[player-1]||{x:0,y:0};
    return vec(x+t.x,y+t.y);
   },
   touchStart(id,x,y){
    if(!this.running||this.roundState!=='play')return;
    const player=x<W/2?1:2;this.touch.set(id,{player,x0:x,y0:y});this.touchDir[player-1]={x:0,y:0};
   },
   touchMove(id,x,y){
    const t=this.touch.get(id);if(!t)return;
    this.touchDir[t.player-1]=vec(clamp((x-t.x0)/54,-1,1),clamp((y-t.y0)/54,-1,1));
   },
   touchEnd(id){
    const t=this.touch.get(id);if(!t)return;this.touch.delete(id);
    if(![...this.touch.values()].some(v=>v.player===t.player))this.touchDir[t.player-1]={x:0,y:0};
   },
   touchZones(){
    return [
     {player:1,x:0,y:0,w:W/2,h:H,joystick:{x:128,y:418,r:54}},
     {player:2,x:W/2,y:0,w:W/2,h:H,joystick:{x:W-128,y:418,r:54}}
    ];
   },
   winRound(player){
    if(this.roundState!=='play'||!this.running)return;
    this.roundState='over';this.roundWins[player-1]++;this.score+=100;points(this.score);
    tone(900);notify('P'+player+' 拿下第 '+this.round+' 局 · '+this.roundWins[0]+' : '+this.roundWins[1]);
    this.levelText();
    if(this.roundWins[player-1]>=this.maxWins)this.settle(player);
    else this.restart=1.15;
   },
   settle(winner){
    if(!this.running)return;this.running=false;
    const g=P?P.gradeRun({success:winner===1,time:this.elapsed,limit:300,moves:this.round,par:3,mistakes:this.roundWins[1],maxMistakes:2}):{rank:''};
    finish((winner===1?'P1':'P2')+' 获胜 '+this.roundWins[0]+' : '+this.roundWins[1],{
     fail:winner!==1,rank:g.rank,best:this.score,
     lines:[
      '局分 P1 '+this.roundWins[0]+' : '+this.roundWins[1]+' P2',
      '共用时 '+Math.round(this.elapsed)+' 秒',
      MODES[this.mode].label+' · 三局两胜 · 共 '+this.round+' 局',
      '本模式胜场 P1 '+this.roundWins[0]+' / P2 '+this.roundWins[1]
     ]
    });
   },
   update(dt){
    if(!this.running)return;
    this.elapsed+=dt;
    if(this.roundState==='over'){this.restart-=dt;if(this.restart<=0)this.startRound();return;}
    this.roundTime+=dt;
    if(this.mode==='tank')this.tickTank(dt);
    else if(this.mode==='sumo')this.tickSumo(dt);
    else this.tickHockey(dt);
   },
   tickTank(dt){
    const a=this.arena,speed=195;
    for(const [i,p] of [[1,this.p1],[2,this.p2]]){
     const inp=this.input(i);p.x=clamp(p.x+inp.x*speed*dt,a.x+p.r,a.x+a.w-p.r);p.y=clamp(p.y+inp.y*speed*dt,a.y+p.r,a.y+a.h-p.r);
     p.fire-=dt;
     if(p.fire<=0){p.fire=0.9;this.bullets.push({x:p.x+(i===1?p.r+4:-p.r-4),y:p.y,vx:(i===1?1:-1)*330,owner:i});tone(520);}
    }
    const keep=[];
    for(const b of this.bullets){
     b.x+=b.vx*dt;
     if(b.x<a.x-10||b.x>a.x+a.w+10)continue;
     const foe=b.owner===1?this.p2:this.p1;
     if(dist(b,foe)<=foe.r+7){
      foe.hp--;this.score+=20;points(this.score);tone(180);
      if(foe.hp<=0){this.winRound(b.owner);return;}
      continue;
     }
     keep.push(b);
    }
    this.bullets=keep;
   },
   tickSumo(dt){
    const ring=this.ring,speed=210;
    for(const [i,p] of [[1,this.p1],[2,this.p2]]){
     const inp=this.input(i);p.vx=(p.vx+inp.x*speed*4*dt)*0.92;p.vy=(p.vy+inp.y*speed*4*dt)*0.92;
     p.x+=p.vx*dt;p.y+=p.vy*dt;
    }
    const dx=this.p2.x-this.p1.x,dy=this.p2.y-this.p1.y,d=Math.hypot(dx,dy)||1,min=this.p1.r+this.p2.r;
    if(d<min){
     const nx=dx/d,ny=dy/d,push=(min-d)/2;
     this.p1.x-=nx*push;this.p1.y-=ny*push;this.p2.x+=nx*push;this.p2.y+=ny*push;
     this.p1.vx-=nx*45;this.p1.vy-=ny*45;this.p2.vx+=nx*45;this.p2.vy+=ny*45;tone(300);
    }
    const out1=Math.hypot(this.p1.x-ring.x,this.p1.y-ring.y)>ring.r+8;
    const out2=Math.hypot(this.p2.x-ring.x,this.p2.y-ring.y)>ring.r+8;
    if(out1&&out2){this.winRound(Math.hypot(this.p2.x-ring.x,this.p2.y-ring.y)>Math.hypot(this.p1.x-ring.x,this.p1.y-ring.y)?2:1);return;}
    if(out1){this.winRound(2);return;}
    if(out2){this.winRound(1);}
   },
   tickHockey(dt){
    const r=this.rink,speed=190;
    for(const [i,p] of [[1,this.p1],[2,this.p2]]){
     const inp=this.input(i);p.x=clamp(p.x+inp.x*speed*dt,r.x+p.r,r.x+r.w-p.r);p.y=clamp(p.y+inp.y*speed*dt,r.y+p.r,r.y+r.h-p.r);
     const d=dist(p,this.puck),min=p.r+this.puck.r;
     if(d<min){
      const nx=(this.puck.x-p.x)/(d||1),ny=(this.puck.y-p.y)/(d||1);
      this.puck.x=p.x+nx*min;this.puck.y=p.y+ny*min;
      this.puck.vx=nx*250;this.puck.vy=ny*250;tone(430);
     }
    }
    this.puck.vx*=0.995;this.puck.vy*=0.995;
    this.puck.x+=this.puck.vx*dt;this.puck.y+=this.puck.vy*dt;
    if(this.puck.y<r.y+this.puck.r){this.puck.y=r.y+this.puck.r;this.puck.vy=Math.abs(this.puck.vy);}
    if(this.puck.y>r.y+r.h-this.puck.r){this.puck.y=r.y+r.h-this.puck.r;this.puck.vy=-Math.abs(this.puck.vy);}
    const inGoal=this.puck.y>this.goalTop&&this.puck.y<this.goalBottom;
    if(this.puck.x<r.x+this.puck.r+4){
     if(inGoal)return this.goal(2);
     this.puck.x=r.x+this.puck.r+4;this.puck.vx=Math.abs(this.puck.vx);
    }
    if(this.puck.x>r.x+r.w-this.puck.r-4){
     if(inGoal)return this.goal(1);
     this.puck.x=r.x+r.w-this.puck.r-4;this.puck.vx=-Math.abs(this.puck.vx);
    }
   },
   goal(player){
    this.goals[player-1]++;this.score+=50;points(this.score);tone(850);
    notify('P'+player+' 进球 · 本局 '+this.goals[0]+' : '+this.goals[1]);
    if(this.goals[player-1]>=2){this.winRound(player);return;}
    this.puck={x:400,y:250,vx:0,vy:0,r:13};
   },
   joystick(player){
    const z=this.touchZones()[player-1].joystick;const t=this.touchDir[player-1]||{x:0,y:0};
    ctx.save();ctx.globalAlpha=0.4;ctx.strokeStyle='#9fd8ff';ctx.lineWidth=3;ctx.beginPath();ctx.arc(z.x,z.y,z.r,0,7);ctx.stroke();ctx.fillStyle='#9fd8ff';ctx.beginPath();ctx.arc(z.x+t.x*38,z.y+t.y*38,20,0,7);ctx.fill();ctx.restore();
    text(player===1?'P1 左半区':'P2 右半区',z.x,z.y-z.r-18,14,'#9fd8ff','center');
   },
   draw(){
    fill(0,0,W,H,'#0d1020');
    const mode=MODES[this.mode];
    text(mode.label,26,27,19,'#ffe6b8');
    text('P1 '+this.roundWins[0]+' : '+this.roundWins[1]+' P2',400,27,20,'#f0f7ff','center');
    text('第 '+this.round+' 局 · '+(this.roundState==='over'?'本局结束':'进行中'),612,27,14,'#a9c7e8','right');
    if(this.mode==='tank')this.drawTank();
    else if(this.mode==='sumo')this.drawSumo();
    else this.drawHockey();
    this.joystick(1);this.joystick(2);
    text('WASD = P1 · 方向键 = P2 · 手机左右半区拖动',400,490,14,'#b8d7f2','center');
   },
   drawTank(){
    const a=this.arena;
    fill(a.x,a.y,a.w,a.h,'#17233a',18);
    ctx.strokeStyle='#33557d';ctx.lineWidth=3;ctx.strokeRect(a.x,a.y,a.w,a.h);
    for(const [i,p] of [[1,this.p1],[2,this.p2]]){
     const color=i===1?'#78e6ff':'#ff9db8';
     ctx.fillStyle=color;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill();
     fill(p.x-4,p.y-p.r-11,p.r*2+8,7,'#e9f6ff',3);
     fill(p.x-4,p.y-p.r-11,(p.r*2+8)*(p.hp/3),7,color,3);
     fill(p.x+(i===1?p.r-2:-p.r-14),p.y-5,16,10,color,3);
    }
    for(const b of this.bullets)fill(b.x-6,b.y-3,12,6,b.owner===1?'#a9f4ff':'#ffc2d4',3);
    text('装甲 '+this.p1.hp+' / 3',88,100,13,'#78e6ff');
    text('装甲 '+this.p2.hp+' / 3',712,100,13,'#ff9db8','right');
   },
   drawSumo(){
    const g=this.ring;
    fill(g.x-g.r,g.y-g.r,g.r*2,g.r*2,'#171f33',16);
    ctx.strokeStyle='#6c5bd4';ctx.lineWidth=4;ctx.beginPath();ctx.arc(g.x,g.y,g.r,0,7);ctx.stroke();
    ctx.strokeStyle='#ffd28a';ctx.lineWidth=2;ctx.beginPath();ctx.arc(g.x,g.y,g.r*.55,0,7);ctx.stroke();
    for(const [i,p] of [[1,this.p1],[2,this.p2]]){
     const color=i===1?'#78e6ff':'#ff9db8';
     ctx.fillStyle=color;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill();
     fill(p.x-p.r,p.y-4,p.r*2,8,'#f6e6c8',4);
     text(i===1?'P1':'P2',p.x,p.y,p.r*.7,'#142138','center');
    }
    text('把对手推出圆环',400,462,14,'#c1b6f5','center');
   },
   drawHockey(){
    const r=this.rink;
    fill(r.x,r.y,r.w,r.h,'#112238',16);
    ctx.strokeStyle='#4c86b8';ctx.lineWidth=3;ctx.strokeRect(r.x,r.y,r.w,r.h);
    ctx.strokeStyle='#8bd8ff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(400,r.y);ctx.lineTo(400,r.y+r.h);ctx.stroke();
    ctx.beginPath();ctx.arc(400,250,54,0,7);ctx.stroke();
    fill(r.x-4,this.goalTop,12,this.goalBottom-this.goalTop,'#78e6ff',4);
    fill(r.x+r.w-8,this.goalTop,12,this.goalBottom-this.goalTop,'#ff9db8',4);
    for(const [i,p] of [[1,this.p1],[2,this.p2]]){
     const color=i===1?'#78e6ff':'#ff9db8';
     ctx.fillStyle=color;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill();
     text(i===1?'P1':'P2',p.x,p.y,p.r*.66,'#142138','center');
    }
    ctx.fillStyle='#fff3d1';ctx.beginPath();ctx.arc(this.puck.x,this.puck.y,this.puck.r,0,7);ctx.fill();
    text('P1 '+this.goals[0]+' : '+this.goals[1]+' P2',400,88,15,'#cbe6ff','center');
    text('每局先得 2 分',400,462,14,'#a9c7e8','center');
   }
  };
  return {'dual-arena':()=>Object.assign(Object.create(base),{mode:'tank'})};
 };
})();
