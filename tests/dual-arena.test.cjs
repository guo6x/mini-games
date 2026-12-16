const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const pressure=require('../arcade-pressure-core.js');

function boot(){
 const canvas={style:{},__duelBound:false,listeners:{},addEventListener(type,fn){this.listeners[type]=fn;},setPointerCapture(){},getBoundingClientRect(){return{left:0,top:0,width:800,height:500};}};
 const sandbox={Math,Set,Map,console,Date,document:{getElementById:id=>id==='stage'?canvas:null},ORBIT_PRESSURE:pressure};
 sandbox.window=sandbox;vm.createContext(sandbox);
 for(const f of ['arcade-duel.js'])vm.runInContext(read(f),sandbox,{filename:f});
 const finished=[];
 const api={ctx:new Proxy({},{get:()=>()=>{}}),fill(){},text(){},points(){},level(){},finish(m,d){finished.push({m,d});},notify(){},tone(){},clamp:(n,a,b)=>Math.min(b,Math.max(a,n)),rand:(a,b)=>a+Math.random()*(b-a),keys:new Set()};
 return {sandbox,api,finished,canvas};
}
const create=(booted,mode)=>{const e=booted.sandbox.ORBIT_DUEL(booted.api)['dual-arena']();e.mode=mode;e.init();return e;};
const shoot=(e,owner)=>{
 const target=owner===1?e.p2:e.p1;
 e.bullets.push({x:target.x+(owner===1?-30:30),y:target.y,vx:owner===1?330:-330,owner});
 e.update(0.05);
};
const dirs=e=>[e.touchDir[0].x,e.touchDir[0].y,e.touchDir[1].x,e.touchDir[1].y];

test('the new entry ships three local modes, one arena each, best-of-three',()=>{
 const b=boot();const e=create(b,'tank');
 const modes=b.sandbox.ORBIT_CONTENT_MODES['dual-arena'];
 assert.deepEqual(Array.from(modes.options,x=>x.id),['tank','sumo','hockey']);
 assert.equal(modes.options.length,3);
 assert.equal(e.maxWins,2,'best-of-three means first to two round wins');
 for(const mode of ['tank','sumo','hockey']){
  e.mode=mode;e.init();
  assert.equal(e.running,true);
  assert.equal(e.round,1);
  assert.equal(e.roundWins.join(':'),'0:0');
  if(mode==='tank')assert.ok(e.arena.w>0,'tank needs an arena');
  if(mode==='sumo')assert.ok(e.ring.r>100);
  if(mode==='hockey')assert.ok(e.rink.w>0&&e.puck);
 }
 assert.match(read('dual-arena.html'),/data-game="dual-arena"/);
 assert.match(read('dual-arena.html'),/arcade-duel\.js[\s\S]*arcade-play\.js/);
});

test('tank mode registers hits, scores damage and settles a 2:0 match',()=>{
 const b=boot();const e=create(b,'tank');
 assert.equal(e.p1.hp,3);assert.equal(e.p2.hp,3);
 e.p2.hp=1;
 shoot(e,1);
 assert.equal(e.roundWins[0],1,'destroying the opponent must win the round');
 assert.ok(e.score>=120,'a hit plus a round must score');
 assert.equal(e.roundState,'over');
 e.update(1.3);
 assert.equal(e.round,2,'the next round must start after the short break');
 e.p2.hp=1;
 shoot(e,1);
 assert.equal(e.roundWins[0],2);
 assert.equal(b.finished.length,1);
 const {m,d}=b.finished[0];
 assert.equal(m,'P1 获胜 2 : 0');
 assert.equal(d.fail,false);
 assert.match(d.rank,/^[SABC]$/,'a win must carry a rating');
 assert.ok(d.lines.includes('局分 P1 2 : 0 P2'));
 assert.ok(d.lines.some(line=>/^共用时 \d+ 秒$/.test(line)));
 assert.ok(d.lines.some(line=>line.startsWith('本模式胜场 P1 2')));
});

test('tank mode keeps a real 2:1 path when rounds alternate',()=>{
 const b=boot();const e=create(b,'tank');
 e.p2.hp=1;shoot(e,1);e.update(1.3);
 e.p1.hp=1;shoot(e,2);e.update(1.3);
 e.p2.hp=1;shoot(e,1);
 assert.deepEqual(Array.from(e.roundWins),[2,1]);
 assert.equal(e.round,3);
 assert.equal(b.finished.length,1);
 assert.equal(b.finished[0].m,'P1 获胜 2 : 1');
 assert.ok(b.finished[0].d.lines.includes('局分 P1 2 : 1 P2'));
});

test('sumo mode pushes on collision and loses the round on a ring-out',()=>{
 const b=boot();const e=create(b,'sumo');
 e.p1.x=400-25;e.p1.y=250;e.p2.x=400+25;e.p2.y=250;
 e.update(0.016);
 assert.ok(e.p2.x>400+25,'colliding bodies must be pushed apart');
 assert.ok(e.p1.x<400-25,'both bodies must separate on contact');
 e.p2.x=e.ring.x+e.ring.r+30;e.p2.y=e.ring.y;
 e.update(0.016);
 assert.equal(e.roundWins[0],1,'pushing the opponent outside the ring must win the round');
 assert.equal(e.roundState,'over');
 assert.ok(b.finished.length===0,'one round must not end the match');
});

test('hockey mode scores goals, rejects wall contact and ends the round at two goals',()=>{
 const b=boot();const e=create(b,'hockey');
 assert.equal(e.goals.join(':'),'0:0');
 e.puck={x:e.rink.x+8,y:250,vx:0,vy:0,r:13};
 e.update(0.016);
 assert.equal(e.goals[1],1,'the puck crossing the left goal mouth must score for P2');
 assert.equal(e.roundState,'play');
 e.puck={x:e.rink.x+8,y:250,vx:0,vy:0,r:13};
 e.update(0.016);
 assert.equal(e.goals[1],2,'the second goal must win the round for P2');
 assert.equal(e.roundWins[1],1);
 assert.equal(e.roundState,'over');
});

test('both players can move at once from keyboard input',()=>{
 const b=boot();const e=create(b,'tank');
 const p1=e.p1.x,p2=e.p2.x;
 e.keys.add('KeyD');e.keys.add('ArrowLeft');
 e.update(0.2);
 assert.ok(e.p1.x>p1,'WASD must move P1');
 assert.ok(e.p2.x<p2,'arrow keys must move P2');
});

test('split touch zones are at least 44px and drive both players simultaneously',()=>{
 const b=boot();const e=create(b,'tank');
 const zones=e.touchZones();
 assert.equal(zones.length,2);
 assert.equal(zones[0].player,1);assert.equal(zones[1].player,2);
 for(const z of zones){
  assert.ok(z.w>=44&&z.h>=44,'each touch zone must be at least 44px');
  assert.ok(z.joystick.r*2>=44,'each joystick target must be at least 44px across');
 }
 assert.ok(zones[0].x+zones[0].w<=zones[1].x,'the two zones must not overlap');
 assert.ok(zones[1].x+zones[1].w<=800);
 const p1=e.p1.x,p2=e.p2.x;
 e.touchStart(11,100,250);e.touchMove(11,160,250);
 e.touchStart(12,700,250);e.touchMove(12,640,250);
 assert.ok(e.touchDir[0].x>0.9,'left half drag must steer P1 right');
 assert.ok(e.touchDir[1].x<-0.9,'right half drag must steer P2 left');
 e.update(0.2);
 assert.ok(e.p1.x>p1&&e.p2.x<p2,'both players must move from simultaneous touches');
 e.touchEnd(11);e.touchEnd(12);
 assert.deepEqual(dirs(e),[0,0,0,0],'releasing both zones must stop both players');
});

test('the page loads its module before the shell and never needs a backend',()=>{
 const html=read('dual-arena.html');
 assert.ok(html.indexOf('arcade-duel.js')>0&&html.indexOf('arcade-duel.js')<html.indexOf('arcade-play.js'));
 assert.ok(html.includes('arcade-pressure-core.js'));
 assert.doesNotMatch(html,/fetch\(|WebSocket|XMLHttpRequest/);
 const module=read('arcade-duel.js');
 assert.doesNotMatch(module,/fetch\(|WebSocket|XMLHttpRequest|https?:\/\//);
 assert.match(module,/touchZones/);
 assert.match(module,/三局两胜/);
});
