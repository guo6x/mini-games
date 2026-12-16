/* ORBIT RHYTHM: procedural song catalogue, chart builder and judgment kernel.
   Browser global + CommonJS export; no audio device, no assets, deterministic charts. */
(function(root){
'use strict';

/* Three original tracks. Every note is synthesised at runtime from these numbers,
   so the project ships zero audio files and no third-party composition. */
const SONGS=[
 {id:'song1',name:'星轨脉冲',bpm:96,bars:16,root:220,scale:[0,3,5,7,10],wave:'sine',mood:'缓慢推进的深空脉冲'},
 {id:'song2',name:'霓虹夜航',bpm:120,bars:16,root:196,scale:[0,2,3,7,8],wave:'triangle',mood:'中速霓虹和弦'},
 {id:'song3',name:'引力回响',bpm:138,bars:16,root:174,scale:[0,2,4,7,9],wave:'sawtooth',mood:'快速引力回响'}
];
const DIFFICULTIES=[
 {id:'easy',label:'简单',density:.42,doubleChance:0,laneSpan:2},
 {id:'normal',label:'进阶',density:.68,doubleChance:.18,laneSpan:4},
 {id:'hard',label:'专家',density:.92,doubleChance:.4,laneSpan:4}
];
/* Judgment window in milliseconds: the whole band is the advertised ±120ms. */
const WINDOWS={perfect:45,great:80,good:120};
const BEATS_PER_BAR=4;

function songById(id){return SONGS.find(s=>s.id===id)||SONGS[0];}
function difficultyById(id){return DIFFICULTIES.find(d=>d.id===id)||DIFFICULTIES[0];}
function periodMs(song){return 60000/(song||SONGS[0]).bpm;}

function makeRng(seed){
 let s=(seed>>>0)||0x9e3779b9;
 return function(){s=(s*1664525+1013904223)>>>0;return s/4294967296;};
}
function seedFor(song,difficulty){
 let h=2166136261;
 for(const ch of song.id+':'+difficulty.id){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}
 return h>>>0;
}
/* A chart is a list of notes placed on the song grid, so audio and notes never drift. */
function buildChart(songId,difficultyId){
 const song=songById(songId),difficulty=difficultyById(difficultyId);
 const rng=makeRng(seedFor(song,difficulty));
 const beats=song.bars*BEATS_PER_BAR,notes=[];
 for(let beat=0;beat<beats;beat++){
  const onBeat=rng()<difficulty.density;
  if(onBeat){
   const lane=Math.floor(rng()*difficulty.laneSpan);
   notes.push({beat,lane});
   if(difficulty.doubleChance&&rng()<difficulty.doubleChance)notes.push({beat,lane:(lane+2)%4});
   if(difficulty.doubleChance&&rng()<difficulty.doubleChance*.5)notes.push({beat:beat+.5,lane:Math.floor(rng()*4)});
  }
 }
 notes.sort((a,b)=>a.beat-b.beat||a.lane-b.lane);
 const beatMs=periodMs(song);
 return {song,difficulty,notes,beats,beatMs,duration:Math.round(beats*beatMs),window:WINDOWS.good};
}
function noteTimeMs(chart,note){return note.beat*chart.beatMs;}
/* grade a hit given how late (positive) or early (negative) the tap landed */
function judge(deltaMs,offsetMs){
 const delta=Math.abs((deltaMs||0)-(offsetMs||0));
 if(delta<=WINDOWS.perfect)return {grade:'perfect',label:'完美',points:150};
 if(delta<=WINDOWS.great)return {grade:'great',label:'很好',points:110};
 if(delta<=WINDOWS.good)return {grade:'good',label:'不错',points:70};
 return {grade:'miss',label:'错过',points:0};
}
/* signed distance to the nearest metronome tick, used by the calibration page */
function deltaToTick(timeMs,period,startMs){
 const p=period&&period>0?period:500;
 const start=startMs||0;
 const rel=(timeMs-start)%p;
 return rel<=p/2?rel:rel-p;
}
function calibrateOffset(samples,period,startMs){
 if(!samples||!samples.length)return 0;
 const deltas=samples.map(t=>deltaToTick(t,period,startMs));
 const avg=deltas.reduce((a,b)=>a+b,0)/deltas.length;
 return Math.max(-WINDOWS.good,Math.min(WINDOWS.good,Math.round(avg)));
}
function rankForAccuracy(accuracy){
 if(accuracy>=.95)return 'S';
 if(accuracy>=.85)return 'A';
 if(accuracy>=.7)return 'B';
 if(accuracy>=.5)return 'C';
 return 'D';
}
function accuracyOf(counts){
 const total=(counts.perfect||0)+(counts.great||0)+(counts.good||0)+(counts.miss||0);
 if(!total)return 0;
 const weighted=(counts.perfect||0)+(counts.great||0)*.75+(counts.good||0)*.45;
 return weighted/total;
}
const api={SONGS,DIFFICULTIES,WINDOWS,BEATS_PER_BAR,songById,difficultyById,periodMs,buildChart,noteTimeMs,judge,deltaToTick,calibrateOffset,rankForAccuracy,accuracyOf};
root.ORBIT_RHYTHM=api;
if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
