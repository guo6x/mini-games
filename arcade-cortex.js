/* ORBIT ARCADE / Cortex Pack: real puzzle rules, deterministic input contracts, self-contained assets. */
(()=>{'use strict';
window.ORBIT_CORTEX_META={
 '2048':{name:'2048 · 光谱矩阵',sub:'合并能量 · 规划空间 · 目标 2048',instruction:'方向键或滑动控制全部方块，同数字合并，每回合产生新块。无法移动时结束。',hint:'保持大数字靠近一个角，并保留可腾挪的空格。',accent:'#ffdb9a'},
 'card-memory':{name:'星图记忆',sub:'16 张卡牌 · 8 组匹配 · 步数挑战',instruction:'翻开两张卡牌寻找相同符号，错误匹配会短暂展示再翻回；全部配对完成。',hint:'记住错过的两张牌所在位置，连续配对获得奖励。',accent:'#b6a2ff'},
 'memory-game':{name:'记忆超频',sub:'20 张卡 · 10 组匹配 · 限时',instruction:'翻开两张卡片并记住位置，配对成功会锁定；在倒计时结束前消除所有卡片。',hint:'相邻区域逐步排查，比随机点击更有效。',accent:'#86e9fa'},
 'color-match':{name:'色彩干扰实验',sub:'斯特鲁普挑战 · 读颜色而非汉字',instruction:'看大字显示的墨水颜色，选择对应颜色名称，而不是阅读字面含义。持续 40 秒。',hint:'快速盯住字形的颜色；连对会提升倍率。',accent:'#ffd383'},
 'connect-dots':{name:'星际连线',sub:'依次连接序号 · 清晰路径 · 三轮挑战',instruction:'从 1 开始依次点击发光节点连接星际路线。点击错误节点扣时间，通关开启下一张星图。',hint:'先扫视路线再点击，留意较远的编号。',accent:'#9cdefb'},
 hangman:{name:'解码单词',sub:'60 个英文词 · 三档词长 · 八次失误机会',instruction:'使用键盘 A–Z，或点击字母选择区。猜对显示对应位置，猜错失去一次尝试。开局可选择短词、中词或长词三档词库。',hint:'从 E、A、O、I 等常见元音开始。',accent:'#b9ffc8'},
 minesweeper:{name:'深空扫雷',sub:'9×9 方格 · 10 颗地雷 · 推理求生',instruction:'点击格子揭开，首次点击一定安全；点击右侧“旗帜模式”按钮或按空格切换标记，找出全部安全格。',hint:'数字表示周围八格中地雷的数量。',accent:'#8cdaff'},
 'number-memory':{name:'数字闪忆',sub:'闪现记忆 · 序列还原 · 十轮挑战',instruction:'观察数字短暂出现，然后选择正确的数字序列。回答正确会增加长度、缩短观察时间。',hint:'尝试按 2–3 位分组记忆，而非逐位背诵。',accent:'#ffdb9a'},
 puzzle:{name:'九宫数字迷阵',sub:'3×3 滑块 · 20 次随机打乱 · 3 分钟限时',instruction:'点击与空白格相邻的数字使它移动，恢复 1–8 的正确顺序。整局限时 3 分钟，超时即失败。',hint:'先处理顶部一行，再处理最后两行。',accent:'#97eaff'},
 'sliding-puzzle':{name:'15 数码挑战',sub:'4×4 滑块 · 真实可解 · 5 分钟限时',instruction:'点击空白格上下左右相邻的方块，目标是从 1 排列到 15，空格位于右下角。整局限时 5 分钟，超时即失败。',hint:'从左上角开始逐行归位，避免打乱已经完成的部分。',accent:'#b9b2ff'},
 'spot-difference':{name:'星图找不同',sub:'双画面对比 · 12 幅手工星景 · 每档 4 幅',instruction:'比较左右两侧场景，点击任意一侧不同的位置；每幅固定 5 处差异，差异来自颜色、旋转或形状。停泊、轨道、深空三档各有 4 幅手工星景。',hint:'从形状、亮度、位置和多出的物体找线索。',accent:'#ffbdd7'},
 sudoku:{name:'经典数独 · 逻辑九宫',sub:'9×9 完整数独 · 5 次错误上限 · 3 次提示',instruction:'点击方格选中，用数字键 1–9 或画面下方数字键盘填数；按 Delete 清空，按 H 或点“提示”可填入一个正确数字（共 3 次）。错误满 5 次本局结束，填满且满足数独规则通关。',hint:'优先寻找缺数最少的行、列和九宫格，把提示留在真正卡住时。',accent:'#a7fad6'}
};
window.ORBIT_CORTEX=api=>{
 const C=window.ORBIT_CLASSICS;
 const P=window.ORBIT_PRESSURE||null;
 const grade=(o)=>P?P.gradeRun(o):{rank:'',score:0};
 const {ctx,fill,text,points,level,finish,notify,tone,clamp,rand}=api;
 const R=(x,y,w,h,c,r=9)=>fill(x,y,w,h,c,r);
 const T=(s,x,y,size=20,c='#eaf8ff')=>text(String(s),x,y,size,c,'center');
 const hit=(x,y,l,t,w,h)=>x>=l&&y>=t&&x<l+w&&y<t+h;
 const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rand(0,i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
 const spark=(x,y,r,c)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();};
 const backdrop=(label,sub='')=>{fill(0,0,800,500,'#111d34');for(let i=0;i<45;i++){const x=(i*157+47)%800,y=(i*83+27)%500;spark(x,y,i%4===0?2:1,'#79a7d64b');}text(label,34,34,23,'#e6f6ff');if(sub)text(sub,34,65,14,'#92b9d6');};
 const tile=(x,y,w,h,s,c='#24405e',sel=false)=>{R(x,y,w,h,c,10);if(sel){ctx.strokeStyle='#72f7d7';ctx.lineWidth=3;ctx.strokeRect(x+2,y+2,w-4,h-4);ctx.lineWidth=1;}if(s!==undefined)T(s,x+w/2,y+h/2,Math.min(30,w*.43));};
 const pairFactory=(count,secs)=>{
  const glyphs=['✦','◆','☄','♠','☀','◈','❖','✿','⬡','☾','★','♣'];
  return ()=>({
   init(){this.total=0;this.moves=0;this.streak=0;this.time=secs;this.hold=0;this.open=[];this.shroud=0;this.nextShroud=secs?25:0;const data=shuffle(Array.from({length:count*2},(_,i)=>glyphs[i%count]));this.cards=data.map(v=>({v,done:false}));level('PAIRS 0 / '+count);notify(secs?'限时模式：每 25 秒星尘遮蔽 1.5 秒，记住卡面位置。':'步数模式：不计时，用更少翻牌完成配对。');},
   click(x,y){if(this.hold||this.shroud>0||this.open.length>=2||this.cards.every(c=>c.done))return;const cols=5,rows=Math.ceil(count*2/cols),w=116,h=Math.min(80,345/rows),sx=99,sy=96,gx=10,gy=10;const col=Math.floor((x-sx)/(w+gx)),row=Math.floor((y-sy)/(h+gy)),i=row*cols+col;if(col<0||row<0||col>=cols||i>=this.cards.length||!hit(x,y,sx+col*(w+gx),sy+row*(h+gy),w,h))return;const card=this.cards[i];if(card.done||this.open.includes(i))return;this.open.push(i);if(this.open.length===2){this.moves++;const [a,b]=this.open;if(this.cards[a].v===this.cards[b].v){this.cards[a].done=this.cards[b].done=true;this.streak++;this.total+=120+this.streak*20;this.open=[];points(this.total);tone(780);const matches=this.cards.filter(c=>c.done).length/2;level('PAIRS '+matches+' / '+count);if(matches===count)finish('星图完全复原 · '+this.moves+' 次尝试');}else{this.streak=0;this.hold=.85;tone(210);}}},
   update(dt){if(secs){this.time-=dt;if(this.time<=0)finish('倒计时结束 · 已得 '+this.total+' 分');this.shroud=Math.max(0,this.shroud-dt);this.nextShroud-=dt;if(this.nextShroud<=0){this.nextShroud=25;this.shroud=1.5;this.open=[];notify('星尘遮蔽！记住刚才的卡面位置。');tone(220);}}if(this.hold){this.hold-=dt;if(this.hold<=0){this.hold=0;this.open=[];}}},
   draw(){backdrop(count===8?'星图记忆':'记忆超频',secs?'剩余 '+Math.ceil(Math.max(0,this.time))+' 秒 · 每 25 秒星尘遮蔽':'没有时间压力，尽量减少翻牌');const cols=5,rows=Math.ceil(count*2/cols),w=116,h=Math.min(80,345/rows),sx=99,sy=96,gx=10,gy=10;for(let i=0;i<this.cards.length;i++){const c=this.cards[i],x=sx+(i%cols)*(w+gx),y=sy+Math.floor(i/cols)*(h+gy),open=c.done||(this.open.includes(i)&&this.shroud<=0);tile(x,y,w,h,open?c.v:'✳',c.done?'#236b62':open?'#425b89':'#203656',open&&!c.done);}if(this.shroud>0)text('星尘遮蔽 '+this.shroud.toFixed(1)+'s',400,72,20,'#ffcf9a','center');text('尝试 '+this.moves+'   连击 '+this.streak,34,472,17,'#b7d9fa');}
  });
 };
 const sliding=(n)=>()=>({
  init(){this.n=n;this.a=Array.from({length:n*n},(_,i)=>(i+1)%(n*n));this.empty=n*n-1;this.moves=0;this.elapsed=0;const budget=P&&P.pressureFor(n===3?'puzzle':'sliding-puzzle')||{};this.limit=budget.time||(n===3?180:300);this.left=this.limit;this.par=budget.parMoves||0;let prev=-1;for(let i=0;i<(n===3?35:115);i++){let opts=this.neighbors(this.empty).filter(x=>x!==prev);if(!opts.length)opts=this.neighbors(this.empty);const pick=opts[Math.floor(rand(0,opts.length))];prev=this.empty;this.a[this.empty]=this.a[pick];this.a[pick]=0;this.empty=pick;}level('MOVES 0');notify('每个打乱状态都由合法移动生成，保证可以解开；限时 '+Math.round(this.limit/60)+' 分钟。');},
  neighbors(i){const x=i%this.n,y=Math.floor(i/this.n),out=[];if(x>0)out.push(i-1);if(x<this.n-1)out.push(i+1);if(y>0)out.push(i-this.n);if(y<this.n-1)out.push(i+this.n);return out;},
  move(i){if(!this.neighbors(this.empty).includes(i))return;this.a[this.empty]=this.a[i];this.a[i]=0;this.empty=i;this.moves++;points(Math.max(0,3000-this.moves*12));level('MOVES '+this.moves);tone(440);if(this.a.every((v,j)=>v===(j+1)%(this.n*this.n))){const g=grade({success:true,time:this.elapsed,limit:this.limit,moves:this.moves,par:this.par});finish('解谜成功 · '+this.moves+' 步',{moves:this.moves,rank:g.rank,lines:['剩余 '+Math.max(0,Math.round(this.left))+' 秒']});}},
  click(x,y){const size=this.n===3?104:84,g=9,sx=(800-(size+g)*this.n+g)/2,sy=88;if(!hit(x,y,sx,sy,(size+g)*this.n,(size+g)*this.n))return;const col=Math.floor((x-sx)/(size+g)),row=Math.floor((y-sy)/(size+g));if(col<this.n&&row<this.n)this.move(row*this.n+col);},
  key(code){const row=Math.floor(this.empty/this.n),col=this.empty%this.n;const m={ArrowLeft:col<this.n-1?this.empty+1:-1,ArrowRight:col>0?this.empty-1:-1,ArrowUp:row<this.n-1?this.empty+this.n:-1,ArrowDown:row>0?this.empty-this.n:-1};if(m[code]>=0)this.move(m[code]);},
  update(dt){this.elapsed+=dt;this.left-=dt;if(this.left<=0){this.left=0;const g=grade({success:false});finish('时间到 · 滑块未复原',{fail:true,rank:g.rank,moves:this.moves,lines:['已移动 '+this.moves+' 步']});}},
  draw(){backdrop(this.n===3?'九宫数字迷阵':'15 数码挑战','完成从 1 到 '+(this.n*this.n-1)+' 的排列 · '+Math.floor(this.elapsed)+' 秒 · 剩余 '+Math.max(0,Math.ceil(this.left))+' 秒');const size=this.n===3?104:84,g=9,sx=(800-(size+g)*this.n+g)/2,sy=88;for(let i=0;i<this.a.length;i++){const v=this.a[i],x=sx+(i%this.n)*(size+g),y=sy+Math.floor(i/this.n)*(size+g);tile(x,y,size,size,v||'',v===0?'#111f35':v===i+1?'#235c5d':'#29446b');}text('只可移动邻接空格的方块 · 支持方向键',190,461,16,'#b2dded');}
 });
 return {
 '2048':()=>({
  init(){this.size=this.mode==='5x5'?5:4;this.target=this.size===5?4096:2048;this.state=C.new2048(this.size);this.rng=C.makeRng((Date.now()>>>0)^this.size);C.spawn2048(this.state,this.rng);C.spawn2048(this.state,this.rng);level('MAX 0 / '+this.target);notify((this.size===5?'5×5':'4×4')+' · 合成 '+this.target+' 获胜，空格用尽即失败。');},
  key(c){const dirs={ArrowLeft:'left',ArrowUp:'up',ArrowRight:'right',ArrowDown:'down',KeyA:'left',KeyW:'up',KeyD:'right',KeyS:'down'};const dir=dirs[c];if(!dir)return;const r=C.move2048(this.state,dir);if(!r.moved){if(!C.canMove2048(this.state))finish('空间已锁定',{lines:['模式 '+this.size+'×'+this.size,'最大方块 '+C.maxTile2048(this.state)]});return;}C.spawn2048(this.state,this.rng);points(this.state.score);level('MAX '+C.maxTile2048(this.state)+' / '+this.target);tone(r.gain?620:450);if(C.hasTarget2048(this.state,this.target)){finish('达成 '+this.target+'！',{lines:['模式 '+this.size+'×'+this.size,'最大方块 '+C.maxTile2048(this.state)]});return;}if(!C.canMove2048(this.state))finish('空间已锁定',{lines:['模式 '+this.size+'×'+this.size,'最大方块 '+C.maxTile2048(this.state)]});},
  click(){},
  update(){},
  draw(){const colors={0:'#1b304b',2:'#2a5865',4:'#376c76',8:'#5d657c',16:'#987c6b',32:'#b36d62',64:'#c65e66',128:'#bb7c48',256:'#b9984c',512:'#9d8ada',1024:'#c58bca',2048:'#edca5a',4096:'#f4e07e'};backdrop('2048 · 光谱矩阵',this.size+'×'+this.size+' · 目标 '+this.target+' · 每步都会生成新方块');const size=this.size,gap=9,area=this.size===5?440:424,cell=(area-gap*(size-1))/size,sx=(800-area)/2,sy=104;for(let i=0;i<size*size;i++){const x=sx+(i%size)*(cell+gap),y=sy+Math.floor(i/size)*(cell+gap),v=this.state.grid[i];tile(x,y,cell,cell,v||'',colors[v]||'#e3c1ff');}text('方向键 / 滑动移动 · 合并相同数字',230,475,17,'#bcdced');}
 }),
 'card-memory':pairFactory(8,0),'memory-game':pairFactory(10,95),
 'color-match':()=>({
  colors:[['红','#fd7c8c'],['蓝','#78bffe'],['绿','#86edc2'],['黄','#f8d76f'],['紫','#c7a5ff'],['橙','#ffc18d']],
  init(){this.time=40;this.total=0;this.combo=0;this.question();notify('选“墨水颜色”，不是字面意思。');},
  question(){this.ink=Math.floor(rand(0,6));this.word=Math.floor(rand(0,6));this.opts=shuffle(Array.from({length:6},(_,i)=>i)).slice(0,4);if(!this.opts.includes(this.ink))this.opts[Math.floor(rand(0,4))]=this.ink;shuffle(this.opts);},
  answer(i){if(this.opts[i]===this.ink){this.combo++;this.total+=50+this.combo*10;points(this.total);tone(650);}else{this.combo=0;this.time=Math.max(0,this.time-2);tone(170);notify('这是“'+this.colors[this.ink][0]+'”，不要被文字骗了。');}this.question();},
  click(x,y){for(let i=0;i<4;i++){const px=155+i%2*255,py=284+Math.floor(i/2)*83;if(hit(x,y,px,py,235,67)){this.answer(i);return;}}},
  key(k){const v={Digit1:0,Digit2:1,Digit3:2,Digit4:3};if(k in v)this.answer(v[k]);},
  update(dt){this.time-=dt;if(this.time<=0)finish('颜色实验结束 · '+this.total+' 分');},
  draw(){backdrop('色彩干扰实验','选择文字显示的【颜色】，忽略文字本身');fill(138,76,520,9,'#253b57',6);fill(138,76,520*clamp(this.time/40,0,1),9,'#77edcb',6);T(this.colors[this.word][0]+'色',400,187,96,this.colors[this.ink][1]);for(let i=0;i<4;i++){const x=155+i%2*255,y=284+Math.floor(i/2)*83;tile(x,y,235,67,(i+1)+' · '+this.colors[this.opts[i]][0],'#274467');}text('TIME '+Math.ceil(this.time),34,468,18,'#b9e6f0');text('COMBO ×'+this.combo,585,468,18,'#b9e6f0');}
 }),
 'connect-dots':()=>({
  init(){this.stage=0;this.total=0;this.build();notify('按照序号点击并连接所有节点。');},
  build(){this.idx=0;this.nodes=shuffle(Array.from({length:8+this.stage*3},(_,i)=>({id:i+1,x:136+(i%4)*150+rand(-35,35),y:140+Math.floor(i/4)*105+rand(-25,25)})));this.time=45+this.stage*12;level('MAP '+(this.stage+1)+'/3');},
  click(x,y){const n=this.nodes.find(n=>n.id===this.idx+1&&Math.hypot(n.x-x,n.y-y)<30);if(n){this.idx++;this.total+=80+Math.floor(this.time);points(this.total);tone(710);if(this.idx===this.nodes.length){if(this.stage===2){finish('星路全线连通！');return;}this.stage++;this.build();}}else{this.time-=2;notify('节点顺序不正确，损失 2 秒');tone(140);}},
  update(dt){this.time-=dt;if(this.time<=0)finish('探索结束 · 已连通 '+this.idx+' 个节点');},
  draw(){backdrop('星际连线','节点 '+this.idx+' / '+this.nodes.length+' · 剩余 '+Math.ceil(this.time)+' 秒');const done=this.nodes.filter(n=>n.id<=this.idx).sort((a,b)=>a.id-b.id);ctx.strokeStyle='#67f2dd';ctx.lineWidth=4;ctx.beginPath();done.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();for(const n of this.nodes){const active=n.id===this.idx+1,completed=n.id<=this.idx;spark(n.x,n.y,active?25:21,completed?'#286e6d':active?'#70f0d1':'#284561');T(n.id,n.x,n.y,19,active?'#083245':'#e4f3ff');}text('目标 '+(this.idx+1)+'    错点 -2 秒',34,469,17,'#b7deed');}
 }),
 hangman:()=>({
  init(){const pack=window.ORBIT_CONTENT&&window.ORBIT_CONTENT.hangman;const cfg=pack&&pack.modes[this.mode]||null;this.pool=cfg?cfg.words:[['ORBIT','围绕天体的轨道']];this.used=new Set();this.round=0;this.total=0;this.next();},
  next(){const avail=this.pool.filter(w=>!this.used.has(w[0]));if(!avail.length){finish('全部单词解码成功！');return;}const pick=avail[Math.floor(rand(0,avail.length))];this.used.add(pick[0]);[this.answer,this.clue]=pick;this.guesses=new Set();this.wrong=0;level('ROUND '+(this.round+1)+'/5');notify('输入英文字符，最多允许 8 次猜错。');},
  guess(letter){if(!/^[A-Z]$/.test(letter)||this.guesses.has(letter))return;this.guesses.add(letter);if(!this.answer.includes(letter)){this.wrong++;tone(190);}else tone(560);if([...this.answer].every(l=>this.guesses.has(l))){this.total+=Math.max(20,180-this.wrong*20);points(this.total);this.round++;if(this.round>=5){finish('全部单词解码成功！');return;}this.next();return;}if(this.wrong>=8)finish('解码失败 · 正确答案 '+this.answer);},
  key(k){if(/^Key[A-Z]$/.test(k))this.guess(k[3]);},
  click(x,y){if(!hit(x,y,60,310,700,148))return;const col=Math.floor((x-60)/54),row=Math.floor((y-310)/74),i=row*13+col;if(col>=0&&col<13&&row<2&&i<26)this.guess(String.fromCharCode(65+i));},
  update(){},
  draw(){backdrop('解码单词','线索：'+this.clue);const letters=[...this.answer].map(l=>this.guesses.has(l)?l:'_');T(letters.join(' '),400,179,this.answer.length>8?34:43,'#f3f6ff');text('剩余机会 '+(8-this.wrong)+' / 8',300,244,22,this.wrong>5?'#ffc1a2':'#a5eddd');for(let i=0;i<26;i++){const l=String.fromCharCode(65+i),x=60+(i%13)*54,y=310+Math.floor(i/13)*74;tile(x,y,47,61,l,this.guesses.has(l)?'#27374b':'#2e5679');}}
 }),
 minesweeper:()=>({
  config:{beginner:{rows:9,cols:9,mines:10,label:'初级 9×9 · 10 雷'},intermediate:{rows:12,cols:12,mines:24,label:'中级 12×12 · 24 雷'},expert:{rows:16,cols:16,mines:40,label:'高级 16×16 · 40 雷'}},
  init(){const cfg=this.config[this.mode]||this.config.beginner;this.cfg=cfg;this.rows=cfg.rows;this.cols=cfg.cols;this.mines=cfg.mines;this.board=null;this.open=new Set();this.flags=new Set();this.first=true;this.flagMode=false;this.time=0;this.ended=false;this.layout();level(cfg.label);notify('首点一定安全 · 空格切换插旗 · 数字周围旗数正确时点击数字可展开。');},
  layout(){const maxW=560,maxH=420,gap=2;this.gap=gap;this.cell=Math.max(18,Math.min(46,(maxW-gap*(this.cols-1))/this.cols,(maxH-gap*(this.rows-1))/this.rows));this.sx=(800-(this.cell+gap)*this.cols+gap)/2;this.sy=74+(maxH-(this.cell+gap)*this.rows+gap)/2;},
  indexAt(x,y){if(!hit(x,y,this.sx,this.sy,(this.cell+this.gap)*this.cols,(this.cell+this.gap)*this.rows))return -1;const col=Math.floor((x-this.sx)/(this.cell+this.gap)),row=Math.floor((y-this.sy)/(this.cell+this.gap));if(col<0||row<0||col>=this.cols||row>=this.rows)return -1;return row*this.cols+col;},
  setup(safe){this.board=C.buildMines(this.rows,this.cols,this.mines,safe,C.makeRng((Date.now()>>>0)^(this.rows*97)));this.first=false;},
  after(){const count=this.open.size;points(count*13);level(this.cfg.label+' · SAFE '+count);if(this.board&&C.safeCellsLeft(this.board,this.open)===0){this.ended=true;finish('雷区完全清除！',{best:Number(this.time.toFixed(1)),order:'min',lines:[this.cfg.label,'用时 '+this.time.toFixed(1)+' 秒']});}},
  reveal(i){if(this.ended||this.open.has(i)||this.flags.has(i))return;if(this.first)this.setup(i);if(this.board.mines.has(i)){this.ended=true;this.open.add(i);finish('探测失败 · 引爆了地雷',{best:null,lines:[this.cfg.label,'已揭开 '+this.open.size+' 格']});return;}C.revealCells(this.board,this.open,i).opened.forEach(k=>this.open.add(k));this.after();},
  chord(i){const r=C.chordCells(this.board,this.open,this.flags,i);if(r.invalid)return;if(r.hitMine){this.ended=true;finish('旗标错误 · 触发地雷',{best:null,lines:[this.cfg.label,'已揭开 '+this.open.size+' 格']});return;}r.opened.forEach(k=>this.open.add(k));this.after();},
  toggleFlag(i){if(this.open.has(i))return;if(this.flags.has(i))this.flags.delete(i);else if(this.flags.size<this.mines)this.flags.add(i);else notify('旗帜已用完，先取消一面旗');},
  click(x,y){if(this.ended)return;if(hit(x,y,620,108,150,58)){this.flagMode=!this.flagMode;notify(this.flagMode?'旗帜模式：点击标记地雷':'探测模式：点击揭开安全格');return;}const i=this.indexAt(x,y);if(i<0)return;if(this.flagMode){this.toggleFlag(i);return;}if(this.open.has(i)){this.chord(i);return;}this.reveal(i);},
  key(k){if(k==='Space'){this.flagMode=!this.flagMode;notify(this.flagMode?'旗帜模式：点击标记地雷':'探测模式：点击揭开安全格');}},
  update(dt){if(!this.ended&&!this.first)this.time+=dt;},
  draw(){const safe=this.board?C.safeCellsLeft(this.board,this.open):this.rows*this.cols-this.mines;backdrop('深空扫雷',this.cfg.label+' · 剩余 '+safe+' 个安全格 · '+this.time.toFixed(1)+' 秒');const colors=['#9fc6e8','#b1e4fc','#95cbb4','#eec69e','#e992aa','#d4b3ff','#fedac7','#a7e2db'];for(let i=0;i<this.rows*this.cols;i++){const x=this.sx+i%this.cols*(this.cell+this.gap),y=this.sy+Math.floor(i/this.cols)*(this.cell+this.gap),open=this.open.has(i),mine=!!this.board&&this.board.mines.has(i),n=this.board?this.board.counts[i]:0;const label=open?(mine?'✹':n||''):this.flags.has(i)?'⚑':'';tile(x,y,this.cell,this.cell,label,open?(mine?'#b64b65':'#2c665d'):'#284363');if(open&&n&&!mine)T(n,x+this.cell/2,y+this.cell/2,Math.min(19,this.cell*.62),colors[n-1]||'#f9c1c1');}tile(620,108,150,58,this.flagMode?'⚑ 旗帜模式':'▣ 探测模式',this.flagMode?'#316f69':'#294669',this.flagMode);text('剩余旗帜 '+(this.mines-this.flags.size),620,220,17,'#b9e5eb');text('空格切换插旗',620,252,14,'#a6cee7');text('数字格可点击展开',620,278,14,'#a6cee7');}
 }),
 'number-memory':()=>({
  init(){this.round=0;this.total=0;this.newRound();},
  newRound(){this.answer=String(Math.floor(rand(10**Math.min(8,this.round+2),10**Math.min(9,this.round+3))));this.options=shuffle([this.answer,...Array.from({length:3},()=>{const a=this.answer.split('');let pos=Math.floor(rand(0,a.length));a[pos]=String((+a[pos]+Math.ceil(rand(1,8)))%10);return a.join('');})]);this.delay=Math.max(1.2,3.1-this.round*.2);this.phase='show';level('LEVEL '+(this.round+1)+'/10');notify('集中注意力，记住屏幕中央的数字。');},
  answerAt(i){if(this.phase!=='choose')return;if(this.options[i]===this.answer){this.total+=150+this.round*30;points(this.total);tone(770);this.round++;if(this.round>=10){finish('十轮数字记忆全部完成！');return;}this.newRound();}else finish('记忆偏差 · 正确答案 '+this.answer);},
  key(k){if(this.phase==='choose'&&/^Digit[1-4]$/.test(k))this.answerAt(Number(k.slice(-1))-1);},
  click(x,y){if(this.phase!=='choose')return;for(let i=0;i<4;i++)if(hit(x,y,139+i%2*268,249+Math.floor(i/2)*101,247,78))this.answerAt(i);},
  update(dt){if(this.phase==='show'){this.delay-=dt;if(this.delay<=0)this.phase='choose';}},
  draw(){backdrop('数字闪忆',this.phase==='show'?'正在记忆 · '+Math.max(0,this.delay).toFixed(1)+'s':'选出刚才出现过的完整数字串');T(this.phase==='show'?this.answer:'••••••',400,178,57,'#b2ffe6');if(this.phase==='choose')for(let i=0;i<4;i++)tile(139+i%2*268,249+Math.floor(i/2)*101,247,78,(i+1)+' · '+this.options[i],'#2b4d71');}
 }),
 puzzle:sliding(3),'sliding-puzzle':sliding(4),
 'spot-difference':()=>({
  init(){const pack=window.ORBIT_CONTENT&&window.ORBIT_CONTENT['spot-difference'];const cfg=pack&&pack.modes[this.mode]||null;const all=pack?pack.scenes:[];this.scenes=cfg?all.slice(cfg.from,cfg.to).sort(()=>Math.random()-.5):all;this.stage=0;this.total=0;this.load();},
  load(){const s=this.scenes[this.stage]||{name:'星图',bg:'#223d64',objects:[],diffs:[]};this.sceneData=s;this.objects=s.objects;this.diffs=s.diffs;this.found=new Set();level('SCENE '+(this.stage+1)+'/'+this.scenes.length);notify('左右两幅画有 5 处不同，点击物体附近即可标记。');},
  click(x,y){const side=x>400?1:0,sx=side?412:24,sy=113;if(!hit(x,y,sx,sy,364,305))return;const localX=x-sx,localY=y-sy;let best=-1,dist=999;for(const i of this.diffs){const o=this.objects[i],d=Math.hypot(localX-o.x,localY-o.y);if(d<dist){best=i;dist=d;}}if(dist>26||this.found.has(best)){notify('继续寻找不同的细节');return;}this.found.add(best);this.total+=110;points(this.total);tone(790);if(this.found.size===5){if(this.stage===this.scenes.length-1){finish('全部 '+this.scenes.length+' 幅星图勘误！');return;}this.stage++;this.load();}},
  update(){},
  scene(side){const sx=side?412:24,sy=113;R(sx,sy,364,305,this.sceneData.bg||'#223d64',13);for(let i=0;i<this.objects.length;i++){const o=this.objects[i],changed=side&&this.diffs.includes(i);const x=sx+o.x,y=sy+o.y,r=o.r;ctx.save();ctx.translate(x,y);ctx.rotate((o.rot||0)+(changed?.5:0));ctx.fillStyle=changed?'#f8ef84':o.c;ctx.strokeStyle='#e3faffaa';ctx.lineWidth=2;if(o.t===0){ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.fill();}else if(o.t===1){ctx.fillRect(-r,-r,r*2,r*2);}else if(o.t===2){ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(r,r);ctx.lineTo(-r,r);ctx.closePath();ctx.fill();}else if(o.t===3){ctx.beginPath();for(let k=0;k<8;k++){const ang=k*Math.PI/4,rad=k%2?r*.48:r;if(k)ctx.lineTo(Math.cos(ang)*rad,Math.sin(ang)*rad);else ctx.moveTo(Math.cos(ang)*rad,Math.sin(ang)*rad);}ctx.closePath();ctx.fill();}else{ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.lineWidth=Math.max(3,r*.32);ctx.strokeStyle=changed?'#f8ef84':o.c;ctx.stroke();}ctx.restore();if(this.found.has(i)){ctx.strokeStyle='#7fffca';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,24,0,7);ctx.stroke();}}if(!side)text('ORIGINAL',sx+12,sy+286,13,'#e2f5ff');else text('ALTERED',sx+12,sy+286,13,'#e2f5ff');},
  draw(){backdrop('星图找不同','已找到 '+this.found.size+' / 5 处 · '+(this.sceneData.name||'')+' · 可点击左图或右图');this.scene(0);this.scene(1);text('颜色 · 旋转 · 形状，仔细比对',258,466,17,'#bbdeef');}
 }),
 sudoku:()=>({
  solutionCount(original){
   const b=original.map(row=>row.slice());let answers=0;
   const valid=(y,x,n)=>!b[y].includes(n)&&!b.some(row=>row[x]===n)&&!b.some((row,ry)=>Math.floor(ry/3)===Math.floor(y/3)&&row.some((v,rx)=>Math.floor(rx/3)===Math.floor(x/3)&&v===n));
   const dfs=()=>{
    if(answers>=2)return;
    let pick=null,options=null;
    for(let y=0;y<9;y++)for(let x=0;x<9;x++)if(!b[y][x]){
     const opts=[];for(let n=1;n<=9;n++)if(valid(y,x,n))opts.push(n);
     if(!options||opts.length<options.length){options=opts;pick=[y,x];}
     if(!opts.length)return;
    }
    if(!pick){answers++;return;}
    const [y,x]=pick;for(const n of options){b[y][x]=n;dfs();if(answers>=2)break;}b[y][x]=0;
   };dfs();return answers;
  },
  init(){const seed=Array.from({length:9},(_,y)=>Array.from({length:9},(_,x)=>(y*3+Math.floor(y/3)+x)%9+1));const nums=shuffle(Array.from({length:9},(_,i)=>i+1));const rp=shuffle([0,1,2]),cp=shuffle([0,1,2]);const rows=rp.flatMap(q=>shuffle([q*3,q*3+1,q*3+2]));const cols=cp.flatMap(q=>shuffle([q*3,q*3+1,q*3+2]));this.solution=rows.map(y=>cols.map(x=>nums[seed[y][x]-1]));this.board=this.solution.map(a=>a.slice());this.lock=Array.from({length:9},()=>Array(9).fill(true));const spots=shuffle(Array.from({length:81},(_,i)=>i));let removed=0;for(const i of spots){if(removed>=41)break;const y=Math.floor(i/9),x=i%9,v=this.board[y][x];this.board[y][x]=0;if(this.solutionCount(this.board)!==1){this.board[y][x]=v;}else{this.lock[y][x]=false;removed++;}}this.initialEmpty=removed;this.selected={x:0,y:0};this.mistakes=0;this.elapsed=0;const budget=P&&P.pressureFor('sudoku')||{};this.maxMistakes=budget.mistakes||5;this.hints=budget.hints||3;notify('数独已生成，且经唯一解校验；错误上限 '+this.maxMistakes+' 次，提示 '+this.hints+' 次。');level('EMPTY '+removed);},
  set(n){const {x,y}=this.selected;if(this.lock[y][x]){notify('这是题目给出的数字，不能修改');return;}this.board[y][x]=n;if(n&&n!==this.solution[y][x]){this.mistakes++;tone(150);notify('数字不符合唯一解，错误 '+this.mistakes+' / '+this.maxMistakes);if(this.mistakes>=this.maxMistakes){const g=grade({success:false});finish('错误已达上限 · 本局结束',{fail:true,rank:g.rank,moves:this.mistakes,lines:['上限 '+this.maxMistakes+' 次错误','剩余提示 '+this.hints+' 次未用']});return;}}else tone(620);const empty=this.board.flat().filter(v=>!v).length;level('EMPTY '+empty);points(Math.max(0,(this.initialEmpty-empty)*60-this.mistakes*12));if(this.board.every((row,y)=>row.every((v,x)=>v===this.solution[y][x]))){const g=grade({success:true,time:this.elapsed,limit:900,mistakes:this.mistakes,maxMistakes:this.maxMistakes});finish('全部空格正确 · 数独通关！',{moves:this.mistakes,rank:g.rank,lines:['错误 '+this.mistakes+' / '+this.maxMistakes,'剩余提示 '+this.hints+' 次']});}},
  hint(){if(this.hints<=0){notify('提示次数已用完');return;}const {x,y}=this.selected;const pick=(!this.lock[y][x]&&!this.board[y][x])?{x,y}:(()=>{for(let yy=0;yy<9;yy++)for(let xx=0;xx<9;xx++)if(!this.lock[yy][xx]&&!this.board[yy][xx])return {x:xx,y:yy};return null;})();if(!pick){notify('没有需要填写的空格');return;}this.hints--;this.selected=pick;this.board[pick.y][pick.x]=this.solution[pick.y][pick.x];tone(720);const empty=this.board.flat().filter(v=>!v).length;level('EMPTY '+empty);notify('提示已填入 · 剩余 '+this.hints+' 次');if(this.board.every((row,yy)=>row.every((v,xx)=>v===this.solution[yy][xx]))){const g=grade({success:true,time:this.elapsed,limit:900,mistakes:this.mistakes,maxMistakes:this.maxMistakes});finish('全部空格正确 · 数独通关！',{moves:this.mistakes,rank:g.rank,lines:['错误 '+this.mistakes+' / '+this.maxMistakes,'剩余提示 '+this.hints+' 次']});}},
  key(k){if(k==='KeyH'){this.hint();return;}if(/^Digit[1-9]$/.test(k))this.set(+k.slice(-1));if(k==='Backspace'||k==='Delete')this.set(0);const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};if(d[k]){this.selected.x=clamp(this.selected.x+d[k][0],0,8);this.selected.y=clamp(this.selected.y+d[k][1],0,8);}},
  click(x,y){const sx=158,sy=71,size=42;if(hit(x,y,sx,sy,378,378)){this.selected={x:Math.floor((x-sx)/size),y:Math.floor((y-sy)/size)};return;}for(let i=0;i<9;i++)if(hit(x,y,574+(i%3)*61,171+Math.floor(i/3)*61,55,52))this.set(i+1);if(hit(x,y,572,376,182,49))this.set(0);if(hit(x,y,572,436,182,46))this.hint();},
  update(dt){this.elapsed+=dt;},
  draw(){backdrop('经典数独 · 逻辑九宫','错误 '+this.mistakes+'/'+this.maxMistakes+' · 提示剩余 '+this.hints+' · 数字键填 1–9');const sx=158,sy=71,size=42;for(let y=0;y<9;y++)for(let x=0;x<9;x++){const selected=this.selected.x===x&&this.selected.y===y,v=this.board[y][x],px=sx+x*size,py=sy+y*size;R(px,py,size-1,size-1,selected?'#355b86':this.lock[y][x]?'#243b59':'#1a324e',1);if(v)T(v,px+size/2,py+size/2,22,this.lock[y][x]?'#c3def4':v===this.solution[y][x]?'#90efd1':'#fd92a5');}ctx.strokeStyle='#8cc9e7';ctx.lineWidth=3;for(let i=0;i<=3;i++){ctx.beginPath();ctx.moveTo(sx+i*126,sy);ctx.lineTo(sx+i*126,sy+378);ctx.moveTo(sx,sy+i*126);ctx.lineTo(sx+378,sy+i*126);ctx.stroke();}ctx.lineWidth=1;for(let i=0;i<9;i++)tile(574+(i%3)*61,171+Math.floor(i/3)*61,55,52,i+1,'#2c4c6e');tile(572,376,182,49,'清除','\x232a3f62');tile(572,436,182,46,'提示 ×'+this.hints,this.hints?'#2f5a74':'#26394f');text('TIMER '+Math.floor(this.elapsed)+'s',568,120,16,'#a7cee8');}
 })
 };
};
})();