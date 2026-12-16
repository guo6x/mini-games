(() => {
'use strict';
const MODE=document.body.dataset.game;
const W=800,H=500,canvas=document.getElementById('stage'),ctx=canvas.getContext('2d');
const $=id=>document.getElementById(id);
const map={
 racing:{name:'霓虹赛车',sub:'躲避车流 · 收集能量 · 尽量跑远',instruction:'← / → 或 A / D 变换车道；触控端用底部按钮。收集金色能量，撞到车辆会损失护盾。',hint:'保持移动，看准车距。',accent:'#6ee9ff'},
 platformer:{name:'跃动星球',sub:'穿越星际平台 · 收集星币 · 抵达终点',instruction:'方向键或 A / D 移动，空格 / ↑ / W 跳跃。掉落会消耗生命，从最近的平台重新出发。',hint:'先观察下一块平台，再起跳。',accent:'#b29eff'},
 'tower-defense':{name:'星际防线',sub:'自由布塔 · 自动瞄准 · 无限波次',instruction:'点击空地建造防御塔（80 能量），点击已有塔升级（100 能量）。保护核心，敌人每波都会更强。',hint:'优先覆盖路径拐角，可提升命中率。',accent:'#78f7c1'},
 match3:{name:'宝石三消',sub:'交换相邻宝石 · 连锁反应 · 60 秒限时',instruction:'点击两颗相邻的宝石交换位置，至少连成三个相同颜色才能消除。连锁消除有额外分数。',hint:'寻找可以同时造成两处消除的交换。',accent:'#ffb0e4'},
 'maze-runner':{name:'迷宫突围',sub:'随机生成 · 三重关卡 · 每关倒计时',instruction:'方向键或 WASD 控制角色穿过迷宫，抵达右下角出口。三关分别限时 70 / 60 / 50 秒，超时即失败；每关都会重新生成迷宫。',hint:'走过的路会留下蓝色痕迹，尽量减少回头，先沿一条主干道冲到出口。',accent:'#82dfff'},
 reversi:{name:'黑白棋对战',sub:'经典翻转棋 · 单人挑战电脑',instruction:'你执黑棋。点击合法落点，夹住对方棋子并翻转；电脑执白棋。双方均无合法走法时结算。',hint:'四个角价值最高，尽量控制角位。',accent:'#b7fbd3'},
 sokoban:{name:'星箱计划',sub:'20 关 · 三档难度 · 每关步数上限',instruction:'使用方向键/WASD 推动箱子到发光目标位置。按 Z 撤销上一步；箱子不能拉回来。每关按最优解留出至少 20 步余量作为上限，超过上限即失败；结算显示步数、撤销次数与用时。开局可选择初级、进阶或大师档位。',hint:'别把箱子推进无法离开的死角；撤销不会退还已用步数。',accent:'#f5d18b'},
 'snake-ladder':{name:'蛇梯棋对决',sub:'掷骰前进 · 扶梯加速 · 巨蛇回退',instruction:'点击棋盘或按空格掷骰，你先手、电脑后手。抵达或超过第 100 格获胜。',hint:'梯子帮助跃进，蛇会送你退回去。',accent:'#83edbd'},
 nonogram:{name:'数织谜题',sub:'20 幅像素画 · 7×7 / 10×10 · 5 次错误上限',instruction:'每行每列旁的数字代表连续填色块的长度。点击格子切换填色，让图案与数字提示完全匹配。错误填色满 5 次本局结束，并高亮答案供复盘。开局可选择 7×7、10×10 或混合档位。',hint:'从提示最大的一行或一列开始推理；不确定的格子先空着，别用试错换时间。',accent:'#9ec4ff'},
 'math-game':{name:'极速心算',sub:'限时 75 秒 · 四选一 · 连对加成',instruction:'点击答案，或按数字键 1–4 作答。加减乘除混合，答对有连击奖励。',hint:'先确保正确，再追求速度与连续得分。',accent:'#ffcf87'}

};
Object.assign(map,window.ORBIT_EXTRA_META||{});
Object.assign(map,window.ORBIT_MORE_META||{});
Object.assign(map,window.ORBIT_FINAL_META||{});
Object.assign(map,window.ORBIT_COMPLETION_META||{});
Object.assign(map,window.ORBIT_CORTEX_META||{});
Object.assign(map,window.ORBIT_KINETIC_META||{});
Object.assign(map,window.ORBIT_STRATEGY_META||{});
Object.assign(map,window.ORBIT_FLAGSHIP_META||{});
Object.assign(map,window.ORBIT_DUEL_META||{});
Object.assign(map,window.ORBIT_SURVIVOR_META||{});
if(!map[MODE])return;
const meta=map[MODE], keys=new Set();
let engine,playing=false,paused=false,ended=false,last=0,score=0,best=0,elapsed=0;
const bestKey=m=>'orbit-best-'+MODE+(m?':'+m:'');
const readBest=m=>{try{return Number(localStorage.getItem(bestKey(m)))||0;}catch(e){return 0;}};
document.documentElement.style.setProperty('--game-accent',meta.accent);
document.title=meta.name+' · ORBIT ARCADE';

const labModes=new Set(["music-rhythm","farm","cooking","word-chain","connect-dots","spot-difference","color-match","number-memory","reaction-test","typing-game","snake-ladder","dress-up","pet-care","city-builder","memory-game","geography","quiz"]);
if(labModes.has(MODE)){
 const eyebrow=document.querySelector('.game-intro .eyebrow');
 if(eyebrow)eyebrow.textContent='PLAY / EXPERIMENTAL EDITION';
 const msg=document.createElement('p');
 msg.className='lab-notice';
 msg.setAttribute('role','note');
 msg.textContent='公开实验版：可直接试玩；玩法深度、画面或手感仍在迭代，暂不作为精品推荐。';
 document.querySelector('.game-intro')?.insertAdjacentElement('afterend',msg);
}
if(['chess','sudoku','sudoku-killer'].includes(MODE)){
 const hint=document.createElement('p');
 hint.className='touch-zoom-hint';
 hint.textContent='手机棋盘格较小，建议横屏并点击「沉浸游玩」。';
 document.querySelector('.game-intro')?.insertAdjacentElement('afterend',hint);
}

/* Recommended orientation is landscape for every shared-shell game (800x500 stage). */
const ORIENTATION='landscape';
/* Board geometry in canvas units: cell* = minimum cell, used to compute an accessible zoom. */
const BOARD_GAMES={
 gomoku:{cols:15,rows:15,cellW:28,cellH:28},
 'word-search':{cols:12,rows:12,cellW:34,cellH:34},
 sudoku:{cols:9,rows:9,cellW:42,cellH:42},
 minesweeper:{cols:16,rows:16,cellW:24,cellH:24},
 chess:{cols:8,rows:8,cellW:53,cellH:53},
 match3:{cols:8,rows:8,cellW:50,cellH:50},
 nonogram:{cols:10,rows:10,cellW:37,cellH:37},
 checkers:{cols:8,rows:8,cellW:52,cellH:52},
 sokoban:{cols:11,rows:7,cellW:48,cellH:48},
 mahjong:{cols:12,rows:4,cellW:56,cellH:79},
 reversi:{cols:8,rows:8,cellW:51,cellH:51},
 puzzle:{cols:3,rows:3,cellW:113,cellH:113},
 'sliding-puzzle':{cols:4,rows:4,cellW:93,cellH:93},
 crossword:{cols:6,rows:6,cellW:58,cellH:58},
 'sudoku-killer':{cols:4,rows:4,cellW:78,cellH:78}
};
/* Only controls the engine actually handles are rendered. Tap-only games declare none. */
const TOUCH_CONTROLS={
 racing:[['ArrowLeft','←','向左'],['ArrowRight','→','向右']],
 platformer:[['ArrowLeft','←','向左'],['ArrowRight','→','向右'],['Space','跳跃','跳跃']],
 'maze-runner':[['ArrowLeft','←','向左'],['ArrowUp','↑','向上'],['ArrowDown','↓','向下'],['ArrowRight','→','向右']],
 sokoban:[['ArrowLeft','←','向左'],['ArrowUp','↑','向上'],['ArrowDown','↓','向下'],['ArrowRight','→','向右'],['KeyZ','撤销','撤销一步']],
 sudoku:[['KeyH','提示','填入一个正确数字']],
 'snake-ladder':[['Space','掷骰','掷骰子']],
 pinball:[['ArrowLeft','左挡板','左挡板'],['ArrowRight','右挡板','右挡板']],
 crossword:[['ArrowLeft','←','向左'],['ArrowUp','↑','向上'],['ArrowDown','↓','向下'],['ArrowRight','→','向右'],['Backspace','删除','删除字母']],
 'connect-dots':[['ArrowLeft','←','向左'],['ArrowUp','↑','向上'],['ArrowDown','↓','向下'],['ArrowRight','→','向右'],['Space','提示','显示提示'],['KeyZ','撤销','撤销一步'],['Delete','清除','清除当前线路']],
 solitaire:[['KeyZ','撤销','撤销一步'],['Space','发牌','从牌堆发牌']],
 tangram:[['ArrowLeft','↺','逆时针旋转'],['ArrowRight','↻','顺时针旋转']],
 '2048':[['ArrowLeft','←','向左'],['ArrowUp','↑','向上'],['ArrowDown','↓','向下'],['ArrowRight','→','向右']],
 minesweeper:[['Space','插旗','切换旗帜模式']],
 puzzle:[['ArrowLeft','←','向左'],['ArrowUp','↑','向上'],['ArrowDown','↓','向下'],['ArrowRight','→','向右']],
 'sliding-puzzle':[['ArrowLeft','←','向左'],['ArrowUp','↑','向上'],['ArrowDown','↓','向下'],['ArrowRight','→','向右']],
 'brick-breaker':[['ArrowLeft','←','向左'],['ArrowRight','→','向右']],
 'flappy-bird':[['Space','拍翼','拍翼上升']],
 'music-rhythm':[['KeyA','轨1','第一轨'],['KeyS','轨2','第二轨'],['KeyD','轨3','第三轨'],['KeyF','轨4','第四轨']],
 'pac-man':[['ArrowLeft','←','向左'],['ArrowUp','↑','向上'],['ArrowDown','↓','向下'],['ArrowRight','→','向右']],
 'plane-combat':[['ArrowLeft','←','向左'],['ArrowUp','↑','向上'],['ArrowDown','↓','向下'],['ArrowRight','→','向右'],['Space','射击','射击']],
 pong:[['ArrowUp','↑','上移'],['ArrowDown','↓','下移']],
 'reaction-test':[['Space','抢答','抢答']],
 snake:[['ArrowLeft','←','向左'],['ArrowUp','↑','向上'],['ArrowDown','↓','向下'],['ArrowRight','→','向右']],
 'space-invaders':[['ArrowLeft','←','向左'],['ArrowRight','→','向右'],['Space','射击','射击']],
 'space-shooter':[['ArrowLeft','←','向左'],['ArrowUp','↑','向上'],['ArrowDown','↓','向下'],['ArrowRight','→','向右'],['Space','冲刺','相位冲刺']],
 tetris:[['ArrowLeft','←','向左'],['ArrowRight','→','向右'],['ArrowDown','↓','软降'],['ArrowUp','↻','旋转'],['Space','直落','直接落底'],['KeyC','暂存','暂存当前方块']],
 'time-guardian':[['ArrowLeft','←','向左'],['ArrowUp','↑','向上'],['ArrowDown','↓','向下'],['ArrowRight','→','向右'],['Space','时缓','时间减速']],
 'tic-tac-toe':[['Space','难度','切换难度']]
};
/* Flagship mode selectors. Every mode keeps its own personal best. */
const GAME_MODES={
 '2048':{default:'4x4',options:[{id:'4x4',label:'4×4 · 目标 2048'},{id:'5x5',label:'5×5 · 目标 4096'}]},
 snake:{default:'classic',options:[{id:'classic',label:'经典 · 速度曲线'},{id:'obstacle',label:'障碍星带 · 每日种子'}]},
 minesweeper:{default:'beginner',unit:' 秒',options:[{id:'beginner',label:'初级 9×9 · 10 雷',order:'min'},{id:'intermediate',label:'中级 12×12 · 24 雷',order:'min'},{id:'expert',label:'高级 16×16 · 40 雷',order:'min'}]},
 tetris:{default:'marathon',options:[{id:'marathon',label:'马拉松 · 无限'},{id:'sprint',label:'40 行冲刺'}]},
 'music-rhythm':{default:'song1-easy',unit:' 分',options:[
  {id:'song1-easy',label:'星轨脉冲 · 简单'},{id:'song1-normal',label:'星轨脉冲 · 进阶'},{id:'song1-hard',label:'星轨脉冲 · 专家'},
  {id:'song2-easy',label:'霓虹夜航 · 简单'},{id:'song2-normal',label:'霓虹夜航 · 进阶'},{id:'song2-hard',label:'霓虹夜航 · 专家'},
  {id:'song3-easy',label:'引力回响 · 简单'},{id:'song3-normal',label:'引力回响 · 进阶'},{id:'song3-hard',label:'引力回响 · 专家'}
 ]}
};
/* Content packs may declare their own three-tier mode selectors. */
Object.assign(GAME_MODES,window.ORBIT_CONTENT_MODES||{});
const modeConfig=GAME_MODES[MODE]||null;
let selectedMode=modeConfig?modeConfig.default:null;
best=readBest(selectedMode);
document.body.dataset.orientation=ORIENTATION;document.body.classList.toggle('orbit-board',!!BOARD_GAMES[MODE]);
{
 const eyebrow=document.querySelector('.game-intro .eyebrow');
 if(eyebrow){const chip=document.createElement('span');chip.className='orientation-chip';chip.textContent='推荐横屏';eyebrow.insertAdjacentElement('afterend',chip);}
 const guide=document.createElement('div');
 guide.className='orientation-guide';
 guide.setAttribute('role','note');
 const glyph=document.createElement('span');glyph.className='rotate-glyph';glyph.setAttribute('aria-hidden','true');glyph.textContent='⟳';
 const copy=document.createElement('div');
 const title=document.createElement('strong');title.textContent='横屏游玩更完整';
 const detail=document.createElement('p');detail.textContent='旋转设备后进入沉浸模式，棋盘与操作键会自动放大到可点击尺寸。';
 copy.append(title,detail);
 const cta=document.createElement('button');cta.type='button';cta.className='primary';cta.id='rotateCta';cta.textContent='沉浸横屏游玩';
 guide.append(glyph,copy,cta);
 document.querySelector('.game-intro')?.insertAdjacentElement('afterend',guide);
}
$('gameName').textContent=meta.name;$('gameSubtitle').textContent=meta.sub;$('gameInstructions').textContent=meta.instruction;$('gameHint').textContent=meta.hint;
$('bestValue').textContent=best;
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const rand=(a,b)=>a+Math.random()*(b-a);
const pressure=window.ORBIT_PRESSURE||null;
const gradeRun=o=>pressure?pressure.gradeRun(o):{rank:'',score:0};
const R=(x,y,w,h,r=8)=>{ctx.beginPath();ctx.roundRect(x,y,w,h,r);};
const fill=(x,y,w,h,color,r=0)=>{ctx.fillStyle=color;if(r){R(x,y,w,h,r);ctx.fill();}else ctx.fillRect(x,y,w,h);};
const text=(s,x,y,size=16,color='#eef6ff',align='left',weight=700)=>{ctx.font=weight+' '+size+'px system-ui,sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(s,x,y);ctx.textAlign='left';};
function notify(s){$('liveFeedback').textContent=s;}
function points(n){score=Math.max(0,Math.floor(n));$('scoreValue').textContent=score;}
function level(s){$('levelValue').textContent=s;}
function tone(freq=500){if($('soundToggle').getAttribute('aria-pressed')!=='true')return;try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;const ac=tone.context||(tone.context=new AC());if(ac.state==='suspended')ac.resume();const o=ac.createOscillator(),g=ac.createGain();o.connect(g);g.connect(ac.destination);o.type='sine';o.frequency.value=freq;g.gain.setValueAtTime(.07,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.095);o.start();o.stop(ac.currentTime+.1);}catch(e){}}
function finish(message,detail){if(ended)return;playing=false;ended=true;paused=false;keys.clear();$('pauseBtn').textContent='暂停';$('statusPill').textContent='已完成';
 const raw=detail&&Object.prototype.hasOwnProperty.call(detail,'best')?detail.best:score;
 if(raw!=null){
  const order=(detail&&detail.order)||(modeConfig&&modeConfig.options.find(o=>o.id===selectedMode)?.order)||'max';
  const improved=order==='min'?(best<=0||raw<best):raw>best;
  if(improved){best=raw;try{localStorage.setItem(bestKey(selectedMode),String(best));}catch(e){}}
 }
 $('bestValue').textContent=best;
 const lines=detail&&Array.isArray(detail.lines)?detail.lines.slice():[];
 lines.push('本局 '+score+' 分');lines.push('个人最佳 '+best+(modeConfig?.unit||' 分'));
 $('overlay').hidden=false;$('overlayKicker').textContent=detail&&detail.fail?'ROUND FAILED':'ROUND COMPLETE';$('overlayTitle').textContent=message;$('overlayDescription').textContent=lines.join(' · ');$('startBtn').textContent='再来一局';
 resultStats(detail);notify(message);tone(detail&&detail.fail?260:750);}
/* Shared settlement panel: every finished round reports time, moves, rating and the saved best. */
function resultStats(detail){
 const box=document.querySelector('.overlay-box');if(!box)return;
 let list=document.getElementById('resultStats');
 if(!list){list=document.createElement('ul');list.id='resultStats';list.className='result-stats';list.setAttribute('aria-label','本局结算');box.insertBefore(list,$('startBtn'));}
 list.textContent='';box.classList.toggle('is-fail',!!(detail&&detail.fail));
 const moves=detail&&typeof detail.moves==='number'?detail.moves:engine&&typeof engine.moves==='number'?engine.moves:engine&&typeof engine.steps==='number'?engine.steps:null;
 const rank=detail&&detail.rank?String(detail.rank):null;
 const rows=[['用时',elapsed>=1?Math.round(elapsed)+' 秒':'不足 1 秒']];
 if(moves!=null)rows.push(['步数',String(moves)]);
 if(rank)rows.push(['评级',rank]);
 rows.push(['个人最佳',String(best)+(modeConfig?.unit||' 分')]);
 for(const [label,value] of rows){
  const li=document.createElement('li');const key=document.createElement('span');key.textContent=label;const val=document.createElement('strong');val.textContent=value;li.append(key,val);list.append(li);
 }
}
function begin(){engine=engines[MODE]();if(selectedMode)engine.mode=selectedMode;points(0);level('01');elapsed=0;engine.init();ended=false;paused=false;playing=true;$('overlay').hidden=true;$('statusPill').textContent='进行中';$('pauseBtn').textContent='暂停';$('startBtn').textContent='重新开始';notify('挑战开始，祝你好运！');tone(520);}
function togglePause(){if(!playing||ended)return;paused=!paused;keys.clear();$('pauseBtn').textContent=paused?'继续':'暂停';$('statusPill').textContent=paused?'已暂停':'进行中';notify(paused?'游戏暂停':'继续挑战');}
function frame(t){requestAnimationFrame(frame);if(!engine)return;const dt=last?Math.min(.04,(t-last)/1000):0;last=t;if(playing&&!paused){elapsed+=dt;engine.update(dt);}engine.draw();}
const controlKeys=new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyW','KeyA','KeyS','KeyD','KeyP','KeyR','KeyZ','Digit1','Digit2','Digit3','Digit4']);
for(let i=65;i<=90;i++)controlKeys.add('Key'+String.fromCharCode(i));
for(let i=1;i<=9;i++)controlKeys.add('Digit'+i);
controlKeys.add('Backspace');controlKeys.add('Delete');
document.addEventListener('keydown',e=>{if(!controlKeys.has(e.code)||e.target.closest('input,textarea,select'))return;e.preventDefault();if(e.code==='KeyR'&&!['hangman','crossword'].includes(MODE)){begin();return;}if(e.code==='KeyP'&&!['hangman','crossword'].includes(MODE)){togglePause();return;}if(!playing||paused)return;if(!keys.has(e.code)&&engine.key)engine.key(e.code);keys.add(e.code);});
document.addEventListener('keyup',e=>keys.delete(e.code));
const swipeGames=new Set(['2048','snake','pac-man','tetris','puzzle','sliding-puzzle']);
let swipeOrigin=null;
if(swipeGames.has(MODE)){
 canvas.addEventListener('pointerdown',e=>{swipeOrigin={x:e.clientX,y:e.clientY};});
 canvas.addEventListener('pointerup',e=>{
  if(!swipeOrigin||!playing||paused)return;
  const dx=e.clientX-swipeOrigin.x,dy=e.clientY-swipeOrigin.y;swipeOrigin=null;
  if(Math.hypot(dx,dy)<28)return;
  const key=Math.abs(dx)>Math.abs(dy)?(dx>0?'ArrowRight':'ArrowLeft'):(dy>0?'ArrowDown':'ArrowUp');
  engine.key?.(key);
 });
 canvas.addEventListener('pointercancel',()=>{swipeOrigin=null;});
}window.addEventListener('blur',()=>{keys.clear();if(playing&&!paused)togglePause();});
let activeGamePointer=null;
const relativePointer=(e)=>{const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height};};
const board=BOARD_GAMES[MODE]||null;
const zoomPointers=new Map();let zoomGesture=null,zoomLevel=1,panX=0,panY=0;
const touchSpec=Array.isArray(meta.controls)?meta.controls:(TOUCH_CONTROLS[MODE]||[]);
function updateZoomUi(){
 const label=document.querySelector('.board-zoom-bar output');
 if(label)label.textContent=zoomLevel.toFixed(1)+'×';
}
function applyZoom(next,px=panX,py=panY){
 zoomLevel=clamp(next,1,6);
 if(zoomLevel<=1.001){panX=0;panY=0;}else{panX=px;panY=py;}
 canvas.style.transform=zoomLevel>1.001?`translate(${panX}px,${panY}px) scale(${zoomLevel})`:'';
 wrap.classList.toggle('zoomed',zoomLevel>1.001);
 updateZoomUi();
}
function cellCss(){if(!board)return 0;const r=canvas.getBoundingClientRect();return Math.min(board.cellW,board.cellH)*r.width/W;}
function neededZoom(){if(!board||!canvas.offsetWidth)return 1;const base=Math.min(board.cellW,board.cellH)*canvas.offsetWidth/W;return base>0?44.4/base:1;}
function autoFitBoard(){if(!board)return;applyZoom(document.fullscreenElement?Math.min(6,Math.max(1,neededZoom())):1);}
function zoomDown(e){
 e.preventDefault();
 zoomPointers.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,moved:false});
 try{canvas.setPointerCapture(e.pointerId);}catch(_){}
 if(zoomPointers.size===2){const [a,b]=[...zoomPointers.values()];zoomGesture={dist:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),mid:{x:(a.x+b.x)/2,y:(a.y+b.y)/2},zoom:zoomLevel,panX,panY};}
}
function zoomMove(e){
 const p=zoomPointers.get(e.pointerId);if(!p)return;
 const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
 if(Math.hypot(e.clientX-p.sx,e.clientY-p.sy)>10)p.moved=true;
 if(zoomPointers.size===2&&zoomGesture){
  const [a,b]=[...zoomPointers.values()];
  const dist=Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));
  applyZoom(zoomGesture.zoom*dist/zoomGesture.dist,zoomGesture.panX+((a.x+b.x)/2-zoomGesture.mid.x),zoomGesture.panY+((a.y+b.y)/2-zoomGesture.mid.y));
 }else if(p.moved)applyZoom(zoomLevel,panX+dx,panY+dy);
}
function zoomUp(e){
 const p=zoomPointers.get(e.pointerId);if(!p)return;
 const wasSingle=zoomPointers.size===1;
 zoomPointers.delete(e.pointerId);
 if(zoomPointers.size<2)zoomGesture=null;
 if(wasSingle&&!p.moved&&zoomLevel>1.001&&playing&&!paused&&engine.click){const at=relativePointer(e);engine.click(at.x,at.y);}
}
canvas.addEventListener('pointerdown',e=>{
 if(zoomLevel>1.001){zoomDown(e);return;}
 if(MODE==='2048'||!playing||paused||!engine.click)return;
 if(MODE==='space-shooter'||MODE==='connect-dots'){
  activeGamePointer=e.pointerId;try{canvas.setPointerCapture(e.pointerId);}catch(_){}
 }
 const p=relativePointer(e);engine.click(p.x,p.y);
});
canvas.addEventListener('pointermove',e=>{
 if(zoomPointers.has(e.pointerId)){zoomMove(e);return;}
 if(e.pointerId!==activeGamePointer||!playing||paused||!engine?.pointerMove)return;
 const p=relativePointer(e);engine.pointerMove(p.x,p.y);
});
const endGamePointer=e=>{
 if(zoomPointers.has(e.pointerId)){zoomUp(e);return;}
 if(e.pointerId!==activeGamePointer)return;
 activeGamePointer=null;engine?.pointerUp?.();
};
canvas.addEventListener('pointerup',endGamePointer);
canvas.addEventListener('pointercancel',endGamePointer);
/* Optional landscape/fullscreen stage; safe fallback when unsupported. */
const wrap=document.querySelector('.stage-wrap');
const immersiveBtn=document.createElement('button');
immersiveBtn.type='button';immersiveBtn.id='immersiveBtn';immersiveBtn.textContent='沉浸游玩';
immersiveBtn.setAttribute('aria-label','进入或退出游戏全屏模式');
document.querySelector('.top-right').append(immersiveBtn);
if(board){
 const bar=document.createElement('div');bar.className='board-zoom-bar';bar.setAttribute('role','group');bar.setAttribute('aria-label','棋盘缩放');
 const out=document.createElement('output');out.textContent='1.0×';
 const mk=(text,label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.setAttribute('aria-label',label);b.addEventListener('click',fn);return b;};
 bar.append(mk('−','缩小棋盘',()=>applyZoom(zoomLevel/1.2)),out,mk('+','放大棋盘',()=>applyZoom(zoomLevel*1.2)),mk('适屏','恢复整屏棋盘',()=>applyZoom(1)));
 wrap.append(bar);
}
const immersion=document.createElement('div');immersion.className='immersive-controls';
const immersionPad=document.createElement('div');immersionPad.className='immersive-dpad';
immersion.append(immersionPad);
const immersionActions=document.createElement('div');immersionActions.className='immersive-actions';
const pauseImm=document.createElement('button');pauseImm.type='button';pauseImm.textContent='暂停 / 继续';pauseImm.addEventListener('click',togglePause);
const exitImm=document.createElement('button');exitImm.type='button';exitImm.textContent='退出全屏';exitImm.addEventListener('click',()=>document.exitFullscreen?.().catch(()=>{}));
immersionActions.append(pauseImm,exitImm);immersion.append(immersionActions);wrap.append(immersion);
immersiveBtn.addEventListener('click',async()=>{
 if(document.fullscreenElement){await document.exitFullscreen?.().catch(()=>{});return;}
 try{await wrap.requestFullscreen();try{await screen.orientation?.lock?.('landscape');}catch(_){}}
 catch(_){notify('当前浏览器不支持全屏，可手动横屏获得更大的游戏画面。');}
});
$('rotateCta')?.addEventListener('click',()=>immersiveBtn.click());
document.addEventListener('fullscreenchange',()=>{
 immersiveBtn.textContent=document.fullscreenElement?'退出沉浸':'沉浸游玩';
 if(!document.fullscreenElement){keys.clear();try{screen.orientation?.unlock?.();}catch(_){}}
 autoFitBoard();
});
window.addEventListener('resize',()=>{if(document.fullscreenElement)autoFitBoard();});

function bindPad(root){
 root.querySelectorAll('[data-key]').forEach(b=>{const code=b.dataset.key;const down=e=>{e.preventDefault();e.stopPropagation();if(!playing||paused)return;keys.add(code);if(engine.key)engine.key(code);window.__orbitInput.count++;window.__orbitInput.last=code;b.classList.add('pressed');try{b.setPointerCapture(e.pointerId);}catch(_){}};const up=e=>{e.preventDefault();keys.delete(code);b.classList.remove('pressed');};b.addEventListener('pointerdown',down);['pointerup','pointercancel','lostpointercapture'].forEach(k=>b.addEventListener(k,up));});
}
function renderControls(){
 const panel=document.querySelector('.touch-panel');
 const hasKey=typeof engine.key==='function';
 const list=touchSpec.filter(([code])=>/^Arrow/.test(code)||hasKey);
 panel.replaceChildren();
 panel.hidden=list.length===0;
 const hint=document.querySelector('.tap-hint');
 if(list.length===0){
  immersion.classList.add('minimal');
  if(hint)hint.hidden=false;else{const p=document.createElement('p');p.className='tap-hint';p.textContent='直接点按游戏画面操作。';panel.insertAdjacentElement('afterend',p);}
 }else{
  immersion.classList.remove('minimal');
  if(hint)hint.hidden=true;
  for(const [code,label,aria] of list){
   const b=document.createElement('button');b.type='button';b.dataset.key=code;b.textContent=label;b.setAttribute('aria-label',aria||label);panel.append(b);
   const ib=document.createElement('button');ib.type='button';ib.dataset.key=code;ib.textContent=label;ib.setAttribute('aria-label','屏内操作 '+(aria||label));immersionPad.append(ib);
  }
 }
 bindPad(panel);bindPad(immersionPad);
}
window.__orbitInput={count:0,last:null};
window.__orbitStage={mode:MODE,orientation:ORIENTATION,board,get zoom(){return zoomLevel;},cellCss,controls:()=>[...document.querySelectorAll('.touch-panel [data-key]')].map(b=>b.dataset.key),get engine(){return engine;},get gameMode(){return selectedMode;},bestKey};
if(modeConfig){
 const box=document.querySelector('.overlay-box');
 const selector=document.createElement('div');selector.className='mode-selector';selector.setAttribute('role','group');selector.setAttribute('aria-label','选择模式或难度');
 for(const option of modeConfig.options){
  const b=document.createElement('button');b.type='button';b.dataset.mode=option.id;b.textContent=option.label;b.setAttribute('aria-pressed',String(option.id===selectedMode));
  b.addEventListener('click',()=>{selectedMode=option.id;selector.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.mode===selectedMode)));best=readBest(selectedMode);$('bestValue').textContent=best;if(engine&&!playing){engine.mode=selectedMode;points(0);level('01');engine.init();engine.draw();}});
  selector.append(b);
 }
 box.insertBefore(selector,$('startBtn'));
}
window.__orbitModes={options:modeConfig?modeConfig.options:[],get selected(){return selectedMode;},select:id=>{const b=document.querySelector('.mode-selector [data-mode="'+id+'"]');b?.click();},bestFor:id=>readBest(id),bestKey};
$('startBtn').addEventListener('click',begin);$('resetBtn').addEventListener('click',begin);$('pauseBtn').addEventListener('click',togglePause);
$('soundToggle').addEventListener('click',e=>{const on=e.currentTarget.getAttribute('aria-pressed')!=='true';e.currentTarget.setAttribute('aria-pressed',String(on));e.currentTarget.textContent=on?'声音开':'静音';});
$('helpBtn').addEventListener('click',()=>{const d=$('helpDialog');if(d.open)d.close();else{if(playing&&!paused)togglePause();d.showModal();}});
const engines={
racing:()=>({
 init(){this.lane=1;this.x=0;this.cars=[];this.spawn=.5;this.dist=0;this.bonus=0;this.health=3;this.inv=0;this.t=0;this.x=312.5;},
 key(c){if(['ArrowLeft','KeyA'].includes(c))this.lane=clamp(this.lane-1,0,3);if(['ArrowRight','KeyD'].includes(c))this.lane=clamp(this.lane+1,0,3);},
 update(dt){this.t+=dt;const speed=215+Math.min(315,this.dist*.18);this.dist+=speed*dt/8;this.inv=Math.max(0,this.inv-dt);this.spawn-=dt;const laneX=l=>215+l*105;if(this.spawn<=0){this.spawn=clamp(.97-this.dist/1300,.33,.97);this.cars.push({lane:Math.floor(rand(0,4)),y:-70,kind:Math.random()<.24?'charge':'traffic',color:['#ef778a','#9f93ff','#68d1c7'][Math.floor(Math.random()*3)]});}
 this.x+=(laneX(this.lane)-this.x)*Math.min(1,dt*13);this.cars.forEach(c=>{c.y+=speed*dt;if(!c.hit&&c.y>361&&c.y<438&&Math.abs(laneX(c.lane)-this.x)<43){c.hit=true;if(c.kind==='charge'){this.bonus+=75;notify('能量 +75');tone(740);}else if(this.inv<=0){this.health--;this.inv=1.5;notify('护盾受损！还剩 '+this.health+' 层');tone(160);if(this.health<=0)finish('赛道挑战结束');}}});this.cars=this.cars.filter(c=>c.y<580&&!c.hit);points(this.dist+this.bonus);level('LV '+(1+Math.floor(this.dist/250)));},
 draw(){fill(0,0,W,H,'#091122');for(let i=0;i<35;i++){const x=(i*73+11)%800,y=(i*119+this.t*18)%500;fill(x,y,2,2,'#abc8f455');}fill(165,0,470,H,'#192941',18);fill(173,0,454,H,'#243754');for(let i=0;i<5;i++)fill(162+i*105,0,4,H,'#79c0ff44');for(let y=-90+(this.dist*8)%90;y<H;y+=90)for(let i=1;i<4;i++)fill(165+i*105-2,y,4,40,'#b6e6ff8f',3);
 for(const c of this.cars){const x=215+c.lane*105;if(c.kind==='charge'){ctx.shadowColor='#ffe382';ctx.shadowBlur=22;fill(x-22,c.y,44,44,'#f7bc55',13);text('✦',x,c.y+22,31,'#fff', 'center');ctx.shadowBlur=0;}else{fill(x-29,c.y,58,69,c.color,13);fill(x-19,c.y+13,38,16,'#142941',5);fill(x-22,c.y+51,11,6,'#fff2b1',3);fill(x+11,c.y+51,11,6,'#fff2b1',3);}}
 if(!(this.inv>0&&Math.floor(this.t*10)%2===0)){ctx.shadowColor='#70f0ff';ctx.shadowBlur=25;fill(this.x-30,382,60,78,'#57b8f5',15);ctx.shadowBlur=0;fill(this.x-22,396,44,20,'#172b4b',8);fill(this.x-21,438,11,6,'#ffd5d3',2);fill(this.x+10,438,11,6,'#ffd5d3',2);}
 text('SHIELDS',26,32,12,'#8fb6de');text('♥'.repeat(this.health)+'♡'.repeat(3-this.health),26,62,26,'#ff91a1');text('DISTANCE',26,128,12,'#8fb6de');text(Math.floor(this.dist)+' m',26,164,26,'#fff');text('BOOST',675,32,12,'#8fb6de');text('+'+this.bonus,675,62,23,'#ffd882');text('← →',678,454,20,'#a9c8ea');}
}),
platformer:()=>({
 init(){this.plats=[{x:0,y:440,w:350},{x:420,y:415,w:180},{x:665,y:375,w:170},{x:900,y:420,w:195},{x:1155,y:385,w:175},{x:1395,y:345,w:190},{x:1650,y:400,w:200},{x:1910,y:360,w:170},{x:2145,y:420,w:300}];this.coins=this.plats.slice(1).flatMap(p=>[p.x+40,p.x+p.w-40].map(x=>({x,y:p.y-40,taken:false})));this.p={x:70,y:390,w:27,h:40,vy:0,ground:false};this.cam=0;this.lives=3;this.picked=0;this.safe={x:70,y:390};this.t=0;},
 key(c){if(['Space','ArrowUp','KeyW'].includes(c)&&this.p.ground){this.p.vy=-665;this.p.ground=false;tone(540);}},
 update(dt){const p=this.p;this.t+=dt;const lr=Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'));p.x=clamp(p.x+lr*295*dt,0,2420);const old=p.y+p.h;p.vy+=1550*dt;p.y+=p.vy*dt;p.ground=false;
 if(p.vy>=0)for(const a of this.plats){if(p.x+p.w>a.x+4&&p.x<a.x+a.w-4&&old<=a.y+10&&p.y+p.h>=a.y){p.y=a.y-p.h;p.vy=0;p.ground=true;this.safe={x:a.x+22,y:a.y-p.h};break;}}
 this.coins.forEach(c=>{if(!c.taken&&Math.abs(p.x+13-c.x)<27&&Math.abs(p.y+18-c.y)<28){c.taken=true;this.picked++;notify('收集星币 '+this.picked);tone(780);}});
 if(p.y>H+110){this.lives--;if(this.lives<=0){finish('闯关失败，再试一次');return;}p.x=this.safe.x;p.y=this.safe.y;p.vy=0;notify('掉落！剩余 '+this.lives+' 次机会');tone(180);}
 if(p.x>2380)finish('成功抵达星球终点！');this.cam=clamp(p.x-175,0,1660);points(this.picked*100+Math.floor(p.x/12));level('STAGE '+(Math.min(3,Math.floor(p.x/820)+1)));},
 draw(){const c=this.cam;fill(0,0,W,H,'#0c1430');for(let i=0;i<45;i++){const x=(i*113-c*.15)%830,y=(i*67)%380;fill((x+830)%830,y,2,2,'#86b5ed8c');}ctx.fillStyle='#263c75';for(let i=0;i<6;i++){const x=((i*320-c*.24)%1950+1950)%1950-200;ctx.beginPath();ctx.arc(x,430,180,Math.PI,0);ctx.fill();}ctx.save();ctx.translate(-c,0);for(const a of this.plats){fill(a.x,a.y,a.w,500-a.y,'#243351',10);fill(a.x,a.y,a.w,13,'#91dbf7',7);for(let x=a.x+15;x<a.x+a.w-10;x+=35)fill(x,a.y+23,3,9,'#456d90',2);}
 this.coins.filter(x=>!x.taken).forEach(q=>{ctx.shadowColor='#f9d271';ctx.shadowBlur=16;ctx.fillStyle='#ffd783';ctx.beginPath();ctx.arc(q.x,q.y+Math.sin(this.t*5+q.x)*4,10,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;});
 fill(2380,280,12,140,'#8cf6cd');text('★',2390,273,50,'#acffdb','center');const p=this.p;ctx.shadowColor='#83d1ff';ctx.shadowBlur=15;fill(p.x,p.y,p.w,p.h,'#78b7fd',8);ctx.shadowBlur=0;fill(p.x+5,p.y+10,17,10,'#101d38',4);ctx.restore();text('♥ '.repeat(this.lives),25,32,24,'#ff99ae');text('★ '+this.picked+' / '+this.coins.length,25,65,18,'#ffe29b');text('RUN →',665,34,14,'#92b8ed');}
}),
'tower-defense':()=>({
 init(){this.path=[{x:-30,y:238},{x:185,y:238},{x:185,y:112},{x:422,y:112},{x:422,y:360},{x:695,y:360},{x:835,y:360}];this.segs=[];this.total=0;for(let i=1;i<this.path.length;i++){const a=this.path[i-1],b=this.path[i],len=Math.hypot(b.x-a.x,b.y-a.y);this.segs.push({a,b,len,start:this.total});this.total+=len;}this.towers=[];this.enemies=[];this.wave=1;this.health=12;this.cash=180;this.kills=0;this.queue=8;this.spawnt=1;this.breaking=false;this.breaktime=0;this.bullets=[];notify('点击路径附近的空地建塔（80 能量）');},
 pos(d){const s=this.segs.find(q=>d<q.start+q.len)||this.segs[this.segs.length-1];const t=clamp((d-s.start)/s.len,0,1);return {x:s.a.x+(s.b.x-s.a.x)*t,y:s.a.y+(s.b.y-s.a.y)*t};},
 distPath(x,y){let d=999;for(const s of this.segs){const t=clamp(((x-s.a.x)*(s.b.x-s.a.x)+(y-s.a.y)*(s.b.y-s.a.y))/(s.len*s.len),0,1);d=Math.min(d,Math.hypot(x-(s.a.x+(s.b.x-s.a.x)*t),y-(s.a.y+(s.b.y-s.a.y)*t)));}return d;},
 click(x,y){const tower=this.towers.find(t=>Math.hypot(t.x-x,t.y-y)<29);if(tower){if(this.cash>=100){this.cash-=100;tower.level++;notify('防御塔升级至 LV'+tower.level);tone(770);}else notify('升级需要 100 能量');return;}if(x<35||x>765||y<38||y>465||this.distPath(x,y)<48||this.towers.some(t=>Math.hypot(t.x-x,t.y-y)<53)){notify('此处无法建塔');return;}if(this.cash<80){notify('建塔需要 80 能量');return;}this.cash-=80;this.towers.push({x,y,level:1,cool:0,flash:0});notify('部署完成 · 剩余 '+this.cash+' 能量');tone(430);},
 update(dt){if(this.breaking){this.breaktime-=dt;if(this.breaktime<=0){this.breaking=false;this.wave++;this.queue=6+this.wave*3;this.spawnt=.4;notify('第 '+this.wave+' 波敌人来袭！');}}else if(this.queue>0){this.spawnt-=dt;if(this.spawnt<=0){this.queue--;this.spawnt=Math.max(.29,.85-this.wave*.025);const hp=75+this.wave*24;this.enemies.push({d:0,hp,maxhp:hp,speed:57+Math.min(45,this.wave*3)});}}
 for(const e of this.enemies){e.d+=e.speed*dt;e.pos=this.pos(e.d);if(e.d>=this.total)e.dead=true;}
 const escapes=this.enemies.filter(e=>e.dead);this.health-=escapes.length;this.enemies=this.enemies.filter(e=>!e.dead);
 if(this.health<=0){this.health=0;finish('核心失守 · 已坚持 '+this.wave+' 波');return;}
 this.bullets=this.bullets.filter(b=>(b.ttl-=dt)>0);
 for(const t of this.towers){t.cool-=dt;t.flash=Math.max(0,t.flash-dt);if(t.cool<=0){const target=this.enemies.filter(e=>!e.dead&&Math.hypot(e.pos.x-t.x,e.pos.y-t.y)<130+t.level*13).sort((a,b)=>b.d-a.d)[0];if(target){target.hp-=29+t.level*20;t.cool=Math.max(.23,.63-t.level*.09);t.flash=.13;this.bullets.push({x:t.x,y:t.y,tx:target.pos.x,ty:target.pos.y,ttl:.1});if(target.hp<=0){target.dead=true;this.kills++;this.cash+=24+this.wave*3;tone(600);}}}}
 this.enemies=this.enemies.filter(e=>!e.dead);
 if(this.queue===0&&this.enemies.length===0&&!this.breaking){this.breaking=true;this.breaktime=3;this.cash+=35+this.wave*8;notify('第 '+this.wave+' 波已清除，奖励能量！');tone(820);}
 points(this.kills*25+this.wave*100);level('WAVE '+this.wave);},
 draw(){fill(0,0,W,H,'#0b182b');for(let x=0;x<W;x+=32)for(let y=0;y<H;y+=32){fill(x,y,1,1,'#41607b40');}
 ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();this.path.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.lineWidth=58;ctx.strokeStyle='#283e53';ctx.stroke();ctx.lineWidth=42;ctx.strokeStyle='#405d6c';ctx.stroke();ctx.lineWidth=3;ctx.setLineDash([9,18]);ctx.strokeStyle='#b8edff66';ctx.stroke();ctx.setLineDash([]);
 for(const t of this.towers){ctx.strokeStyle='#8af7d733';ctx.beginPath();ctx.arc(t.x,t.y,130+t.level*13,0,Math.PI*2);ctx.stroke();ctx.shadowBlur=t.flash?25:9;ctx.shadowColor='#88ffdf';fill(t.x-22,t.y-22,44,44,'#295e69',13);fill(t.x-9,t.y-9,18,18,'#86ffce',6);ctx.shadowBlur=0;text(String(t.level),t.x+17,t.y-15,11,'#d7fff5','center');}
 for(const e of this.enemies){const p=e.pos;fill(p.x-18,p.y-16,36,32,'#ef8190',10);fill(p.x-18,p.y-28,36,5,'#281f32',3);fill(p.x-18,p.y-28,36*clamp(e.hp/e.maxhp,0,1),5,'#9dffbd',3);}
 for(const b of this.bullets){ctx.strokeStyle='#b1ffe7';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.tx,b.ty);ctx.stroke();}
 fill(16,15,237,54,'#101a30de',14);text('♥ '+this.health+'    ⚡ '+this.cash+'    ⛨ '+this.towers.length,30,42,18,'#e5f6ff');text(this.breaking?'下一波 '+Math.ceil(this.breaktime)+'s':'敌方单位 '+(this.enemies.length+this.queue),620,40,15,'#bfe4f8');}
}),
match3:()=>({
 init(){this.size=8;this.n=6;this.board=[];this.selected=null;this.time=60;this.moves=0;this.chain=0;this.total=0;this.generate();},
 generate(){for(let y=0;y<8;y++){this.board[y]=[];for(let x=0;x<8;x++){let a;do{a=Math.floor(rand(0,this.n));}while((x>1&&this.board[y][x-1]===a&&this.board[y][x-2]===a)||(y>1&&this.board[y-1][x]===a&&this.board[y-2][x]===a));this.board[y][x]=a;}}if(!this.hasMove())this.generate();},
 find(){const s=new Set();for(let y=0;y<8;y++)for(let x=0;x<8;x++){const v=this.board[y][x];if(v===null)continue;if(x<6&&v===this.board[y][x+1]&&v===this.board[y][x+2]){let k=x;while(k<8&&this.board[y][k]===v)s.add(y*8+k++);}if(y<6&&v===this.board[y+1][x]&&v===this.board[y+2][x]){let k=y;while(k<8&&this.board[k][x]===v)s.add(k++*8+x);}}return s;},
 swap(a,b){const t=this.board[a.y][a.x];this.board[a.y][a.x]=this.board[b.y][b.x];this.board[b.y][b.x]=t;},
 hasMove(){for(let y=0;y<8;y++)for(let x=0;x<8;x++)for(const d of [[1,0],[0,1]]){const nx=x+d[0],ny=y+d[1];if(nx>=8||ny>=8)continue;const a={x,y},b={x:nx,y:ny};this.swap(a,b);const ok=this.find().size>0;this.swap(a,b);if(ok)return true;}return false;},
 click(px,py){const x=Math.floor((px-200)/50),y=Math.floor((py-44)/50);if(x<0||x>=8||y<0||y>=8)return;const target={x,y};if(!this.selected){this.selected=target;tone(420);return;}const a=this.selected;this.selected=null;if(a.x===x&&a.y===y)return;if(Math.abs(a.x-x)+Math.abs(a.y-y)!==1){this.selected=target;return;}this.swap(a,target);if(!this.find().size){this.swap(a,target);notify('至少连成三个才可以交换');tone(190);return;}this.moves++;this.chain=0;for(let n=0;n<25;n++){const found=this.find();if(!found.size)break;this.chain++;this.total+=found.size*15*this.chain;for(const id of found)this.board[Math.floor(id/8)][id%8]=null;for(let xx=0;xx<8;xx++){const vals=[];for(let yy=7;yy>=0;yy--)if(this.board[yy][xx]!==null)vals.push(this.board[yy][xx]);for(let yy=7;yy>=0;yy--)this.board[yy][xx]=vals[7-yy]??Math.floor(rand(0,this.n));}}if(!this.hasMove())this.generate();points(this.total);level('COMBO x'+this.chain);notify(this.chain>1?'连锁 '+this.chain+' 次！':'漂亮的消除！');tone(530+this.chain*120);},
 update(dt){this.time-=dt;if(this.time<=0){this.time=0;finish('时间到！宝石大师');}level('剩余 '+Math.ceil(this.time)+'s');},
 draw(){fill(0,0,W,H,'#120e2a');const cols=['#76d9ff','#f291c4','#f8c56d','#90efbe','#b09aff','#fa887e'];fill(190,34,420,420,'#232043',19);for(let y=0;y<8;y++)for(let x=0;x<8;x++){const bx=200+x*50,by=44+y*50;fill(bx+2,by+2,46,46,'#ffffff0b',10);const k=this.board[y][x],cx=bx+25,cy=by+25;ctx.shadowColor=cols[k];ctx.shadowBlur=11;ctx.fillStyle=cols[k];ctx.beginPath();ctx.moveTo(cx,cy-17);ctx.lineTo(cx+16,cy-5);ctx.lineTo(cx+11,cy+15);ctx.lineTo(cx-11,cy+15);ctx.lineTo(cx-16,cy-5);ctx.closePath();ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='#ffffff91';ctx.stroke();if(this.selected&&this.selected.x===x&&this.selected.y===y){ctx.strokeStyle='#fff';ctx.lineWidth=3;R(bx+2,by+2,46,46,9);ctx.stroke();ctx.lineWidth=1;}}
 text('TIME',34,75,15,'#c9b8ee');text(Math.ceil(this.time)+'s',34,122,37,'#ffffff');text('MOVES',34,210,15,'#c9b8ee');text(String(this.moves),34,245,30,'#ffffff');text('COMBO',640,75,15,'#c9b8ee');text('x'+this.chain,640,114,32,'#ffcde9');text('SCORE',638,210,15,'#c9b8ee');text(String(this.total),638,246,26,'#fff');text('交换相邻宝石',638,434,13,'#b4a6db');}
}),
'maze-runner':()=>({
 init(){this.levelNum=1;this.totalScore=0;this.totalTime=0;this.create();},
 create(){this.w=29;this.h=17;this.grid=Array.from({length:this.h},()=>Array(this.w).fill(1));this.visited=new Set();const st=[[1,1]];this.grid[1][1]=0;while(st.length){const [x,y]=st[st.length-1];const choices=[[2,0],[-2,0],[0,2],[0,-2]].filter(([dx,dy])=>x+dx>0&&y+dy>0&&x+dx<this.w-1&&y+dy<this.h-1&&this.grid[y+dy][x+dx]===1);if(!choices.length){st.pop();continue;}const [dx,dy]=choices[Math.floor(rand(0,choices.length))];this.grid[y+dy/2][x+dx/2]=0;this.grid[y+dy][x+dx]=0;st.push([x+dx,y+dy]);}this.x=1;this.y=1;this.steps=0;this.time=0;this.limit=pressure?pressure.mazeLevelLimit(this.levelNum):70;this.left=this.limit;this.visited.add('1,1');notify('找到右下角的出口 · 本关限时 '+this.limit+' 秒');},
 key(c){const dirs={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]};const d=dirs[c];if(!d)return;const nx=this.x+d[0],ny=this.y+d[1];if(!this.grid[ny]||this.grid[ny][nx]!==0){tone(180);return;}this.x=nx;this.y=ny;this.steps++;this.visited.add(nx+','+ny);if(nx===this.w-2&&ny===this.h-2){const reward=Math.max(80,Math.round(this.left*8));this.totalScore+=reward;points(this.totalScore);tone(810);if(this.levelNum===3){const g=gradeRun({success:true,moves:this.steps,par:240});finish('三关通关！迷宫大师',{moves:this.steps,rank:g.rank,lines:['最后一关剩余 '+Math.max(0,Math.round(this.left))+' 秒']});return;}this.levelNum++;this.create();level('MAZE '+this.levelNum);}},
 update(dt){this.time+=dt;this.totalTime+=dt;this.left-=dt;if(this.left<=0){this.left=0;const g=gradeRun({success:false});finish('时间耗尽 · 迷宫未突围',{fail:true,rank:g.rank,moves:this.steps,lines:['止步于第 '+this.levelNum+' / 3 关','本关限时 '+this.limit+' 秒']});}},
 draw(){fill(0,0,W,H,'#0c1428');const s=24,ox=52,oy=42;for(let y=0;y<this.h;y++)for(let x=0;x<this.w;x++){const px=ox+x*s,py=oy+y*s;if(this.grid[y][x]===1){fill(px+1,py+1,s-2,s-2,'#254268',4);fill(px+3,py+2,s-6,3,'#5c83b44d');}else fill(px,py,s,s,this.visited.has(x+','+y)?'#244d69':'#15263b');}fill(ox+(this.w-2)*s+4,oy+(this.h-2)*s+4,s-8,s-8,'#b3f9c0',6);ctx.shadowBlur=22;ctx.shadowColor='#83e9ff';ctx.beginPath();ctx.fillStyle='#78e1ff';ctx.arc(ox+this.x*s+12,oy+this.y*s+12,8,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;text('关卡 '+this.levelNum+'/3',27,22,16,'#c9e6ff');text('倒计时 '+Math.ceil(this.left)+'s',675,22,15,this.left<15?'#ffb9a6':'#c9e6ff');fill(560,38,210,6,'#1e3554',3);fill(560,38,210*clamp(this.left/this.limit,0,1),6,this.left<15?'#ff9d86':'#83e9ff',3);text('步数 '+this.steps,675,481,15,'#c9e6ff');}
}),
reversi:()=>({
 init(){this.board=Array(64).fill(0);this.board[3*8+3]=2;this.board[4*8+4]=2;this.board[3*8+4]=1;this.board[4*8+3]=1;this.turn=1;this.aiDelay=0;this.last=null;this.moveCount=0;this.updateScore();},
 dirs:[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]],
 flips(x,y,player){if(x<0||y<0||x>=8||y>=8||this.board[y*8+x])return [];const out=[];for(const [dx,dy] of this.dirs){let a=x+dx,b=y+dy,part=[];while(a>=0&&b>=0&&a<8&&b<8&&this.board[b*8+a]===3-player){part.push(b*8+a);a+=dx;b+=dy;}if(part.length&&a>=0&&b>=0&&a<8&&b<8&&this.board[b*8+a]===player)out.push(...part);}return out;},
 legal(player){const a=[];for(let y=0;y<8;y++)for(let x=0;x<8;x++){const f=this.flips(x,y,player);if(f.length)a.push({x,y,f});}return a;},
 put(m,player){this.board[m.y*8+m.x]=player;for(const i of m.f)this.board[i]=player;this.last={x:m.x,y:m.y};this.moveCount++;this.updateScore();tone(player===1?530:330);},
 updateScore(){const black=this.board.filter(v=>v===1).length,white=this.board.filter(v=>v===2).length;points(black*10);level(black+' : '+white);},
 settled(){const me=this.legal(1),ai=this.legal(2);if(!me.length&&!ai.length){const b=this.board.filter(v=>v===1).length,w=this.board.filter(v=>v===2).length;finish(b>w?'你赢了！棋盘掌控者':b===w?'平局，势均力敌':'电脑获胜，继续挑战');return true;}if(this.turn===1&&!me.length){this.turn=2;this.aiDelay=.4;notify('你无棋可下，自动跳过。');}if(this.turn===2&&!ai.length){this.turn=1;notify('电脑无棋可下，轮到你。');}return false;},
 click(px,py){if(this.turn!==1)return;const x=Math.floor((px-196)/51),y=Math.floor((py-45)/51);const f=this.flips(x,y,1);if(!f.length){notify('请点击有提示点的合法位置');return;}this.put({x,y,f},1);this.turn=2;this.aiDelay=.48;this.settled();},
 update(dt){if(this.turn!==2)return;this.aiDelay-=dt;if(this.aiDelay>0)return;const moves=this.legal(2);if(moves.length){moves.sort((a,b)=>(b.f.length+(b.x===0||b.x===7?5:0)+(b.y===0||b.y===7?5:0))-(a.f.length+(a.x===0||a.x===7?5:0)+(a.y===0||a.y===7?5:0)));this.put(moves[0],2);}this.turn=1;this.settled();},
 draw(){fill(0,0,W,H,'#0c1b2b');fill(184,33,432,432,'#132d35',18);for(let y=0;y<8;y++)for(let x=0;x<8;x++){const px=196+x*51,py=45+y*51;fill(px+1,py+1,49,49,(x+y)%2?'#2b5860':'#326774',3);const v=this.board[y*8+x];if(v){ctx.beginPath();ctx.arc(px+25.5,py+25.5,19,0,Math.PI*2);ctx.fillStyle=v===1?'#0b1426':'#e8f6f6';ctx.shadowColor=v===1?'#000':'#a3e7da';ctx.shadowBlur=11;ctx.fill();ctx.shadowBlur=0;}else if(this.turn===1&&this.flips(x,y,1).length){ctx.beginPath();ctx.arc(px+25,py+25,5,0,Math.PI*2);ctx.fillStyle='#b6ffe598';ctx.fill();}if(this.last&&this.last.x===x&&this.last.y===y){ctx.strokeStyle='#f5da84';ctx.lineWidth=2;ctx.strokeRect(px+5,py+5,41,41);ctx.lineWidth=1;}}
 text('你 / 黑棋',24,60,19,'#c4fff2');text('电脑 / 白棋',649,60,17,'#dffcff');text(this.turn===1?'你的回合':'电脑思考…',647,438,15,'#a7e7da');}
}),
sokoban:()=>({
 init(){const pack=window.ORBIT_CONTENT&&window.ORBIT_CONTENT.sokoban;const cfg=pack&&pack.modes[this.mode]||null;const list=pack?(cfg?pack.levels.slice(cfg.from,cfg.to):pack.levels):[];this.pack=pack;this.margin=(pressure&&pressure.pressureFor('sokoban')||{}).levelMargin||20;this.levels=list.slice().sort(()=>Math.random()-.5);this.stage=0;this.totalMoves=0;this.undos=0;this.elapsed=0;this.spent=0;this.load();},
 load(){const rows=this.levels[this.stage];this.w=rows[0].length;this.h=rows.length;this.walls=new Set();this.goals=new Set();this.boxes=new Set();this.history=[];this.moves=0;this.spent=0;for(let y=0;y<this.h;y++)for(let x=0;x<this.w;x++){const s=rows[y][x],key=y*this.w+x;if(s==='#')this.walls.add(key);if(s==='.'||s==='*')this.goals.add(key);if(s==='$'||s==='*')this.boxes.add(key);if(s==='@'||s==='+')this.p={x,y};}const solved=this.pack&&this.pack.stepLimit?this.pack.stepLimit(rows,this.margin):{optimal:0,limit:Infinity,path:null};this.optimal=solved.optimal;this.limit=solved.limit;notify('关卡 '+(this.stage+1)+'/'+this.levels.length+'：最优 '+this.optimal+' 步，上限 '+this.limit+' 步');level('LEVEL '+(this.stage+1)+'/'+this.levels.length);},
 settle(success,title){const par=this.levels.reduce((n,rows)=>{const s=this.pack&&this.pack.solve?this.pack.solve(rows):null;return n+(s&&Number.isFinite(s.optimal)?s.optimal:0);},0);const g=gradeRun(success?{success:true,time:this.elapsed,limit:0,moves:this.totalMoves,par:par||this.totalMoves}:{success:false});finish(title,{fail:!success,rank:g.rank,moves:this.totalMoves,lines:['撤销 '+this.undos+' 次','用时 '+Math.round(this.elapsed)+' 秒','本关步数 '+this.spent+' / 上限 '+this.limit,'关卡 '+(this.stage+1)+' / '+this.levels.length]});},
 key(c){if(c==='KeyZ'){const h=this.history.pop();if(h){this.p=h.p;this.boxes=h.boxes;this.moves--;this.totalMoves=Math.max(0,this.totalMoves-1);this.undos++;notify('已撤销一步 · 本关累计撤销 '+this.undos+' 次');}return;}const d={ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0],ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1]}[c];if(!d)return;const nx=this.p.x+d[0],ny=this.p.y+d[1],id=ny*this.w+nx;if(this.walls.has(id))return;const next=new Set(this.boxes);if(next.has(id)){const tx=nx+d[0],ty=ny+d[1],tid=ty*this.w+tx;if(this.walls.has(tid)||next.has(tid))return;next.delete(id);next.add(tid);tone(470);}
 this.history.push({p:{...this.p},boxes:new Set(this.boxes)});this.boxes=next;this.p={x:nx,y:ny};this.moves++;this.totalMoves++;this.spent=(this.spent||0)+1;points(Math.max(0,(this.stage+1)*450-this.totalMoves*3));if([...this.goals].every(k=>this.boxes.has(k))){tone(850);if(this.stage===this.levels.length-1){points(Math.max(100,1500-this.totalMoves*6));this.settle(true,'所有星箱归位！');return;}this.stage++;this.load();return;}if(Number.isFinite(this.limit)&&this.spent>this.limit)this.settle(false,'步数超出上限 · 星箱计划失败');},
 update(dt){this.elapsed+=dt;},
 draw(){fill(0,0,W,H,'#121626');const cell=Math.min(48,Math.floor(690/this.w),Math.floor(420/this.h)),ox=(W-this.w*cell)/2,oy=(H-this.h*cell)/2,r=Math.round(cell*.5);for(let y=0;y<this.h;y++)for(let x=0;x<this.w;x++){const key=y*this.w+x,px=ox+x*cell,py=oy+y*cell;fill(px+1,py+1,cell-2,cell-2,this.walls.has(key)?'#304362':'#1a2741',6);if(this.walls.has(key)){fill(px+5,py+4,cell-10,7,'#5f779b',3);}else{if(this.goals.has(key)){ctx.beginPath();ctx.arc(px+cell/2,py+cell/2,Math.round(cell*.25),0,2*Math.PI);ctx.strokeStyle='#a4ffd9';ctx.lineWidth=4;ctx.stroke();ctx.lineWidth=1;}if(this.boxes.has(key)){ctx.shadowColor='#e3bb80';ctx.shadowBlur=12;fill(px+cell*.14,py+cell*.14,cell*.72,cell*.72,'#d7a76d',8);ctx.shadowBlur=0;fill(px+cell*.34,py+cell*.34,cell*.32,cell*.32,'#714f33',3);}}}
 const px=ox+this.p.x*cell,py=oy+this.p.y*cell;ctx.fillStyle='#76e9ff';ctx.shadowColor='#76e9ff';ctx.shadowBlur=18;ctx.beginPath();ctx.arc(px+cell/2,py+cell/2,r*.65,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;text('关卡 '+(this.stage+1)+'/'+this.levels.length,27,35,16,'#cadbee');text('步数 '+this.totalMoves+' / '+(Number.isFinite(this.limit)?this.limit:'∞'),120,35,16,this.spent>this.limit-5?'#ffb8c9':'#cadbee');text('撤销 '+this.undos,320,35,15,'#cfe4ff');text('用时 '+Math.round(this.elapsed)+'s',430,35,15,'#cfe4ff');text('Z = 撤销',662,35,15,'#cfe4ff');}
}),
'snake-ladder':()=>({
 snakes:{16:6,47:26,49:11,56:53,62:19,64:60,87:24,93:73,95:75,98:78},
 ladders:{1:38,4:14,9:31,21:42,28:84,36:44,51:67,71:91,80:100},
 init(){this.you=0;this.bot=0;this.turn=1;this.dice=0;this.steps=0;this.timer=0;this.last='点击棋盘或按空格掷骰';},
 key(c){if(c==='Space'||c==='ArrowUp')this.roll();},
 click(){this.roll();},
 roll(){if(this.turn!==1)return;this.dice=Math.floor(rand(1,7));this.you=Math.min(100,this.you+this.dice);this.you=this.snakes[this.you]||this.ladders[this.you]||this.you;this.steps++;points(this.you*10);level(this.you+' / 100');this.last='你掷出 '+this.dice+' 点';notify(this.last);tone(470);if(this.you>=100){finish('你赢了蛇梯棋！');return;}this.turn=2;this.timer=.8;},
 update(dt){if(this.turn!==2)return;this.timer-=dt;if(this.timer>0)return;this.dice=Math.floor(rand(1,7));this.bot=Math.min(100,this.bot+this.dice);this.bot=this.snakes[this.bot]||this.ladders[this.bot]||this.bot;this.last='电脑掷出 '+this.dice+' 点';notify(this.last);if(this.bot>=100){finish('电脑先到终点，再战一次');return;}this.turn=1;},
 pos(n){if(n<=0)return{x:100,y:460};const row=Math.floor((n-1)/10),within=(n-1)%10,col=row%2===0?within:9-within;return{x:185+col*44+22,y:42+(9-row)*44+22};},
 draw(){fill(0,0,W,H,'#101d2c');for(let n=1;n<=100;n++){const q=this.pos(n);fill(q.x-22,q.y-22,43,43,(Math.floor((n-1)/10)+n)%2?'#304b66':'#3c5674',4);text(String(n),q.x-14,q.y-10,11,'#b7cde1');if(this.snakes[n])text('↓',q.x,q.y+7,19,'#fc9cb0','center');if(this.ladders[n])text('↑',q.x,q.y+7,19,'#99f1bb','center');}for(const [n,c] of [[this.you,'#72e6ff'],[this.bot,'#ffafbb']]){const p=this.pos(n);ctx.beginPath();ctx.arc(p.x+(c==='#72e6ff'?-8:9),p.y+7,11,0,2*Math.PI);ctx.fillStyle=c;ctx.shadowColor=c;ctx.shadowBlur=14;ctx.fill();ctx.shadowBlur=0;}text('你',31,60,17,'#72e6ff');text(String(this.you),31,90,32,'#fff');text('电脑',655,60,17,'#ffb8c8');text(String(this.bot),655,90,32,'#fff');text('骰子',650,350,16,'#9cb9d8');text(this.dice?'⚄ '+this.dice:'—',650,395,24,'#fff');text(this.turn===1?'轮到你':'电脑回合',637,453,15,'#bfefff');}
}),
nonogram:()=>({
 init(){const pack=window.ORBIT_CONTENT&&window.ORBIT_CONTENT.nonogram;const cfg=pack&&pack.modes[this.mode]||null;const all=pack?pack.puzzles:[];const shuffle=a=>a.slice().sort(()=>Math.random()-.5);let queue;if(cfg&&cfg.size)queue=shuffle(all.filter(p=>p.size===cfg.size)).slice(0,cfg.count);else if(cfg)queue=[...shuffle(all.filter(p=>p.size===7)).slice(0,2),...shuffle(all.filter(p=>p.size===10)).slice(0,2)];else queue=shuffle(all).slice(0,3);this.queue=queue;this.stage=0;this.total=0;this.elapsed=0;this.totalClicks=0;this.mistakes=0;const budget=pressure&&pressure.pressureFor('nonogram')||{};this.maxMistakes=(cfg&&cfg.mistakes)||budget.mistakes||5;this.par=queue.reduce((n,p)=>n+p.grid.join('').split('').filter(c=>c==='1').length,0);this.reveal=false;this.load();},
 load(){const p=this.queue[this.stage];this.n=p.size;this.name=p.name;this.solution=p.grid.map(s=>s.split('').map(Number));this.mark=Array.from({length:this.n},()=>Array(this.n).fill(false));this.clicks=0;this.reveal=false;const area=371;this.cell=Math.floor(area/this.n);this.ox=232+(area-this.cell*this.n)/2;this.oy=76+(area-this.cell*this.n)/2;level('PUZZLE '+(this.stage+1)+'/'+this.queue.length);notify('观察边上的数字，补全 '+this.name+' 像素图案；错误填色上限 '+this.maxMistakes+' 次。');},
 settle(success,title){const g=gradeRun(success?{success:true,time:this.elapsed,limit:0,moves:this.totalClicks,par:this.par,mistakes:this.mistakes,maxMistakes:this.maxMistakes}:{success:false});const correct=this.mark.reduce((n,row,y)=>n+row.filter((v,x)=>v&&this.solution[y][x]===1).length,0);const need=this.solution.flat().filter(Boolean).length;finish(title,{fail:!success,rank:g.rank,lines:['图案 '+this.name,'已填正确 '+correct+' / '+need+' 格','错误 '+this.mistakes+' / '+this.maxMistakes+' 次','用时 '+Math.round(this.elapsed)+' 秒']});},
 hints(arr){const runs=[];let n=0;for(const x of arr){if(x)n++;else if(n){runs.push(n);n=0;}}if(n)runs.push(n);return runs.join(' ')||'0';},
 click(px,py){const x=Math.floor((px-this.ox)/this.cell),y=Math.floor((py-this.oy)/this.cell);if(x<0||y<0||x>=this.n||y>=this.n)return;const was=this.mark[y][x];this.mark[y][x]=!was;this.clicks++;this.totalClicks++;if(!was&&this.solution[y][x]===0){this.mistakes++;tone(150);notify('错误填色 '+this.mistakes+' / '+this.maxMistakes);if(this.mistakes>=this.maxMistakes){this.reveal=true;this.settle(false,'错误已达上限 · 数织结束');return;}}else if(was&&this.solution[y][x]===0){notify('已取消一个错误填色');}if(this.mark.every((row,i)=>row.every((v,j)=>Number(v)===this.solution[i][j]))){this.total+=Math.max(80,500-this.clicks*5);points(this.total);tone(900);if(this.stage===this.queue.length-1){this.settle(true,'全部 '+this.queue.length+' 张数织完成！');return;}this.stage++;this.load();}else{points(this.total);}},
 update(dt){this.elapsed+=dt;},
 draw(){fill(0,0,W,H,'#0c1629');fill(232,72,371,371,'#1b304d',16);const c=this.cell,ox=this.ox,oy=this.oy,n=this.n;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const px=ox+x*c,py=oy+y*c,sol=this.solution[y][x]===1,filled=this.mark[y][x];let bg=filled?'#84c9ff':'#263957';if(this.reveal){if(filled&&!sol)bg='#b64b65';else if(!filled&&sol)bg='#e7c06a';}fill(px+1,py+1,c-2,c-2,bg,5);if(filled||(this.reveal&&sol))text('✦',px+c/2,py+c/2,Math.max(12,c*.42),this.reveal?'#4a2b16':'#0c3155','center');}
 const hintSize=Math.max(10,Math.min(15,Math.round(c*.34)));
 for(let i=0;i<n;i++){text(this.hints(this.solution[i]),ox-15,oy+i*c+c/2,hintSize,'#b0d6f8','right');const col=this.solution.map(r=>r[i]);text(this.hints(col),ox+i*c+c/2,oy-17,hintSize,'#b0d6f8','center');}
 text('画 '+(this.stage+1)+' / '+this.queue.length+' · '+n+'×'+n,26,45,21,'#c9e7ff');text(this.name,26,85,16,'#a4c3e8');text('已填 '+this.mark.flat().filter(Boolean).length+' 格',26,112,14,'#a4c3e8');text('错误 '+this.mistakes+' / '+this.maxMistakes,26,138,14,this.mistakes?'#ffb8c9':'#a4c3e8');if(this.reveal)text('答案已高亮',26,164,14,'#ffe29a');else{text('数字代表连续色块',612,86,13,'#a5c7e8');text('点击填充 / 取消',612,117,13,'#a5c7e8');text('用时 '+Math.round(this.elapsed)+' 秒',612,148,13,'#a5c7e8');}}
}),
'math-game':()=>({
 init(){this.time=75;this.round=0;this.combo=0;this.correct=0;this.total=0;this.flash=0;this.create();},
 create(){const rank=1+Math.floor(this.round/5),op=Math.floor(rand(0,4));let a,b,answer,symbol;if(op===0){a=Math.floor(rand(4,15*rank));b=Math.floor(rand(4,15*rank));answer=a+b;symbol='+';}else if(op===1){a=Math.floor(rand(10,22*rank));b=Math.floor(rand(3,a));answer=a-b;symbol='−';}else if(op===2){a=Math.floor(rand(2,5+rank*3));b=Math.floor(rand(2,10));answer=a*b;symbol='×';}else{b=Math.floor(rand(2,10));answer=Math.floor(rand(2,8+rank*2));a=b*answer;symbol='÷';}
 this.question=a+' '+symbol+' '+b+' = ?';this.answer=answer;const set=new Set([answer]);while(set.size<4){const diff=Math.floor(rand(-15-rank*3,16+rank*3));if(diff&&answer+diff>=0)set.add(answer+diff);}this.options=[...set].sort(()=>Math.random()-.5);},
 answerAt(n){if(n<0||n>=4)return;this.round++;if(this.options[n]===this.answer){this.combo++;this.correct++;this.total+=100+Math.min(10,this.combo)*20;this.flash=1;notify('正确！连对 '+this.combo+' 次');tone(750);}else{this.combo=0;this.total=Math.max(0,this.total-25);this.flash=-1;notify('答错了！正确答案是 '+this.answer);tone(180);}points(this.total);level('第 '+(this.round+1)+' 题');if(this.round>=24){finish('极速心算挑战完成！');return;}this.create();},
 key(c){const m={Digit1:0,Digit2:1,Digit3:2,Digit4:3};if(c in m)this.answerAt(m[c]);},
 click(x,y){for(let i=0;i<4;i++){const px=155+(i%2)*255,py=265+Math.floor(i/2)*92;if(x>=px&&x<px+230&&y>=py&&y<py+74){this.answerAt(i);return;}}},
 update(dt){this.time-=dt;this.flash*=Math.max(0,1-dt*3);if(this.time<=0){this.time=0;finish('时间到！心算挑战结束');}},
 draw(){fill(0,0,W,H,'#161427');const bar=clamp(this.time/75,0,1);fill(135,46,530,12,'#334261',6);fill(135,46,530*bar,12,'#9fe7c3',6);text('TIME '+Math.ceil(this.time)+'s',400,26,17,'#d5edfc','center');text('QUESTION '+(this.round+1)+' / 24',400,110,13,'#9eb6d9','center');text(this.question,400,188,55,'#fff','center');for(let i=0;i<4;i++){const x=155+(i%2)*255,y=265+Math.floor(i/2)*92;fill(x,y,230,74,'#293653',14);fill(x+9,y+12,28,28,'#587aa4',8);text(String(i+1),x+23,y+27,17,'#ebf7ff','center');text(String(this.options[i]),x+123,y+37,27,'#fff','center');}text('连击 '+this.combo,30,465,20,'#bce9ff');text('正确 '+this.correct,670,465,19,'#bce9ff');}
})
};
if(window.ORBIT_EXTRA)Object.assign(engines,window.ORBIT_EXTRA({ctx,fill,text,points,level,finish,notify,tone,clamp,rand}));
if(window.ORBIT_MORE)Object.assign(engines,window.ORBIT_MORE({ctx,fill,text,points,level,finish,notify,tone,clamp,rand}));
if(window.ORBIT_FINAL)Object.assign(engines,window.ORBIT_FINAL({ctx,fill,text,points,level,finish,notify,tone,clamp,rand}));
if(window.ORBIT_DUEL)Object.assign(engines,window.ORBIT_DUEL({ctx,fill,text,points,level,finish,notify,tone,clamp,rand,keys}));
if(window.ORBIT_SURVIVOR)Object.assign(engines,window.ORBIT_SURVIVOR({ctx,fill,text,points,level,finish,notify,tone,clamp,rand,keys}));
if(window.ORBIT_COMPLETION)Object.assign(engines,window.ORBIT_COMPLETION({ctx,fill,text,points,level,finish,notify,tone,clamp,rand}));
if(window.ORBIT_CORTEX)Object.assign(engines,window.ORBIT_CORTEX({ctx,fill,text,points,level,finish,notify,tone,clamp,rand,keys}));
if(window.ORBIT_KINETIC)Object.assign(engines,window.ORBIT_KINETIC({ctx,fill,text,points,level,finish,notify,tone,clamp,rand,keys}));
if(window.ORBIT_STRATEGY)Object.assign(engines,window.ORBIT_STRATEGY({ctx,fill,text,points,level,finish,notify,tone,clamp,rand,keys}));
if(window.ORBIT_FLAGSHIP)Object.assign(engines,window.ORBIT_FLAGSHIP({ctx,fill,text,points,level,finish,notify,tone,clamp,rand,keys}));
engine=engines[MODE]();if(selectedMode)engine.mode=selectedMode;engine.init();renderControls();engine.draw();autoFitBoard();
requestAnimationFrame(frame);
})();
