/* ORBIT ECONOMY: pure management kernels for farm / city / pet-care.
   Browser global + CommonJS export; no DOM, no timers, deterministic per seed. */
(function(root,factory){
'use strict';
const api=factory();
if(typeof module==='object'&&module.exports)module.exports=api;
if(typeof window!=='undefined')window.ORBIT_ECONOMY=api;
})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
function mulberry32(seed){
 let a=(seed|0)||1;
 return function(){a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
}

/* ---------------- Farm: crop cycles, price waves, market glut, contracts ---------------- */
const FARM_CROPS=[
 {id:'bean',name:'脉冲豆',icon:'🫘',seed:8,grow:4,base:15},
 {id:'radish',name:'星萝卜',icon:'🥕',seed:12,grow:7,base:26},
 {id:'wheat',name:'月光麦',icon:'🌾',seed:20,grow:10,base:44},
 {id:'melon',name:'晶莹果',icon:'🍈',seed:32,grow:15,base:76}
];
const FARM_RULES={
 plots:24,target:1100,ordersNeeded:3,duration:180,dayLength:12,
 startCash:120,startSeeds:{bean:8,radish:4,wheat:2,melon:1},
 packSize:3,glutWeight:0.09,glutDecay:2.5,glutFloor:0.4,
 orderSlots:3,orderBonus:28,missRep:0.06,repFloor:0.55
};
function cropById(id){return FARM_CROPS.find(c=>c.id===id)||FARM_CROPS[0];}
function cropWave(id,day){
 const h=(id.charCodeAt(0)*7+id.charCodeAt(1)*31)%17;
 return 0.8+0.4*(0.5+0.5*Math.sin(day*1.9+h*1.31));
}
function farmPrice(crop,day,glut,missed){
 const cropDef=typeof crop==='string'?cropById(crop):crop;
 const factor=clamp(1-FARM_RULES.glutWeight*(glut||0),FARM_RULES.glutFloor,1);
 const rep=clamp(1-FARM_RULES.missRep*(missed||0),FARM_RULES.repFloor,1);
 return Math.max(1,Math.round(cropDef.base*cropWave(cropDef.id,day||1)*factor*rep));
}
function makeOrder(items,day){
 let base=0;
 for(const item of items)base+=item.qty*cropById(item.crop).base;
 return {items,pay:Math.round(base*1.2)+FARM_RULES.orderBonus,expires:day+4};
}
function rollOrder(rand,day,forced){
 if(forced)return makeOrder(forced.items,day);
 const pick=exclude=>{
  for(let i=0;i<12;i++){
   const r=rand();
   const id=r<0.38?'bean':r<0.7?'radish':r<0.9?'wheat':'melon';
   if(id!==exclude)return id;
  }
  return 'bean';
 };
 const first=pick(null);
 const firstQty=first==='melon'?1:first==='wheat'?1+Math.floor(rand()*2):2+Math.floor(rand()*3);
 const items=[{crop:first,qty:firstQty}];
 if(rand()<0.5){
  const second=pick(first);
  items.push({crop:second,qty:second==='melon'?1:1+Math.floor(rand()*2)});
 }
 return makeOrder(items,day);
}
function createFarm(opts){
 const opt=opts||{},rand=mulberry32(opt.seed||17);
 const seeds={},storage={},glut={};
 for(const crop of FARM_CROPS){seeds[crop.id]=FARM_RULES.startSeeds[crop.id];storage[crop.id]=0;glut[crop.id]=0;}
 const state={
  cash:FARM_RULES.startCash,seeds,storage,glut,day:1,time:0,delivered:0,harvested:0,sold:0,missed:0,
  plots:Array.from({length:FARM_RULES.plots},()=>({crop:null,grow:0,water:false,ready:false})),
  orders:[],status:'playing',reason:'',target:FARM_RULES.target
 };
 state.orders.push(rollOrder(rand,1,{items:[{crop:'bean',qty:3}]}));
 state.orders.push(rollOrder(rand,1,{items:[{crop:'radish',qty:2},{crop:'bean',qty:1}]}));
 state.orders.push(rollOrder(rand,1,{items:[{crop:'wheat',qty:1},{crop:'bean',qty:2}]}));
 function score(){
  let stored=0;
  for(const crop of FARM_CROPS)stored+=storage[crop.id]*crop.base*0.6;
  return Math.max(0,Math.round(state.cash+state.delivered*60+state.harvested*8+stored));
 }
 function settle(){
  if(state.status!=='playing')return;
  if(state.cash>=state.target&&state.delivered>=FARM_RULES.ordersNeeded){state.status='won';state.reason='资金达标且完成 '+FARM_RULES.ordersNeeded+' 份订单';return;}
  if(state.time>=FARM_RULES.duration){state.status='lost';state.reason='经营季结束，未达成资金与订单目标';}
 }
 function advanceDay(){
  state.day++;
  for(let i=0;i<state.orders.length;i++){
   if(state.orders[i].expires<=state.day){
    state.missed++;
    state.orders[i]=rollOrder(rand,state.day);
   }
  }
 }
 return {
  state,crops:FARM_CROPS,rules:FARM_RULES,score,settle,
  price(id){return farmPrice(id,state.day,state.glut[id],state.missed);},
  trend(id){return farmPrice(id,state.day+1,state.glut[id],state.missed)-farmPrice(id,state.day,state.glut[id],state.missed);},
  plant(index,cropId){
   const plot=state.plots[index];
   if(!plot||plot.crop)return {ok:false,reason:'这块地已经有作物'};
   if(!seeds[cropId])return {ok:false,reason:cropById(cropId).name+'种子不足'};
   seeds[cropId]--;
   plot.crop=cropId;plot.grow=0;plot.water=false;plot.ready=false;
   return {ok:true};
  },
  water(index){
   const plot=state.plots[index];
   if(!plot||!plot.crop)return {ok:false,reason:'这块地还没有播种'};
   if(plot.ready)return {ok:false,reason:'作物已经成熟，直接收获'};
   if(plot.water)return {ok:false,reason:'已经浇过水了'};
   plot.water=true;
   return {ok:true};
  },
  harvest(index){
   const plot=state.plots[index];
   if(!plot||!plot.crop)return {ok:false,reason:'这块地没有作物'};
   if(!plot.ready)return {ok:false,reason:'还没成熟，先浇水等待生长'};
   const cropId=plot.crop;
   storage[cropId]++;state.harvested++;
   state.plots[index]={crop:null,grow:0,water:false,ready:false};
   settle();
   return {ok:true,crop:cropId};
  },
  sell(){
   const result={ok:false,reason:'仓库没有作物可以出售',gross:0,units:0};
   for(const crop of FARM_CROPS){
    const part=this.sellCrop(crop.id);
    if(part.ok){result.ok=true;result.gross+=part.gross;result.units+=part.units;}
   }
   if(!result.ok)result.reason='仓库没有作物可以出售';
   return result;
  },
  sellCrop(cropId){
   const crop=cropById(cropId),qty=storage[crop.id];
   if(!qty)return {ok:false,reason:'仓库没有'+crop.name,gross:0,units:0};
   const gross=qty*farmPrice(crop,state.day,glut[crop.id],state.missed);
   glut[crop.id]+=qty;
   storage[crop.id]=0;state.cash+=gross;state.sold+=qty;
   settle();
   return {ok:true,gross,units:qty};
  },
  buy(cropId){
   const crop=cropById(cropId),cost=crop.seed*FARM_RULES.packSize;
   if(state.cash<cost)return {ok:false,reason:'资金不足，需要 '+cost};
   state.cash-=cost;seeds[cropId]+=FARM_RULES.packSize;
   return {ok:true,cost};
  },
  deliver(index){
   const order=state.orders[index];
   if(!order)return {ok:false,reason:'没有可交付的订单'};
   const short=order.items.find(item=>storage[item.crop]<item.qty);
   if(short)return {ok:false,reason:'仓库里的'+cropById(short.crop).name+'不足 '+short.qty};
   for(const item of order.items)storage[item.crop]-=item.qty;
   state.cash+=order.pay;state.delivered++;
   state.orders.splice(index,1);
   state.orders.push(rollOrder(rand,state.day));
   settle();
   return {ok:true,pay:order.pay};
  },
  tick(dt){
   if(state.status!=='playing')return;
   state.time+=dt;
   while(state.day<1+Math.floor(state.time/FARM_RULES.dayLength))advanceDay();
   for(const crop of FARM_CROPS)glut[crop.id]=Math.max(0,glut[crop.id]-FARM_RULES.glutDecay*dt);
   for(const plot of state.plots){
    if(!plot.crop||plot.ready||!plot.water)continue;
    plot.grow+=dt;
    if(plot.grow>=cropById(plot.crop).grow)plot.ready=true;
   }
   settle();
  }
 };
}

/* ---------------- City: tax, pollution, traffic, jobs and a tight budget ---------------- */
const CITY_RULES={
 cash:300,duration:150,dayLength:10,minDay:6,tax:0.18,
 costs:{home:45,power:60,shop:70,park:35},
 target:{people:140,happy:65},bankrupt:-120,riot:20,
 startGrid:{19:1,20:2,27:3,28:4}
};
function cityRecalc(grid,tax){
 const count=n=>grid.filter(v=>v===n).length;
 const homes=count(1),power=count(2),shops=count(3),parks=count(4);
 const jobs=12+shops*26;
 const capacity=20+power*35;
 const people=Math.min(homes*25,capacity);
 const jobGap=Math.max(0,people-jobs);
 const pollution=Math.max(0,power*10+shops*5+homes*2-parks*9-6);
 const traffic=Math.max(0,homes*5+shops*6+power*3-parks*4-8);
 const happy=Math.round(clamp(58+parks*8+Math.min(shops,4)*2-pollution*0.5-jobGap*0.15-traffic*0.12-(tax-0.18)*120,0,100));
 const income=Math.round(people*tax*4+shops*15-traffic*0.4);
 const upkeep=2*(homes+shops+parks)+4*power;
 return {homes,power,shops,parks,jobs,capacity,people,jobGap,pollution,traffic,happy,income,upkeep,net:income-upkeep,tax};
}
function createCity(opts){
 const state={grid:Array(48).fill(0),cash:CITY_RULES.cash,day:1,time:0,tax:CITY_RULES.tax,status:'playing',reason:'',selected:1,stats:null};
 for(const [idx,type] of Object.entries(CITY_RULES.startGrid))state.grid[Number(idx)]=type;
 state.stats=cityRecalc(state.grid,state.tax);
 function settle(){
  if(state.status!=='playing')return;
  const s=state.stats;
  if(state.cash<CITY_RULES.bankrupt){state.status='lost';state.reason='财政破产，城市停摆';return;}
  if(s.happy<=CITY_RULES.riot){state.status='lost';state.reason='居民不满爆发，市政停摆';return;}
  if(state.day>=CITY_RULES.minDay&&s.people>=CITY_RULES.target.people&&s.happy>=CITY_RULES.target.happy&&state.cash>=0){
   state.status='won';state.reason='人口 '+s.people+' / 幸福 '+s.happy+'，城市达标';
   return;
  }
  if(state.time>=CITY_RULES.duration){state.status='lost';state.reason='任期结束，人口或幸福未达标';}
 }
 return {
  state,rules:CITY_RULES,recalc:()=>cityRecalc(state.grid,state.tax),settle,
  build(index){
   if(index<0||index>=48)return {ok:false,reason:'地块越界'};
   if(state.grid[index])return {ok:false,reason:'此格已有建筑'};
   const type=state.selected,cost=CITY_RULES.costs[['home','power','shop','park'][type-1]];
   if(state.cash<cost)return {ok:false,reason:'资金不足，需要 '+cost};
   state.cash-=cost;state.grid[index]=type;
   state.stats=cityRecalc(state.grid,state.tax);
   settle();
   return {ok:true,type,cost};
  },
  setTax(rate){
   state.tax=clamp(rate,0.08,0.3);
   state.stats=cityRecalc(state.grid,state.tax);
   settle();
   return state.tax;
  },
  tick(dt){
   if(state.status!=='playing')return;
   state.time+=dt;
   const days=1+Math.floor(state.time/CITY_RULES.dayLength);
   while(state.day<days){
    state.day++;
    state.stats=cityRecalc(state.grid,state.tax);
    state.cash+=state.stats.net;
    settle();
    if(state.status!=='playing')return;
   }
   settle();
  }
 };
}

/* ---------------- Pet care: decays, skills, daily events and stage goals ---------------- */
const PET_RULES={
 days:3,dayLength:24,start:{hunger:78,clean:82,joy:72,energy:72},coins:45,
 coinsPerDay:45,hearts:2,
 decay:{hunger:1.0,clean:0.88,joy:0.82,energy:0.88},
 actions:{
  feed:{cost:20,hunger:34,joy:6,clean:-5},
  play:{cost:11,joy:34,energy:-12,hunger:-5},
  clean:{cost:13,clean:38,joy:-4},
  rest:{cost:4,energy:38,hunger:-6}
 },
 skills:{
  chef:{name:'料理家',desc:'喂食更便宜且附加快乐',cost:5,joy:8},
  playmate:{name:'玩伴',desc:'陪玩更便宜且附加快乐',cost:4,joy:8},
  nurse:{name:'护理师',desc:'清洁更便宜，状态衰减变慢',cost:4,decay:0.12}
 },
 goals:[
  {hunger:50,clean:50,joy:50,energy:45},
  {hunger:55,clean:60,joy:72,energy:50},
  {hunger:60,clean:60,joy:60,energy:60}
 ],
 events:[
  {id:'visitor',text:'邻居来访：快乐上升，但屋里变乱',joy:12,clean:-10},
  {id:'storm',text:'沙尘暴：整洁大幅下降',clean:-16,energy:-6},
  {id:'cold',text:'降温：精神下滑，食量变大',energy:-14,hunger:-8}
 ]
};
function petScore(state){
 const s=state.stats;
 const avg=(s.hunger+s.clean+s.joy+s.energy)/4;
 return Math.max(0,Math.round((state.day-1)*320+Math.floor(avg*3)+state.actions*8+state.coins*0.4));
}
function createPet(opts){
 const opt=opts||{},rand=mulberry32(opt.seed||31);
 const state={
  stats:{...PET_RULES.start},coins:PET_RULES.coins,day:1,clock:0,actions:0,skill:null,
  hearts:PET_RULES.hearts,event:null,log:'欢迎来到宠物星球！',status:'playing',reason:'',met:0
 };
 function score(){return petScore(state);}
 function checkStats(){
  const lowest=Math.min(...Object.values(state.stats));
  if(lowest<=0){state.status='lost';state.reason='有状态归零，宠物没被照顾好';return false;}
  return true;
 }
 function settle(){
  if(state.status!=='playing')return;
  if(!checkStats())return;
 }
 function openDay(){
  state.clock=0;
  state.coins+=PET_RULES.coinsPerDay;
  if(state.day>1){
   const event=PET_RULES.events[Math.floor(rand()*PET_RULES.events.length)];
   state.event=event;
   for(const key of Object.keys(state.stats)){
    if(event[key])state.stats[key]=clamp(state.stats[key]+event[key],0,100);
   }
   state.log=event.text;
  }
 }
 return {
  state,rules:PET_RULES,score,settle,
  chooseSkill(id){
   if(state.skill)return {ok:false,reason:'已经选过技能'};
   if(!PET_RULES.skills[id])return {ok:false,reason:'未知技能'};
   state.skill=id;
   return {ok:true,skill:PET_RULES.skills[id]};
  },
  act(name){
   const base=PET_RULES.actions[name];
   if(!base)return {ok:false,reason:'未知动作'};
   const skill=state.skill?PET_RULES.skills[state.skill]:null;
   let cost=base.cost;
   if(skill&&name==='feed'&&state.skill==='chef')cost-=skill.cost;
   if(skill&&name==='play'&&state.skill==='playmate')cost-=skill.cost;
   if(skill&&name==='clean'&&state.skill==='nurse')cost-=skill.cost;
   if(state.coins<cost)return {ok:false,reason:'金币不足，需要 '+cost};
   state.coins-=cost;
   for(const key of Object.keys(base)){
    if(key==='cost')continue;
    state.stats[key]=clamp(state.stats[key]+base[key],0,100);
   }
   if(skill&&state.skill==='chef'&&name==='feed')state.stats.joy=clamp(state.stats.joy+skill.joy,0,100);
   if(skill&&state.skill==='playmate'&&name==='play')state.stats.joy=clamp(state.stats.joy+skill.joy,0,100);
   state.actions++;
   state.log='刚刚完成：'+({feed:'喂食',play:'陪玩',clean:'清洁',rest:'小憩'}[name]);
   settle();
   return {ok:true,cost};
  },
  goal(){
   const goal=PET_RULES.goals[Math.min(state.day,3)-1];
   const missing=Object.keys(goal).filter(key=>state.stats[key]<goal[key]);
   return {goal,missing,met:missing.length===0};
  },
  tick(dt){
   if(state.status!=='playing')return;
   state.clock+=dt;
   const skill=state.skill?PET_RULES.skills[state.skill]:null;
   const slow=skill&&skill.decay?1-skill.decay:1;
   for(const key of Object.keys(state.stats))state.stats[key]=clamp(state.stats[key]-PET_RULES.decay[key]*slow*dt,0,100);
   settle();
   if(state.status!=='playing')return;
   if(state.clock>=PET_RULES.dayLength){
    const result=this.goal();
    if(result.met){
     state.met++;
     if(state.day>=PET_RULES.days){state.status='won';state.reason='三天阶段目标全部达成，最佳宠物伙伴';return;}
     state.day++;
     openDay();
    }else{
     state.hearts--;
     if(state.hearts<=0){state.status='lost';state.reason='阶段目标未达成，照护失败';return;}
     state.day++;
     openDay();
     state.log='未达成第 '+(state.day-1)+' 天目标，失去一颗心';
    }
   }
   settle();
  }
 };
}

return {clamp,mulberry32,FARM_CROPS,FARM_RULES,cropById,cropWave,farmPrice,rollOrder,createFarm,CITY_RULES,cityRecalc,createCity,PET_RULES,petScore,createPet};
});
