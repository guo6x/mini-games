const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),R=require('../music-rhythm-core.js');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');

test('the rhythm page loads the song kernel and the engine drives it',()=>{
 const html=read('music-rhythm.html');
 assert.ok(html.includes('music-rhythm-core.js'),'music-rhythm.html must load the song kernel');
 assert.ok(html.indexOf('music-rhythm-core.js')<html.indexOf('arcade-kinetic.js'),'the kernel must load before the engine');
 const engine=read('arcade-kinetic.js');
 for(const token of ['ORBIT_RHYTHM','buildChart','judge(','calibrateOffset',"localStorage.setItem('orbit-rhythm-offset'",'AudioContext'])assert.ok(engine.includes(token),'engine is missing '+token);
 assert.match(engine,/scheduleSong/,'the engine must schedule the procedural soundtrack');
 assert.match(engine,/soundOn\(\)/,'the mute switch must gate the music');
 const shell=read('arcade-play.js');
 assert.match(shell,/'music-rhythm':\{default:'song1-easy'/,'the shell must expose the nine song/difficulty modes');
 assert.equal((shell.match(/id:'song\d-\w+'/g)||[]).length,9,'the mode list must cover 3 songs by 3 difficulties');
 const css=read('arcade-play.css');
 assert.match(css,/\.mode-selector/,'mode selectors render the song list');
});


test('three original songs and three difficulties form nine playable charts',()=>{
 assert.equal(R.SONGS.length,3,'the rhythm game must ship three songs');
 assert.equal(R.DIFFICULTIES.length,3,'the rhythm game must ship three difficulties');
 const ids=new Set();
 for(const song of R.SONGS){
  assert.ok(song.name&&song.bpm>=80&&song.bpm<=170,song.id+' needs a real tempo');
  assert.ok(song.bars>=8&&song.scale.length>=5,song.id+' needs enough bars and a scale');
  for(const diff of R.DIFFICULTIES){
   const chart=R.buildChart(song.id,diff.id);
   assert.equal(chart.song.id,song.id);
   assert.equal(chart.difficulty.id,diff.id);
   assert.ok(chart.notes.length>=12,song.id+'/'+diff.id+' chart is too sparse');
   assert.equal(chart.duration,Math.round(song.bars*4*60000/song.bpm),'chart length must follow the tempo grid');
   for(const n of chart.notes){
    assert.ok(n.lane>=0&&n.lane<4,'lanes are the four keys A S D F');
    assert.ok(n.beat>=0&&n.beat<chart.beats,'notes must stay inside the song');
    assert.equal(R.noteTimeMs(chart,n),n.beat*chart.beatMs,'note time must be derived from the beat grid');
    assert.ok(Math.abs(n.beat*2-Math.round(n.beat*2))<1e-9,'notes must sit on the beat or the half beat');
   }
   ids.add(song.id+'/'+diff.id);
  }
 }
 assert.equal(ids.size,9,'three songs times three difficulties must be nine charts');
});

test('charts are deterministic per song and get denser with difficulty',()=>{
 for(const song of R.SONGS){
  const a=R.buildChart(song.id,'hard'),b=R.buildChart(song.id,'hard');
  assert.deepEqual(a.notes,b.notes,'the same song and difficulty must rebuild the same chart');
  const easy=R.buildChart(song.id,'easy'),normal=R.buildChart(song.id,'normal'),hard=R.buildChart(song.id,'hard');
  assert.ok(hard.notes.length>normal.notes.length,'expert must be denser than normal');
  assert.ok(normal.notes.length>easy.notes.length,'normal must be denser than easy');
 }
 const one=R.buildChart('song1','normal'),two=R.buildChart('song2','normal');
 assert.notDeepEqual(one.notes,two.notes,'different songs must produce different charts');
});

test('the judgment band is a real plus or minus 120 milliseconds',()=>{
 assert.deepEqual(R.WINDOWS,{perfect:45,great:80,good:120});
 assert.equal(R.judge(0).grade,'perfect');
 assert.equal(R.judge(-45).grade,'perfect','the perfect window is symmetric');
 assert.equal(R.judge(46).grade,'great');
 assert.equal(R.judge(-80).grade,'great');
 assert.equal(R.judge(81).grade,'good');
 assert.equal(R.judge(120).grade,'good','exactly 120ms is still inside the advertised window');
 assert.equal(R.judge(121).grade,'miss','anything past 120ms misses');
 assert.equal(R.judge(-121).grade,'miss');
 assert.ok(R.judge(10).points>R.judge(70).points,'tighter hits score more');
 assert.equal(R.judge(10,25).grade,'perfect','a positive calibration offset compensates a late player');
 assert.equal(R.judge(140,-25).grade,'miss');
});

test('calibration measures a signed offset and clamps it to the window',()=>{
 assert.equal(R.deltaToTick(500,500,0),0);
 assert.equal(R.deltaToTick(530,500,0),30);
 assert.equal(R.deltaToTick(470,500,0),-30);
 assert.equal(R.deltaToTick(760,500,0),-240,'ticks wrap to the nearest beat');
 const samples=[520,515,525,510,530,520];
 assert.equal(R.calibrateOffset(samples,500,0),20,'a late player yields a positive offset');
 assert.equal(R.calibrateOffset([480,470,485],500,0),-22,'an early player yields a negative offset');
 assert.equal(R.calibrateOffset([240,250],500,0),120,'offsets clamp to plus 120ms');
 assert.equal(R.calibrateOffset([260,270],500,0),-120,'offsets clamp to minus 120ms');
 assert.equal(R.calibrateOffset([],500,0),0);
});

test('accuracy maps weighted hits onto S to D ranks',()=>{
 assert.equal(R.rankForAccuracy(1),'S');
 assert.equal(R.rankForAccuracy(.9),'A');
 assert.equal(R.rankForAccuracy(.75),'B');
 assert.equal(R.rankForAccuracy(.55),'C');
 assert.equal(R.rankForAccuracy(.1),'D');
 assert.equal(R.accuracyOf({perfect:10,great:0,good:0,miss:0}),1);
 assert.equal(R.accuracyOf({perfect:0,great:0,good:0,miss:5}),0);
 assert.ok(R.accuracyOf({perfect:5,great:5,good:0,miss:0})>R.accuracyOf({perfect:5,great:0,good:5,miss:0}));
});
