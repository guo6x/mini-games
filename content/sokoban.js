/* Twenty authored sokoban layouts, grouped into three difficulty tiers. */
window.ORBIT_CONTENT=window.ORBIT_CONTENT||{};
window.ORBIT_CONTENT.sokoban={
 levels:[
  ['#######','#     #','#  .  #','#  $  #','#  @  #','#     #','#######'],
  ['########','#      #','#  ..  #','#  $$  #','#  @   #','#      #','########'],
  ['#########','#       #','# .   . #','# $   $ #','#   @   #','#       #','#########'],
  ['#########','#       #','#  .$   #','#       #','#   @   #','#       #','#########'],
  ['########','#      #','# .  . #','# $  $ #','#  @   #','#      #','########'],
  ['#########','#       #','# . . . #','# $ $ $ #','#   @   #','#       #','#########'],
  ['##########','#        #','#  ....  #','#  $$$$  #','#   @    #','#        #','##########'],
  ['#########','#       #','# .     #','# $     #','#   @   #','#       #','#########'],
  ['#########','#       #','#   .   #','#   $   #','#   @   #','#       #','#########'],
  ['#########','#       #','# . # . #','# $ # $ #','#   @   #','#       #','#########'],
  ['##########','#        #','#  #  #  #','#  .  .  #','#  $  $  #','#   @    #','#        #','##########'],
  ['#########','#       #','# .     #','# $     #','#  @    #','#       #','#########'],
  ['#########','#   #   #','# . # . #','# $ # $ #','#   @   #','#       #','#########'],
  ['##########','#        #','#  ....  #','#  $$$$  #','#        #','#   @    #','##########'],
  ['##########','#        #','#  .  .  #','#  $  $  #','#        #','#   @    #','##########'],
  ['##########','#        #','# . .. . #','# $ $$ $ #','#    @   #','#        #','##########'],
  ['###########','#         #','#  .....  #','#  $$$$$  #','#    @    #','#         #','###########'],
  ['##########','#        #','#  .#.   #','#  $ $   #','#    @   #','#        #','##########'],
  ['##########','#        #','# . . .  #','# $ $ $  #','#  # #   #','#   @    #','##########'],
  ['###########','#         #','#  . . .  #','#  $ $ $  #','# #     # #','#    @    #','###########']
 ],
 modes:{
  rookie:{label:'初级 · 7 关',from:0,to:7},
  expert:{label:'进阶 · 7 关',from:7,to:14},
  master:{label:'大师 · 6 关',from:14,to:20}
 }
};
 window.ORBIT_CONTENT_MODES=Object.assign(window.ORBIT_CONTENT_MODES||{},{
  sokoban:{default:'rookie',options:[{id:'rookie',label:'初级 · 7 关'},{id:'expert',label:'进阶 · 7 关'},{id:'master',label:'大师 · 6 关'}]}
 });
/* Authoritative solver: BFS over (player, boxes) in player steps. The step budget is
   derived from the optimal path so every solvable level stays completable with margin. */
window.ORBIT_CONTENT.sokoban.solve=function(rows){
 const h=rows.length,w=rows[0].length,walls=new Set(),boxes=new Set(),goals=new Set();
 let player=-1;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const s=rows[y][x],k=y*w+x;
  if(s==='#')walls.add(k);
  if(s==='$'||s==='*')boxes.add(k);
  if(s==='.'||s==='*')goals.add(k);
  if(s==='@'||s==='+')player=k;
 }
 if(player<0||!boxes.size||boxes.size!==goals.size)return {optimal:Infinity,path:null,limit:Infinity};
 const done=b=>[...goals].every(g=>b.has(g));
 const key=(p,b)=>p+'|'+[...b].sort((a,c)=>a-c).join(',');
 const moves=[['U',-w],['R',1],['D',w],['L',-1]];
 const seen=new Set([key(player,boxes)]);
 let frontier=[{p:player,b:boxes,path:''}];
 while(frontier.length){
  const next=[];
  for(const st of frontier){
   for(const [move,delta] of moves){
    const np=st.p+delta;
    if(walls.has(np))continue;
    let nb=st.b;
    if(st.b.has(np)){
     const bp=np+delta;
     if(walls.has(bp)||st.b.has(bp))continue;
     nb=new Set(st.b);nb.delete(np);nb.add(bp);
    }
    const path=st.path+move;
    if(done(nb))return {optimal:path.length,path,limit:Math.max(path.length+20,path.length*2)};
    const k=key(np,nb);
    if(seen.has(k))continue;
    seen.add(k);next.push({p:np,b:nb,path});
   }
  }
  frontier=next;
 }
 return {optimal:Infinity,path:null,limit:Infinity};
};
window.ORBIT_CONTENT.sokoban.stepLimit=function(rows,margin){
 const solved=window.ORBIT_CONTENT.sokoban.solve(rows);
 if(!Number.isFinite(solved.optimal))return solved;
 const extra=Number.isFinite(margin)?margin:20;
 return {optimal:solved.optimal,path:solved.path,limit:Math.max(solved.optimal+extra,solved.optimal*2)};
};

