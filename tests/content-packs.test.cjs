const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const ctx={window:{}};vm.createContext(ctx);
for(const f of fs.readdirSync(path.join(root,'content')).filter(f=>f.endsWith('.js')).sort())vm.runInContext(fs.readFileSync(path.join(root,'content',f),'utf8'),ctx,{filename:f});
const C=ctx.window.ORBIT_CONTENT,MODES=ctx.window.ORBIT_CONTENT_MODES;
const pack=n=>{assert.ok(C[n],'missing content pack '+n);return C[n];};

test('typing pack: 210 unique words in three length tiers',()=>{
 const m=pack('typing').modes;const tiers=Object.keys(m);
 assert.equal(tiers.length,3);
 const all=[];for(const k of tiers){const w=m[k].words;assert.ok(w.length>=70,k+' needs 70 words');assert.equal(new Set(w).size,w.length,k+' duplicates');for(const x of w)assert.match(x,/^[a-z]+$/,k+' word '+x);all.push(...w);}
 assert.ok(all.length>=200,'typing needs 200+ words');assert.equal(new Set(all).size,all.length,'typing words must be globally unique');
 for(const w of m.easy.words){assert.ok(w.length>=3&&w.length<=5,'easy length '+w);}
 for(const w of m.normal.words){assert.ok(w.length>=6&&w.length<=8,'normal length '+w);}
 for(const w of m.hard.words)assert.ok(w.length>=9,'hard length '+w);
 assert.equal(MODES['typing-game'].options.length,3);
});

test('quiz pack: 108 unique questions and valid answer indexes',()=>{
 const m=pack('quiz').modes;assert.equal(Object.keys(m).length,3);
 const seen=new Set();let total=0;
 for(const k of Object.keys(m)){const qs=m[k].questions;assert.ok(qs.length>=30,k+' tier too small');for(const q of qs){
  assert.equal(q.length,4,k+' row shape');assert.equal(typeof q[0],'string');assert.ok(q[0].length>=6);
  assert.ok(Array.isArray(q[1])&&q[1].length===4,k+' options');assert.equal(new Set(q[1]).size,4,k+' duplicate options: '+q[0]);
  assert.ok(Number.isInteger(q[2])&&q[2]>=0&&q[2]<4,k+' answer index: '+q[0]);
  assert.ok(typeof q[3]==='string'&&q[3].length>=4,k+' explanation');
  assert.ok(!seen.has(q[0]),'duplicate question '+q[0]);seen.add(q[0]);total++;
 }}
 assert.ok(total>=100,'quiz needs 100+ questions');assert.equal(MODES.quiz.options.length,3);
});

test('geography pack: 40 real cities with valid coordinates and three scales',()=>{
 const p=pack('geography');assert.equal(p.cities.length,40);assert.equal(new Set(p.cities.map(c=>c[0])).size,40);
 for(const [name,region,lon,lat] of p.cities){
  assert.ok(typeof name==='string'&&name.length>=2);assert.ok(typeof region==='string'&&region.length>=2);
  assert.ok(lon>=-180&&lon<=180,name+' longitude');assert.ok(lat>=-90&&lat<=90,name+' latitude');
 }
 const modes=Object.values(p.modes);assert.equal(modes.length,3);
 assert.ok(modes[0].rounds<modes[1].rounds&&modes[1].rounds<modes[2].rounds,'geography scales must grow');
 assert.ok(modes[2].rounds<40,'one session must not consume the whole city bank');
});

test('hangman pack: 60 unique words across three length tiers',()=>{
 const m=pack('hangman').modes;const all=[];
 for(const k of Object.keys(m)){const rows=m[k].words;assert.ok(rows.length>=20,k);for(const [w,clue] of rows){assert.match(w,/^[A-Z]+$/);assert.ok(clue.length>=4);all.push(w);}}
 assert.equal(all.length,60);assert.equal(new Set(all).size,60);
 for(const [w] of m.short.words)assert.ok(w.length<=6,'short '+w);
 for(const [w] of m.medium.words)assert.ok(w.length>=7&&w.length<=9,'medium '+w);
 for(const [w] of m.long.words)assert.ok(w.length>=9,'long '+w);
});

test('word-chain pack: five linked chains and related distractors',()=>{
 const p=pack('word-chain');assert.equal(p.chains.length,5);
 const correct=new Set();
 for(const chain of p.chains){
  assert.ok(chain.length>=12,'chain too short');correct.add(chain[0]);
  for(let i=0;i<chain.length-1;i++){
   assert.equal(chain[i].at(-1),chain[i+1][0],'broken link '+chain[i]+' -> '+chain[i+1]);
   assert.ok(chain[i].length>=4&&chain[i+1].length>=4);
  }
  for(let i=1;i<chain.length;i++)correct.add(chain[i]);
 }
 assert.ok(p.distractors.length>=50,'need a real distractor bank');
 assert.ok(Object.keys(p.homophones).length>=20,'homophone map too small');
 assert.ok(Object.keys(p.lookalikes).length>=8,'lookalike map too small');
 for(const d of p.distractors){assert.ok(!correct.has(d),'distractor duplicates a chain word: '+d);assert.equal(d.length,4,'distractor must be a four-character idiom: '+d);}
 for(const k of Object.keys(p.homophones))assert.ok(p.homophones[k].length>0);
 assert.equal(MODES['word-chain'].options.length,3);
});

test('cooking pack: 20 unique recipes inside the pantry',()=>{
 const p=pack('cooking');assert.equal(p.recipes.length,20);assert.equal(new Set(p.recipes.map(r=>r.name)).size,20);
 const pantry=new Set(p.ingredients);assert.equal(pantry.size,p.ingredients.length);
 const combos=new Set();
 for(const r of p.recipes){assert.equal(r.items.length,3);assert.equal(new Set(r.items).size,3);for(const i of r.items)assert.ok(pantry.has(i),r.name+' unknown ingredient '+i);const key=[...r.items].sort().join('');assert.ok(!combos.has(key),'duplicate recipe combination '+key);combos.add(key);}
 assert.equal(Object.keys(p.modes).length,3);
});

test('dress-up pack: eight themes scored on three dimensions with several passing looks',()=>{
 const p=pack('dress-up');assert.equal(p.themes.length,8);assert.equal(new Set(p.themes.map(t=>t.name)).size,8);
 assert.equal(p.items.length,4);for(const slot of p.items){assert.equal(slot.length,4);for(const item of slot){assert.ok(item.name&&item.color&&item.family&&item.tone);}}
 for(const t of p.themes){
  assert.equal('win' in t,false,t.name+' must not keep a single fixed answer');
  assert.ok(t.families.length>=2&&t.tones.length>=2,t.name+' needs preferred families and tones');
  assert.ok(Number.isInteger(t.pass)&&t.pass>=60&&t.pass<=100,t.name+' pass line');
  assert.ok(t.subtitle.length>=4);
  const passing=[];
  for(let a=0;a<4;a++)for(let b=0;b<4;b++)for(let c=0;c<4;c++)for(let d=0;d<4;d++){
   const r=p.scoreOutfit(t,[a,b,c,d]);
   for(const n of [r.fit,r.color,r.complete,r.total])assert.ok(n>=0&&n<=100,t.name+' score range');
   if(r.passed)passing.push([a,b,c,d].join(''));
  }
  assert.ok(passing.length>=2,t.name+' needs two passing outfits');
  assert.equal(new Set(passing).size,passing.length,t.name+' passing outfits must be distinct');
 }
 const modes=Object.values(p.modes);assert.equal(modes.length,3);assert.ok(modes[0].count<modes[1].count&&modes[1].count<modes[2].count);
});

test('nonogram pack: 20 solvable grids with consistent row widths',()=>{
 const p=pack('nonogram');assert.equal(p.puzzles.length,20);
 assert.equal(p.puzzles.filter(x=>x.size===7).length,10);assert.equal(p.puzzles.filter(x=>x.size===10).length,10);
 assert.equal(new Set(p.puzzles.map(x=>x.name)).size,20);
 for(const q of p.puzzles){
  assert.equal(q.grid.length,q.size,q.name+' rows');
  for(const row of q.grid){assert.equal(row.length,q.size,q.name+' row width');assert.match(row,/^[01]+$/);}
  assert.ok(q.grid.join('').includes('1'),q.name+' empty pattern');
 }
 assert.equal(Object.keys(p.modes).length,3);
});

test('sokoban pack: 20 rectangular levels with balanced boxes and solvable paths',()=>{
 const p=pack('sokoban');assert.equal(p.levels.length,20);
 const solve=rows=>{
  const h=rows.length,w=rows[0].length,walls=new Set();let player=-1;const boxes=new Set(),goals=new Set();
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const s=rows[y][x],k=y*w+x;if(s==='#')walls.add(k);if(s==='$'||s==='*')boxes.add(k);if(s==='.'||s==='*')goals.add(k);if(s==='@'||s==='+')player=k;}
  const dirs=[-w,1,w,-1];const done=b=>[...goals].every(g=>b.has(g));
  const key=(p,b)=>p+'|'+[...b].sort((a,c)=>a-c).join(',');
  const seen=new Set([key(player,boxes)]);let queue=[{p:player,b:boxes}],steps=0;
  while(queue.length&&steps<250000){
   const next=[];steps++;
   for(const st of queue)for(const d of dirs){
    const np=st.p+d;if(walls.has(np))continue;
    let nb=st.b;
    if(st.b.has(np)){const bp=np+d;if(walls.has(bp)||st.b.has(bp))continue;nb=new Set(st.b);nb.delete(np);nb.add(bp);}
    if(done(nb))return true;
    const k=key(np,nb);if(seen.has(k))continue;seen.add(k);next.push({p:np,b:nb});
    if(seen.size>250000)return false;
   }
   queue=next;
  }
  return false;
 };
 for(const rows of p.levels){
  assert.equal(new Set(rows.map(r=>r.length)).size,1,'level rows must align');
  const flat=rows.join('');
  assert.equal((flat.match(/@/g)||[]).length,1,'level needs exactly one player');
  const boxes=(flat.match(/[$*]/g)||[]).length,goals=(flat.match(/[.*]/g)||[]).length;
  assert.equal(boxes,goals,'box and goal counts must match');assert.ok(boxes>=1);
  assert.equal(solve(rows),true,'level is not solvable');
 }
 const modes=Object.values(p.modes);assert.equal(modes.length,3);
 for(const m of modes)assert.equal(p.levels.slice(m.from,m.to).length,m.to-m.from);
});

test('crossword pack: ten symmetric word squares with increasing sizes',()=>{
 const p=pack('crossword');assert.equal(p.sets.length,10);
 const sizes={4:0,5:0,6:0};
 for(const s of p.sets){
  const n=s.rows.length;assert.ok(sizes[n]!==undefined,'unexpected size '+n);sizes[n]++;
  assert.equal(n,s.across.length,s.rows[0]+' across clues');assert.equal(n,s.down.length,s.rows[0]+' down clues');
  for(const row of s.rows){assert.equal(row.length,n);assert.match(row,/^[A-Z]+$/);}
  for(let x=0;x<n;x++){const col=s.rows.map(r=>r[x]).join('');assert.ok(s.rows.includes(col),'column '+col+' must also be a word');}
  for(const clue of s.across.concat(s.down))assert.ok(clue.length>=2);
 }
 assert.equal(sizes[4],4,'crossword needs four 4x4 boards');
 assert.equal(sizes[5],4,'crossword needs four 5x5 boards');
 assert.equal(sizes[6],2,'crossword needs two 6x6 boards');
 const order=['easy','advanced','expert'];const modes=p.modes;
 assert.equal(Object.keys(modes).length,3);
 let previous=0;
 for(const k of order){
  const m=modes[k],list=p.sets.slice(m.from,m.to);
  assert.ok(list.length>=3,k+' needs at least three puzzles');
  const min=Math.min(...list.map(s=>s.rows.length)),max=Math.max(...list.map(s=>s.rows.length));
  assert.ok(min>=previous,'difficulty tiers must not shrink in size');
  if(k==='easy')assert.equal(max,4,'easy tier must be 4x4 only');
  if(k==='advanced')assert.equal(min,5,'advanced tier must be 5x5 or larger');
  if(k==='expert')assert.ok(list.some(s=>s.rows.length===6),'expert tier must include a 6x6 board');
  previous=min;
 }
 const covered=new Set();for(const m of Object.values(modes))for(let i=m.from;i<m.to;i++)covered.add(i);assert.equal(covered.size,10);
});

test('word-search pack: three themes with large unique banks',()=>{
 const m=pack('word-search').modes;assert.equal(Object.keys(m).length,3);
 for(const k of Object.keys(m)){const cfg=m[k];assert.ok(cfg.words.length>=16,k+' bank too small');assert.equal(new Set(cfg.words).size,cfg.words.length,k+' duplicates');assert.ok(cfg.count<=cfg.words.length);assert.ok(cfg.count<cfg.words.length,'one session must not consume the whole bank');assert.ok(cfg.size>=10);for(const w of cfg.words){assert.match(w,/^[A-Z]+$/);assert.ok(w.length<=cfg.size,k+' word too long '+w);}}
});

test('tangram pack: twelve targets of seven slots with valid geometry',()=>{
 const p=pack('tangram');assert.equal(p.targets.length,12);assert.equal(new Set(p.targets.map(t=>t.name)).size,12);
 for(const t of p.targets){assert.equal(t.slots.length,7);assert.equal(new Set(t.slots.map(s=>s[0]+','+s[1])).size,7);for(const [x,y,r] of t.slots){assert.ok(x>=420&&x<=760,t.name+' x');assert.ok(y>=60&&y<=420,t.name+' y');assert.ok(Number.isInteger(r)&&r>=0&&r<4,t.name+' rotation');}}
 const covered=new Set();for(const m of Object.values(p.modes))for(let i=m.from;i<m.to;i++)covered.add(i);assert.equal(covered.size,12);
});

test('spot-difference pack: twelve hand-authored scenes with five spread differences',()=>{
 const p=pack('spot-difference');assert.equal(p.scenes.length,12);
 const tiers=Object.keys(p.modes);assert.deepEqual(tiers,['dock','orbit','deep']);
 tiers.forEach((k,tierIndex)=>{
  const m=p.modes[k];assert.equal(m.to-m.from,4,k+' needs four scenes');
  const list=p.scenes.slice(m.from,m.to);assert.equal(list.length,4);
  for(const s of list){
   assert.equal(s.difficulty,tierIndex+1,s.name+' difficulty must match tier');
   assert.ok(typeof s.focus==='string'&&s.focus.length>=4,s.name+' needs a focus note');
   assert.equal(s.diffs.length,5,s.name+' needs five differences');assert.equal(new Set(s.diffs).size,5);
   assert.ok(s.objects.length>=12,s.name+' needs a rich scene');
   for(const i of s.diffs)assert.ok(i>=0&&i<s.objects.length,s.name+' diff index');
   for(let a=0;a<s.diffs.length;a++)for(let b=a+1;b<s.diffs.length;b++){
    const A=s.objects[s.diffs[a]],B=s.objects[s.diffs[b]];
    assert.ok(Math.hypot(A.x-B.x,A.y-B.y)>40,s.name+' differences must be spatially distinct');
   }
   for(const o of s.objects){assert.ok(o.t>=0&&o.t<=4);assert.ok(o.x>=10&&o.x<=354&&o.y>=10&&o.y<=295,s.name+' object inside panel');assert.ok(o.r>=6);assert.match(o.c,/^#[0-9a-f]{6}$/i);}
  }
 });
 const covered=new Set();for(const m of Object.values(p.modes))for(let i=m.from;i<m.to;i++)covered.add(i);assert.equal(covered.size,12);
});

test('games-data catalog matches the content pack counts',()=>{
 const data={};vm.runInNewContext(fs.readFileSync(path.join(root,'games-data.js'),'utf8')+'\n;globalThis.items=GAMES_DATA;',data);
 const expected={'typing-game':210,quiz:108,geography:40,hangman:60,'word-chain':5,cooking:20,'dress-up':8,nonogram:20,sokoban:20,crossword:10,'word-search':48,tangram:12,'spot-difference':12};
 for(const [id,count] of Object.entries(expected)){
  const g=data.items.find(x=>x.id===id);
  assert.ok(g,'missing catalog entry '+id);
  assert.equal(g.levelCount,count,id+' levelCount');
  assert.equal(g.modeCount,3,id+' modeCount');
  assert.ok(g.levels.includes(String(count)),id+' levels text must show '+count);
  assert.ok(g.description.length>=10,id+' description');
 }
});

test('all content games load their pack before the engine and register three modes',()=>{
 const files={'typing-game':'typing','quiz':'quiz','geography':'geography','hangman':'hangman','word-chain':'word-chain','cooking':'cooking','dress-up':'dress-up','nonogram':'nonogram','sokoban':'sokoban','crossword':'crossword','word-search':'word-search','tangram':'tangram','spot-difference':'spot-difference'};
 for(const [id,packName] of Object.entries(files)){
  const html=fs.readFileSync(path.join(root,id+'.html'),'utf8');
  assert.ok(html.includes('content/'+packName+'.js'),id+' missing content script');
  assert.ok(html.indexOf('content/'+packName+'.js')<html.indexOf('arcade-play.js'),id+' pack must load before the shell');
  assert.equal(MODES[id].options.length,3,id+' needs three modes');
  assert.ok(MODES[id].options.some(o=>o.id===MODES[id].default),id+' default mode must exist');
 }
});
