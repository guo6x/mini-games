const test=require('node:test'),assert=require('node:assert/strict');
const E=require('../arcade-economy-core.js');
const {createFarm,createCity,createPet,FARM_CROPS,FARM_RULES,CITY_RULES,PET_RULES,farmPrice,cityRecalc}=E;

/* Farm bot: 4 actions per second, buys seeds when the planned crop runs out,
   delivers any order whose ingredients are in storage, sells surplus above the seed price. */
function playFarm(seed,plan,aps=4){
 const f=createFarm({seed}),s=f.state;let budget=0;const tick=0.25;
 const act=fn=>{if(budget<1)return false;budget--;return fn();};
 for(let t=0;t<720&&s.status==='playing';t++){
  budget=Math.min(budget+aps*tick,aps);
  for(let i=0;i<24;i++)if(s.plots[i].ready)act(()=>f.harvest(i));
  for(let k=s.orders.length-1;k>=0;k--){
   const order=s.orders[k];
   if(order.items.every(item=>s.storage[item.crop]>=item.qty))act(()=>f.deliver(k));
  }
  for(let i=0;i<24;i++){const p=s.plots[i];if(p.crop&&!p.water&&!p.ready)act(()=>f.water(i));}
  const need={};for(const order of s.orders)for(const item of order.items)need[item.crop]=(need[item.crop]||0)+item.qty;
  const planned=plan(need);
  for(let i=0;i<24;i++){
   if(s.plots[i].crop)continue;
   let crop=planned.find(id=>s.seeds[id]>0);
   if(!crop){const buyId=planned[0];if(s.cash>=E.cropById(buyId).seed*FARM_RULES.packSize*2&&act(()=>f.buy(buyId)))crop=s.seeds[buyId]>0?buyId:null;}
   if(!crop)break;
   if(!act(()=>f.plant(i,crop)))break;
  }
  for(const crop of FARM_CROPS){
   const surplus=s.storage[crop.id]-(need[crop.id]||0);
   if(surplus>0&&f.price(crop.id)>=crop.seed*1.3)act(()=>f.sellCrop(crop.id));
  }
  f.tick(tick);
 }
 return {model:f,state:s};
}
const needsPlan=need=>Object.keys(need).filter(id=>need[id]>0).concat(FARM_CROPS.map(c=>c.id));
const valuePlan=()=>['melon','wheat','radish','bean'];
const quickPlan=()=>['bean','radish','bean','wheat'];

test('farm crops only grow after watering and harvest resets the plot',()=>{
 const f=createFarm({seed:3}),s=f.state;
 assert.equal(f.harvest(0).ok,false,'farm: an empty plot cannot be harvested');
 s.seeds.bean=2;
 assert.equal(f.plant(0,'bean').ok,true);
 assert.equal(f.water(0).ok,true);
 f.tick(1);
 assert.equal(s.plots[0].ready,false,'farm: one second is not enough for a 4s crop');
 f.tick(3.2);
 assert.equal(s.plots[0].ready,true,'farm: a watered bean matures after its growth time');
 const harvest=f.harvest(0);
 assert.equal(harvest.ok,true);
 assert.equal(s.storage.bean,1,'farm: harvesting stores one crop');
 assert.equal(s.plots[0].crop,null,'farm: harvesting frees the plot');
 assert.equal(s.harvested,1);
});
test('farm prices follow a wave and glut while orders need every ingredient',()=>{
 const f=createFarm({seed:3}),s=f.state;
 const p1=farmPrice('melon',1,0,0),p2=farmPrice('melon',4,0,0);
 assert.notEqual(p1,p2,'farm: the market price must move between days');
 assert.ok(farmPrice('melon',1,10,0)<p1,'farm: dumping crops lowers the price through glut');
 assert.ok(farmPrice('melon',1,0,5)<p1,'farm: missed orders lower the price through reputation');
 const order=s.orders[1];
 assert.ok(order.items.length>=2,'farm: at least one contract must combine two crops');
 for(const item of order.items)s.storage[item.crop]=item.qty;
 const firstItem=order.items[0];
 s.storage[firstItem.crop]=firstItem.qty-1;
 assert.equal(f.deliver(1).ok,false,'farm: a contract with a missing ingredient is rejected');
 for(const item of order.items)s.storage[item.crop]=item.qty;
 const cash=s.cash,delivered=s.delivered;
 assert.equal(f.deliver(1).ok,true);
 assert.ok(s.cash>=cash+70,'farm: delivering a contract pays the contract price');
 assert.equal(s.delivered,delivered+1);
 assert.equal(s.orders.length,FARM_RULES.orderSlots,'farm: a delivered contract is replaced');
});
test('farm single-crop grinding cannot win',()=>{
 for(const crop of ['bean','melon','wheat']){
  const f=createFarm({seed:7}),s=f.state;let budget=0;
  const act=fn=>{if(budget<1)return false;budget--;return fn();};
  for(let t=0;t<720&&s.status==='playing';t++){
   budget=Math.min(budget+1,4);
   for(let i=0;i<24;i++)if(s.plots[i].ready)act(()=>f.harvest(i));
   for(let i=0;i<24;i++){const p=s.plots[i];if(p.crop&&!p.water&&!p.ready)act(()=>f.water(i));}
   for(let i=0;i<24;i++){
    if(s.plots[i].crop)continue;
    if(!s.seeds[crop]&&s.cash>E.cropById(crop).seed*3*2)act(()=>f.buy(crop));
    if(!act(()=>f.plant(i,crop)))break;
   }
   act(()=>f.sell());
   f.tick(0.25);
  }
  assert.equal(s.status,'lost','farm: '+crop+' only must fail');
  assert.equal(s.delivered,0,'farm: '+crop+' only never fulfils a contract');
  assert.match(s.reason,/未达成/);
 }
});
test('farm has three viable strategies',()=>{
 const needs=playFarm(11,needsPlan),value=playFarm(7,valuePlan),quick=playFarm(19,quickPlan);
 for(const run of [needs,value,quick]){
  assert.equal(run.state.status,'won','farm strategy must be able to win');
  assert.ok(run.state.cash>=run.state.target);
  assert.ok(run.state.delivered>=FARM_RULES.ordersNeeded);
  assert.ok(run.state.time<=FARM_RULES.duration);
 }
 assert.ok(needs.state.delivered>value.state.delivered,'farm: contract-first play should deliver more contracts than the premium-crop run');
 assert.ok(value.state.harvested<needs.state.harvested,'farm: premium crops need fewer harvests than quick crops');
});
test('farm runs out of season with a failure reason and a deterministic order book',()=>{
 const f=createFarm({seed:3}),s=f.state;
 for(let i=0;i<800;i++)f.tick(0.25);
 assert.equal(s.status,'lost');
 assert.match(s.reason,/经营季结束/);
 assert.ok(s.missed>0,'farm: ignoring contracts must cost reputation');
 const a=createFarm({seed:9}),b=createFarm({seed:9}),c=createFarm({seed:10});
 for(const farm of [a,b,c])farm.tick(FARM_RULES.dayLength*4+0.1);
 assert.deepEqual(a.state.orders,b.state.orders,'farm: the same seed must offer the same contracts');
 assert.notDeepEqual(a.state.orders,c.state.orders,'farm: a different seed must change the contracts');
});

/* City bot: keeps building toward the plan, one build per quarter second. */
function playCity(tax,plan,seed=5){
 const city=createCity({seed}),s=city.state;
 city.setTax(tax);
 for(let t=0;t<600&&s.status==='playing';t++){
  let guard=0;
  while(guard++<3){
   const target=plan.find(([type,need])=>s.grid.filter(v=>v===type).length<need);
   if(!target)break;
   const free=s.grid.indexOf(0);
   if(free<0)break;
   s.selected=target[0];
   if(!city.build(free).ok)break;
  }
  city.tick(0.25);
 }
 return {city,state:s};
}
test('city recalc charges pollution and traffic against happiness',()=>{
 const clean=cityRecalc([1,1,1,1,2,3,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],0.18);
 const dirty=cityRecalc([1,1,1,1,1,2,2,2,3,3,3,3,0,0,0,0,0,0,0,0,0,0,0,0],0.18);
 assert.ok(dirty.pollution>clean.pollution,'city: more power plants must raise pollution');
 assert.ok(dirty.traffic>clean.traffic,'city: more buildings must raise traffic');
 assert.ok(dirty.happy<clean.happy,'city: pollution and traffic must lower happiness');
 const taxed=cityRecalc([1,1,1,1,2,3,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],0.28);
 assert.ok(taxed.happy<clean.happy,'city: higher tax must cost happiness');
 assert.ok(taxed.income>clean.income,'city: higher tax must raise income');
});
test('city two power plants and four homes can never meet the target',()=>{
 const city=createCity({seed:3}),s=city.state;
 s.grid=Array(48).fill(0);
 [19,20,21,22].forEach(i=>{s.grid[i]=1;});
 [23,24].forEach(i=>{s.grid[i]=2;});
 s.stats=city.recalc();
 assert.equal(s.stats.people,90,'city: 2 plants cap 4 homes at 90 residents');
 for(let t=0;t<640&&s.status==='playing';t++)city.tick(0.25);
 assert.equal(s.status,'lost');
 assert.ok(s.stats.people<CITY_RULES.target.people);
 assert.ok(s.stats.happy<CITY_RULES.target.happy);
 assert.match(s.reason,/未达标/);
});
test('city build spends cash and refuses unaffordable or occupied plots',()=>{
 const city=createCity({seed:3}),s=city.state;
 const cash=s.cash,free=s.grid.indexOf(0);
 s.selected=3;
 assert.equal(city.build(free).ok,true);
 assert.equal(s.cash,cash-CITY_RULES.costs.shop);
 assert.equal(city.build(free).ok,false,'city: an occupied plot must be rejected');
 s.cash=10;
 s.selected=1;
 const other=s.grid.indexOf(0);
 assert.equal(city.build(other).ok,false,'city: an unaffordable build must be rejected');
 assert.equal(s.grid[other],0,'city: a rejected build must not place anything');
});
test('city has three viable strategies and a failure state',()=>{
 const green=playCity(0.12,[[1,6],[2,5],[4,5],[3,3]]);
 const balanced=playCity(0.18,[[1,6],[2,5],[3,4],[4,4]]);
 const tax=playCity(0.24,[[4,5],[3,4],[2,5],[1,6]]);
 for(const run of [green,balanced,tax]){
  assert.equal(run.state.status,'won','city strategy must be able to win');
  assert.ok(run.state.stats.people>=CITY_RULES.target.people);
  assert.ok(run.state.stats.happy>=CITY_RULES.target.happy);
  assert.ok(run.state.cash>=0);
 }
 assert.ok(tax.state.tax>green.state.tax,'city: the tax strategy must actually raise taxes');
 assert.ok(green.state.stats.shops<balanced.state.stats.shops,'city: the green strategy must lean on parks instead of shops');
 const sprawl=playCity(0.18,[[1,6],[2,5]]);
 assert.equal(sprawl.state.status,'lost','city: homes and plants alone must fail');
 assert.ok(sprawl.state.stats.happy<CITY_RULES.target.happy);
});

/* Pet bot: reacts to the current stage goal, one action per quarter second at most. */
function playPet(skill,seed){
 const pet=createPet({seed}),s=pet.state;
 if(skill)pet.chooseSkill(skill);
 for(let t=0;t<640&&s.status==='playing';t++){
  let budget=6;
  const goal=pet.goal().goal;
  for(const key of ['hunger','joy','clean','energy']){
   if(budget<1)break;
   if(s.stats[key]>=goal[key]+14)continue;
   budget--;
   pet.act({hunger:'feed',joy:'play',clean:'clean',energy:'rest'}[key]);
   if(s.status!=='playing')break;
  }
  if(s.status!=='playing')break;
  pet.tick(0.25);
 }
 return {pet,state:s};
}
test('pet actions cost coins, move stats and respect skills',()=>{
 const pet=createPet({seed:5}),s=pet.state;
 assert.equal(pet.chooseSkill('chef').ok,true);
 assert.equal(pet.chooseSkill('nurse').ok,false,'pet: only one skill may be chosen');
 const coins=s.coins,hunger=s.stats.hunger;
 assert.equal(pet.act('feed').ok,true);
 assert.equal(s.coins,coins-(PET_RULES.actions.feed.cost-PET_RULES.skills.chef.cost),'pet: the chef skill must discount feeding');
 assert.ok(s.stats.hunger>hunger);
 assert.ok(s.stats.joy>PET_RULES.start.joy,'pet: the chef skill adds joy to a meal');
 s.coins=0;
 assert.equal(pet.act('play').ok,false,'pet: actions must be refused without coins');
});
test('pet day goals, hearts and failure are enforced',()=>{
 const pet=createPet({seed:5}),s=pet.state;
 s.stats={hunger:100,clean:100,joy:100,energy:100};
 pet.tick(PET_RULES.dayLength+0.1);
 assert.equal(s.day,2,'pet: meeting the day goal must advance the day');
 assert.equal(s.hearts,PET_RULES.hearts);
 assert.ok(s.event,'pet: the new day must bring an event');
 s.stats={hunger:60,clean:70,joy:60,energy:60};
 pet.tick(PET_RULES.dayLength+0.1);
 assert.equal(s.hearts,PET_RULES.hearts-1,'pet: a missed stage goal must cost a heart');
 s.hearts=1;
 s.stats={hunger:70,clean:70,joy:70,energy:70};
 pet.tick(PET_RULES.dayLength+0.1);
 assert.equal(s.status,'lost','pet: losing every heart must end the run');
 assert.match(s.reason,/阶段目标/);
 const zero=createPet({seed:5});
 zero.state.stats.hunger=0;
 zero.tick(0.25);
 assert.equal(zero.state.status,'lost','pet: a stat at zero must end the run');
 assert.match(zero.state.reason,/归零/);
});
test('pet has three viable skill strategies and one-action spam fails',()=>{
 for(const skill of ['chef','playmate','nurse']){
  const run=playPet(skill,5);
  assert.equal(run.state.status,'won','pet: the '+skill+' strategy must be able to win');
  assert.equal(run.state.met,PET_RULES.days);
  assert.equal(run.state.skill,skill);
 }
 const babied=createPet({seed:5}),s=babied.state;
 for(let t=0;t<640&&s.status==='playing';t++){
  babied.act('feed');
  babied.tick(0.25);
 }
 assert.equal(s.status,'lost','pet: feeding only must fail');
 assert.ok(Object.values(s.stats).some(v=>v<15)||s.hearts<PET_RULES.hearts);
});
test('pet score grows with progress and stays deterministic',()=>{
 const a=createPet({seed:7});
 const first=a.score();
 a.state.stats={hunger:100,clean:100,joy:100,energy:100};
 a.state.day=2;
 assert.ok(a.score()>first,'pet: progress must raise the score');
 assert.deepEqual(createPet({seed:7}).state,createPet({seed:7}).state,'pet: the same seed must replay identically');
});
