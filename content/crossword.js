/* Ten English word-square crosswords: nine 4x4 boards and one 5x5 board. */
window.ORBIT_CONTENT=window.ORBIT_CONTENT||{};
window.ORBIT_CONTENT.crossword={
 sets:[
  {rows:['BALL','AREA','LEAD','LADY'],across:['圆形玩具','面积的英文','带领','女士'],down:['球类运动器材','某块地域','金属铅（英文）','礼貌称呼女性']},
  {rows:['SAND','AREA','NEAR','DART'],across:['沙子','地区、范围','附近的','飞镖'],down:['沙滩上的颗粒','某块区域','接近的','投掷游戏']},
  {rows:['GATE','AREA','TEAR','EARS'],across:['大门','地区、范围','撕裂','耳朵'],down:['院门','面积','扯破','听觉器官']},
  {rows:['ROSE','OVEN','SEND','ENDS'],across:['玫瑰','烤箱','发送','结束'],down:['花朵','烤炉','寄出','终点']},
  {rows:['TIME','IRON','MOLD','ENDS'],across:['时间','熨斗','模具','结束'],down:['时钟测量的量','金属铁','铸模','终点']},
  {rows:['MASS','AREA','SEAL','SALE'],across:['质量、大量','地区、范围','海豹','出售'],down:['物体的质量','面积','海洋哺乳动物','售卖']},
  {rows:['WARM','AREA','REAP','MAPS'],across:['温暖的','地区、范围','收割','地图'],down:['暖和','范围','收获','平面图']},
  {rows:['GAME','AREA','MEAT','EATS'],across:['游戏','地区、范围','食用肉','吃（第三人称）'],down:['比赛','面积','肉类食物','进食']},
  {rows:['LANE','AREA','NEAR','EARS'],across:['车道','地区、范围','附近的','耳朵'],down:['小路','范围','靠近','听觉器官']},
  {rows:['HEART','EMBER','ABUSE','RESIN','TREND'],across:['心脏','余烬','滥用','树脂','趋势'],down:['身体的泵','将熄的炭火','不当使用','植物黏性分泌物','流行方向']}
 ],
 modes:{
  easy:{label:'初级 · 4 题',from:0,to:4},
  advanced:{label:'进阶 · 3 题',from:4,to:7},
  expert:{label:'专家 · 3 题',from:7,to:10}
 }
};
window.ORBIT_CONTENT_MODES=Object.assign(window.ORBIT_CONTENT_MODES||{},{
 crossword:{default:'easy',options:[{id:'easy',label:'初级 · 4×4'},{id:'advanced',label:'进阶 · 4×4'},{id:'expert',label:'专家 · 5×5'}]}
});
