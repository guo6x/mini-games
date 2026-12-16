/* Extended arcade mini-games: distinct objectives and real interaction. */
(() => {
'use strict';
window.ORBIT_EXTRA_META={
 'bubble-shooter':{name:'星泡连射',sub:'瞄准发射 · 三色消除 · 抵御降落',instruction:'点击画面上半部发射彩球。连接三颗或更多同色泡泡就会消失，连锁脱落有额外奖励。每五次发射泡泡阵列下降一层。',hint:'利用侧壁反弹，优先清理上方的泡泡。',accent:'#f3aaff'},
 'city-builder':{name:'微光之城',sub:'建造社区 · 税收取舍 · 污染与交通压力',instruction:'先选下方建筑再点空地。住宅提供人口，电厂供电，商店提供就业与税收，公园压制污染和交通。左侧可切换低/标准/高三档税率：税高收入多但幸福下降。第 6 天起人口达到 140 且幸福 65 即通关；幸福跌破 20 或任期结束未达标即失败。',hint:'只堆住宅和电厂会污染超标、就业不足；商店与公园要跟上。',accent:'#9df0d9'},
 fishing:{name:'深蓝垂钓',sub:'等待鱼讯 · 控制张力 · 连续钓获',instruction:'点击水面抛竿，出现“咬钩”时迅速点击。随后间歇点击收线：张力过高会断线，过低会浪费时间。钓上五条鱼就获胜。',hint:'鱼上钩后不要连续猛点，观察右侧张力条。',accent:'#7edcff'},
 'pet-care':{name:'星球萌宠',sub:'技能取舍 · 每日事件 · 三阶段照护目标',instruction:'先选一个技能（料理家 / 玩伴 / 护理师），再用四个按钮照护。每天 24 秒结束时检查当日阶段目标，未达成会失去一颗心；状态归零或两颗心耗尽即失败。连续三天达成目标即通关，金币有限，要想清楚优先级。',hint:'先补最接近目标的属性；技能只选一次，决定整局的省金币方向。',accent:'#f5b4dc'}
};
window.ORBIT_EXTRA=api=>{
 const {ctx,fill,text,points,level,finish,notify,tone,clamp,rand}=api;
 const round=(x,y,r,c)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();};
 return {
 'bubble-shooter':()=>({
  palette:['#81e4ff','#f5a5e7','#ffd58b','#98f5c2','#b59bff'],
  init(){this.cols=10;this.rows=11;this.grid=Array.from({length:11},(_,r)=>Array.from({length:10},()=>r<4?Math.floor(rand(0,5)):-1));this.bullet=null;this.shots=0;this.pop=0;this.next=Math.floor(rand(0,5));this.life=3;this.tick=0;},
  xy(x,y){return {x:204+x*43+(y%2)*21.5,y:41+y*38};},
  neighbors(x,y){const out=[];for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1],[y%2?1:-1,-1],[y%2?1:-1,1]]){const xx=x+dx,yy=y+dy;if(xx>=0&&xx<10&&yy>=0&&yy<11)out.push([xx,yy]);}return out;},
  click(x,y){if(this.bullet||y>=440)return;const dx=x-400,dy=y-465,len=Math.hypot(dx,dy);this.bullet={x:400,y:456,vx:dx/len*530,vy:Math.min(-180,dy/len*530),kind:this.next};this.next=Math.floor(rand(0,5));this.shots++;tone(540);},
  snap(b){let best=null,dist=1e9;for(let y=0;y<11;y++)for(let x=0;x<10;x++){if(this.grid[y][x]!==-1)continue;const q=this.xy(x,y),d=Math.hypot(q.x-b.x,q.y-b.y);if(d<dist){dist=d;best=[x,y];}}if(!best){finish('泡泡触底，挑战结束');return;}const [x,y]=best;this.grid[y][x]=b.kind;this.bullet=null;
   const connected=new Set(),todo=[[x,y]],kind=b.kind;while(todo.length){const [cx,cy]=todo.pop(),id=cy*10+cx;if(connected.has(id)||this.grid[cy][cx]!==kind)continue;connected.add(id);for(const [nx,ny] of this.neighbors(cx,cy))if(this.grid[ny][nx]===kind)todo.push([nx,ny]);}
   if(connected.size>=3){for(const id of connected)this.grid[Math.floor(id/10)][id%10]=-1;let anchored=new Set(),wave=[];for(let xx=0;xx<10;xx++)if(this.grid[0][xx]>=0)wave.push([xx,0]);while(wave.length){const [cx,cy]=wave.pop(),id=cy*10+cx;if(anchored.has(id)||this.grid[cy][cx]<0)continue;anchored.add(id);for(const p of this.neighbors(cx,cy))if(this.grid[p[1]][p[0]]>=0)wave.push(p);}let fallen=0;for(let yy=0;yy<11;yy++)for(let xx=0;xx<10;xx++)if(this.grid[yy][xx]>=0&&!anchored.has(yy*10+xx)){this.grid[yy][xx]=-1;fallen++;}this.pop+=connected.size+fallen;points(this.pop*20+fallen*10);notify('连消 '+connected.size+'，掉落 '+fallen);tone(820);}else notify('连成至少三颗同色泡泡才能消除');
   if(this.shots%5===0){this.grid.pop();this.grid.unshift(Array.from({length:10},()=>Math.floor(rand(0,5))));notify('泡泡阵列下降了一层！');}
   if(this.grid[10].some(v=>v>=0))finish('阵列触底，挑战结束');else if(this.grid.flat().every(v=>v===-1))finish('泡泡全部清除！');level('SHOT '+this.shots);
  },
  update(dt){this.tick+=dt;const b=this.bullet;if(!b)return;b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.x<196||b.x>620){b.x=clamp(b.x,196,620);b.vx*=-1;}let impact=b.y<39;for(let y=0;y<11&&!impact;y++)for(let x=0;x<10&&!impact;x++){if(this.grid[y][x]<0)continue;const q=this.xy(x,y);if(Math.hypot(q.x-b.x,q.y-b.y)<37)impact=true;}if(impact)this.snap(b);},
  draw(){fill(0,0,800,500,'#11142b');for(let i=0;i<26;i++)round((i*109)%800,(i*73+this.tick*12)%500,1.5,'#aabaff6c');fill(182,18,455,434,'#1a2544',17);for(let y=0;y<11;y++)for(let x=0;x<10;x++){const v=this.grid[y][x];if(v<0)continue;const q=this.xy(x,y);ctx.shadowBlur=12;ctx.shadowColor=this.palette[v];round(q.x,q.y,18,this.palette[v]);ctx.shadowBlur=0;round(q.x-5,q.y-7,6,'#ffffff86');}if(this.bullet){round(this.bullet.x,this.bullet.y,18,this.palette[this.bullet.kind]);}else round(400,456,18,this.palette[this.next]);text('NEXT',40,340,16,'#b8c8e9');round(80,395,18,this.palette[this.next]);text('消除 '+this.pop,40,62,22,'#e4f2ff');text('发射 '+this.shots,40,102,17,'#a8c3e5');text('点击上方瞄准',634,450,15,'#aac6ea');}
 }),
 'city-builder':()=>({
  types:[{name:'住宅',icon:'⌂'},{name:'电厂',icon:'⚡'},{name:'商店',icon:'$'},{name:'公园',icon:'✿'}],
  init(){const eco=window.ORBIT_ECONOMY;this.model=eco.createCity({});this.s=this.model.state;this.s.selected=1;this.rules=eco.CITY_RULES;this.actions=0;this.reported=false;level('人口 '+this.s.stats.people+' / '+this.rules.target.people);notify('先建住宅与电厂，再用商店提供就业、公园压制污染。');},
  click(x,y){
   if(this.s.status!=='playing')return;
   if(y>=430){
    const i=Math.floor((x-222)/144);
    if(i>=0&&i<4){this.s.selected=i+1;notify('已选择 '+this.types[i].name+'（¥'+this.rules.costs[['home','power','shop','park'][i]]+'）');}
    return;
   }
   if(x<212&&y>=244&&y<=330){
    const i=Math.floor((y-244)/28);
    if(i>=0&&i<3){this.model.setTax([0.12,0.18,0.24][i]);tone(520);notify('税率调整为 '+Math.round(this.s.tax*100)+'%');}
    return;
   }
   const col=Math.floor((x-222)/72),row=Math.floor((y-84)/56);
   if(col<0||col>7||row<0||row>5)return;
   const px=222+col*72,py=84+row*56;
   if(x<px||x>px+68||y<py||y>py+52)return;
   const r=this.model.build(row*8+col);
   if(r.ok){this.actions++;tone(680);notify(this.types[r.type-1].name+' 建成');}else notify(r.reason);
  },
  settle(){
   if(this.s.status==='playing'||this.reported)return;
   this.reported=true;
   const won=this.s.status==='won',st=this.s.stats;
   const pressure=window.ORBIT_PRESSURE;
   const grade=pressure?pressure.gradeRun({success:won,time:this.s.time,limit:this.rules.duration,moves:this.actions,par:18}):{rank:''};
   finish(this.s.reason,{fail:!won,rank:grade.rank,best:st.people*10+st.happy*2+Math.round(this.s.cash),moves:this.actions,lines:['人口 '+st.people+' / '+this.rules.target.people,'幸福 '+st.happy+' / '+this.rules.target.happy,'污染 '+st.pollution+' · 交通 '+st.traffic+' · 就业缺口 '+st.jobGap]});
  },
  update(dt){if(this.s.status!=='playing'){this.settle();return;}this.model.tick(dt);const st=this.model.recalc();this.s.stats=st;points(st.people*10+st.happy*2+Math.round(this.s.cash));level('人口 '+st.people+' / '+this.rules.target.people);this.settle();},
  draw(){
   const s=this.s,st=s.stats;
   fill(0,0,800,500,'#0b1c2e');
   text('微光之城  /  DAY '+s.day,20,28,19,'#d1fcfc');
   text('¥'+Math.round(s.cash),20,58,18,'#ffe1a2');
   text('人口 '+st.people+' / '+this.rules.target.people,20,88,14,'#a7e9ff');
   text('幸福 '+st.happy+' / '+this.rules.target.happy,20,112,14,'#a7eebf');
   text('就业缺口 '+st.jobGap,20,138,13,st.jobGap>0?'#f6c58f':'#a7eebf');
   text('污染 '+st.pollution+' · 交通 '+st.traffic,20,162,13,'#d9c0f5');
   text('日净收入 '+st.net,20,186,13,st.net>=0?'#9df0d9':'#ff9c9c');
   text('剩余 '+Math.max(0,Math.ceil(this.rules.duration-s.time))+'s',20,210,12,'#9fcbd9');
   text('税率（点击切换）',20,234,12,'#c7e2ff');
   [[0.12,'低税 12%'],[0.18,'标准 18%'],[0.24,'高税 24%']].forEach((row,i)=>{
    const y=246+i*28;
    fill(16,y,182,24,Math.abs(s.tax-row[0])<0.001?'#426b8d':'#223b56',7);
    text(row[1],26,y+12,12,'#e6fbff');
   });
   text('目标: 人口 '+this.rules.target.people+' / 幸福 '+this.rules.target.happy,20,352,11,'#9fcbd9');
   text('第 '+this.rules.minDay+' 天起可结算达标',20,370,11,'#9fcbd9');
   for(let row=0;row<6;row++)for(let col=0;col<8;col++){
    const v=s.grid[row*8+col],px=222+col*72,py=84+row*56;
    fill(px+2,py+2,68,52,v===0?'#1b3650':v===1?'#376c98':v===2?'#715e80':v===3?'#4a6a70':'#2a775f',8);
    if(v)text(this.types[v-1].icon,px+36,py+28,24,'#ddf9ff','center');
    else text('+',px+36,py+28,14,'#567c94','center');
   }
   const keys=['home','power','shop','park'];
   this.types.forEach((type,i)=>{
    const x=222+i*144,y=430;
    fill(x,y,136,54,s.selected===i+1?'#426b8d':'#223b56',10);
    text(type.icon,x+24,y+27,20,'#e6fbff','center');
    text(type.name,x+76,y+21,13,'#e6fbff','center');
    text('¥'+this.rules.costs[keys[i]],x+76,y+39,11,'#c2d3e9','center');
   });
  }
 }),
 fishing:()=>({
  init(){this.phase='idle';this.time=0;this.catch=0;this.energy=100;this.progress=0;this.tension=0;this.timer=0;this.bite=0;this.rarity=0;this.wave=0;this.last='点击海面抛竿';this.misses=0;},
  click(){if(this.phase==='idle'){this.phase='waiting';this.timer=rand(1.2,3.3);this.last='等待鱼讯…';notify(this.last);tone(260);}else if(this.phase==='waiting'){this.last='鱼还没咬钩，再等等';notify(this.last);}else if(this.phase==='bite'){this.phase='reel';this.progress=0;this.tension=10;this.timer=0;this.rarity=Math.floor(rand(0,4));this.last='上钩！间歇点击收线';notify(this.last);tone(840);}else if(this.phase==='reel'){this.progress+=10+this.rarity*2;this.tension+=20+this.rarity*3;this.last='收线中…';tone(450);if(this.tension>=100){this.escape('鱼线断裂！张力过高');return;}if(this.progress>=100){this.catch++;points(this.catch*180+this.rarity*70);level('FISH '+this.catch+'/5');this.phase='idle';this.last='钓获 '+['小蓝鱼','银尾鱼','金光鱼','深海珍宝'][this.rarity];notify(this.last);tone(920);if(this.catch>=5)finish('深海垂钓大师！');}}},
  escape(reason){this.phase='idle';this.misses++;this.last=reason;notify(reason);tone(140);if(this.misses>=5)finish('鱼线耗尽，再来一次');},
  update(dt){this.time+=dt;this.wave+=dt;if(this.phase==='waiting'){this.timer-=dt;if(this.timer<=0){this.phase='bite';this.bite=.9;this.last='咬钩！快点击！';notify(this.last);tone(860);}}else if(this.phase==='bite'){this.bite-=dt;if(this.bite<=0)this.escape('错过咬钩时机');}else if(this.phase==='reel'){this.tension=Math.max(0,this.tension-dt*24);this.progress=Math.max(0,this.progress-dt*2);this.timer+=dt;if(this.timer>14)this.escape('鱼挣脱了鱼钩');}if(this.time>=120)finish('两分钟结束，钓到 '+this.catch+' 条鱼');},
  draw(){fill(0,0,800,500,'#0a1b32');fill(0,200,800,300,'#0c3155');for(let i=0;i<9;i++){ctx.beginPath();ctx.strokeStyle='#61c4ef44';ctx.lineWidth=3;for(let x=0;x<=800;x+=18){const y=230+i*30+Math.sin(x/34+this.wave*2+i)*9;x===0?ctx.moveTo(x,y):ctx.lineTo(x,y);}ctx.stroke();}for(let i=0;i<9;i++){const x=(i*110+this.wave*(i%2?14:-12)+8000)%800,y=320+(i%3)*48;ctx.beginPath();ctx.ellipse(x,y,20+i%4*7,8+i%3*4,0,0,Math.PI*2);ctx.fillStyle='#5da5c064';ctx.fill();}ctx.strokeStyle='#e3d6ae';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(720,60);ctx.lineTo(430,200);ctx.stroke();if(this.phase!=='idle'){ctx.lineWidth=2;ctx.strokeStyle='#d6eaffbb';ctx.beginPath();ctx.moveTo(430,200);ctx.lineTo(420,this.phase==='reel'?360:325);ctx.stroke();}text('深蓝垂钓',33,51,28,'#d3f3ff');text('鱼获  '+this.catch+' / 5',33,99,19,'#afdbef');text('失误  '+this.misses+' / 5',33,132,16,'#d9adc8');text(this.last,35,451,22,'#fff0b4');if(this.phase==='bite'){text('● 咬钩！点击！',400,145,35,'#ffda99','center');}if(this.phase==='reel'){text('收线 '+Math.floor(this.progress)+'%',33,217,16,'#b6efff');fill(33,240,185,13,'#20344c',6);fill(33,240,185*this.progress/100,13,'#6fe4c8',6);text('张力 '+Math.floor(this.tension)+'%',33,280,16,'#f7c6d2');fill(33,302,185,13,'#283647',6);fill(33,302,185*this.tension/100,13,this.tension>75?'#ff7787':'#f4d693',6);}text(this.phase==='idle'?'点击抛竿':this.phase==='waiting'?'等待中…':this.phase==='bite'?'立即点击':'点击收线 / 停顿松线',490,445,17,'#b9e8ff');}
 }),
 'pet-care':()=>({
  init(){const eco=window.ORBIT_ECONOMY;this.model=eco.createPet({seed:Math.floor(Math.random()*1e9)});this.s=this.model.state;this.rules=eco.PET_RULES;this.actions=0;this.reported=false;this.t=0;level('DAY 1 / 3');notify('先选一个技能，再用四个按钮安排照护。');},
  costOf(name){
   const skill=this.s.skill?this.rules.skills[this.s.skill]:null;
   let cost=this.rules.actions[name].cost;
   if(skill&&((name==='feed'&&this.s.skill==='chef')||(name==='play'&&this.s.skill==='playmate')||(name==='clean'&&this.s.skill==='nurse')))cost-=skill.cost;
   return cost;
  },
  click(x,y){
   if(this.s.status!=='playing')return;
   if(y<408)return;
   if(!this.s.skill){
    const i=Math.floor((x-110)/190),ids=['chef','playmate','nurse'];
    if(i>=0&&i<3){const r=this.model.chooseSkill(ids[i]);if(r.ok){tone(720);notify('技能：'+r.skill.name+' — '+r.skill.desc);}}
    return;
   }
   const i=Math.floor((x-126)/143);
   if(i<0||i>3)return;
   const r=this.model.act(['feed','play','clean','rest'][i]);
   if(r.ok){this.actions++;tone(760);}else{notify(r.reason);tone(190);}
  },
  settle(){
   if(this.s.status==='playing'||this.reported)return;
   this.reported=true;
   const won=this.s.status==='won';
   const elapsed=(this.s.day-1)*this.rules.dayLength+this.s.clock;
   const pressure=window.ORBIT_PRESSURE;
   const grade=pressure?pressure.gradeRun({success:won,time:elapsed,limit:this.rules.days*this.rules.dayLength,moves:this.actions,par:24}):{rank:''};
   const avg=Math.round(Object.values(this.s.stats).reduce((a,b)=>a+b,0)/4);
   finish(this.s.reason,{fail:!won,rank:grade.rank,best:this.model.score(),moves:this.actions,lines:['完成阶段 '+this.s.met+' / '+this.rules.days,'平均状态 '+avg+' · 剩余金币 '+this.s.coins]});
  },
  update(dt){if(this.s.status!=='playing'){this.settle();return;}this.t+=dt;this.model.tick(dt);points(this.model.score());level('DAY '+this.s.day+' / 3');this.settle();},
  draw(){
   const s=this.s,goal=this.model.goal();
   const bars=[['饱腹','hunger','#ffd49a'],['整洁','clean','#89e8db'],['快乐','joy','#f6b6da'],['精神','energy','#9abfff']];
   fill(0,0,800,500,'#1b1932');
   for(let i=0;i<19;i++)round((i*137)%790,(i*49)%450,2,'#b9b1e044');
   ctx.shadowColor='#9978d0';ctx.shadowBlur=40;round(406,251,111,'#a9a0ef');ctx.shadowBlur=0;
   ctx.fillStyle='#c4baff';ctx.beginPath();ctx.ellipse(341,167,32,71,-.43,0,Math.PI*2);ctx.ellipse(470,167,32,71,.43,0,Math.PI*2);ctx.fill();
   round(406,242,104,'#d5baf4');
   round(374,242+Math.sin(this.t*3)*2,9,'#22213e');
   round(435,242+Math.sin(this.t*3)*2,9,'#22213e');
   ctx.strokeStyle='#3f315f';ctx.lineWidth=4;ctx.beginPath();ctx.arc(406,263,17,0,Math.PI);ctx.stroke();
   round(352,283,12,'#f29bbb99');round(458,283,12,'#f29bbb99');
   text('✦',406,133,34,'#ffe5a6','center');
   bars.forEach((bar,i)=>{
    const y=96+i*52,need=goal.goal[bar[1]];
    text(bar[0],22,y,14,'#d2dbf6');
    text('目标 '+need,22,y+19,10,goal.missing.includes(bar[1])?'#ff9c9c':'#9df0d9');
    fill(92,y+8,104,12,'#3d3e5d',6);
    fill(92,y+8,104*Math.min(1,s.stats[bar[1]]/100),12,bar[2],6);
   });
   text('DAY '+s.day+' / 3',600,44,20,'#f4dcfc');
   text('金币 '+s.coins,600,76,16,'#ffe5ab');
   text('剩 '+Math.ceil(Math.max(0,this.rules.dayLength-s.clock))+'s',600,102,12,'#a8b5db');
   text('♥'.repeat(s.hearts)+'♡'.repeat(Math.max(0,this.rules.hearts-s.hearts)),600,130,17,'#ffa7c4');
   const skill=s.skill?this.rules.skills[s.skill]:null;
   text(skill?'技能 '+skill.name:'未选技能',600,158,13,'#d8c9ff');
   text(s.event?s.event.text:'',400,332,12,'#f3c7d8','center');
   text(s.log,400,368,13,'#dbc9ef','center');
   if(!skill){
    const ids=['chef','playmate','nurse'];
    ids.forEach((id,i)=>{
     const def=this.rules.skills[id],x=110+i*190,y=408;
     fill(x,y,180,80,'#3a345b',14);
     text(def.name,x+90,y+22,17,'#f8f2ff','center');
     text(def.desc,x+90,y+48,11,'#cfc4ea','center');
     text('点击选择',x+90,y+68,10,'#9f93c4','center');
    });
   }else{
    [['feed','喂食','🥕'],['play','陪玩','★'],['clean','清洁','✦'],['rest','小憩','☾']].forEach((row,i)=>{
     const x=126+i*143;
     fill(x,416,133,66,'#3a345b',14);
     text(row[2],x+30,449,24,'#f6ddfb','center');
     text(row[1],x+93,442,14,'#f8f2ff','center');
     text('-'+this.costOf(row[0])+' 金',x+92,463,11,'#bbb4da','center');
    });
   }
  }
 })
 };
};
})();