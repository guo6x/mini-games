/* ORBIT PRESSURE: pure timing / rating / deadlock kernels shared by the puzzle entries.
   Browser global + CommonJS export; no DOM, no timers, deterministic. */
(function(root){
'use strict';
function clamp(n,min,max){return Math.min(max,Math.max(min,n));}

/* Per-entry pressure budgets. time = seconds for the whole round, par = target moves. */
const PRESSURE={
 solitaire:{parMoves:120,deadlock:'end'},
 mahjong:{time:240,parMoves:24},
 sudoku:{mistakes:5,hints:3,time:0},
 crossword:{time:300},
 hangman:{time:300,mistakes:8},
 'word-search':{time:150,hints:3},
 nonogram:{mistakes:5},
 sokoban:{levelMargin:20},
 'spot-difference':{time:240,hints:3,mistakes:10},
 'dress-up':{attempts:3,time:300},
 'jigsaw-puzzle':{time:180,parMoves:27},
 tangram:{time:150,parMoves:21},
 puzzle:{time:180,parMoves:40},
 'sliding-puzzle':{time:300,parMoves:170},
 'maze-runner':{levels:[70,60,50]}
};
function pressureFor(id){return PRESSURE[id]||null;}
function mazeLevelLimit(level){
 const list=PRESSURE['maze-runner'].levels;
 return list[clamp((level||1)-1,0,list.length-1)];
}
/* 0-100 run score: clearing the goal is worth 60, speed and accuracy add the rest,
   mistakes subtract. A failed run always scores 0 so the settlement panel stays honest. */
function runScore(o){
 const opt=o||{},success=opt.success!==false;
 if(!success)return 0;
 let score=60;
 if(opt.limit>0)score+=clamp(30*(1-clamp(opt.time/opt.limit,0,1)),0,30);
 if(opt.par>0)score+=clamp(30*(1-(opt.moves-opt.par)/opt.par),0,30);
 if(opt.maxMistakes>0)score-=clamp(40*((opt.mistakes||0)/opt.maxMistakes),0,40);
 return clamp(Math.round(score),0,100);
}
function rankOf(score,success){
 if(success===false)return 'D';
 if(score>=88)return 'S';
 if(score>=74)return 'A';
 if(score>=60)return 'B';
 return 'C';
}
function gradeRun(o){
 const score=runScore(o),rank=rankOf(score,!(o&&o.success===false));
 return {score,rank,label:(o&&o.success===false?'未达标':'通关')+' · '+rank+' 级'};
}

/* ---- Klondike deadlock detection ---- */
function isRed(suit){return suit===1||suit===3;}
function topOf(pile){return pile&&pile.length?pile[pile.length-1]:null;}
function validRun(col,from){
 for(let i=from+1;i<col.length;i++){
  if(!col[i].up)return false;
  if(col[i].r!==col[i-1].r-1||isRed(col[i].s)===isRed(col[i-1].s))return false;
 }
 return !!(col[from]&&col[from].up);
}
function canStack(card,target){
 if(!card)return false;
 if(!target)return card.r===13;
 return target.up!==false&&target.r===card.r+1&&isRed(target.s)!==isRed(card.s);
}
function canFound(card,founds){
 if(!card||!card.up)return false;
 const pile=(founds&&founds[card.s])||[];
 const last=topOf(pile);
 return card.r===(last?last.r+1:1);
}
/* True when at least one legal action exists: draw/recycle, flip a hidden card,
   send a card to a foundation, or move a face-up run onto a column. */
function solitaireHasMoves(state,opts){
 const s=state||{},cols=s.cols||[],waste=s.waste||[],stock=s.stock||[],founds=s.founds||[];
 const redeal=!opts||opts.redeal!==false;
 if(stock.length)return true;
 if(redeal&&waste.length)return true;
 const wasteTop=topOf(waste);
 if(wasteTop&&canFound(wasteTop,founds))return true;
 for(let i=0;i<cols.length;i++){
  const col=cols[i];
  if(!col.length)continue;
  if(!topOf(col).up)return true;
  if(canFound(topOf(col),founds))return true;
 }
 for(let i=0;i<cols.length;i++){
  const col=cols[i];
  for(let j=0;j<col.length;j++){
   if(!col[j].up||!validRun(col,j))continue;
   for(let k=0;k<cols.length;k++){
    if(k===i)continue;
    const dst=cols[k],target=topOf(dst);
    if(!target&&j===0)continue;
    if(canStack(col[j],target))return true;
   }
  }
 }
 return !!(wasteTop&&cols.some(col=>canStack(wasteTop,topOf(col))));
}

const api={PRESSURE,pressureFor,mazeLevelLimit,runScore,rankOf,gradeRun,solitaireHasMoves,validRun,canStack,canFound};
root.ORBIT_PRESSURE=api;
if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
