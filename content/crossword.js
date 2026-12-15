/* Ten English word-square crosswords: four 4x4, four 5x5 and two 6x6 boards. */
window.ORBIT_CONTENT=window.ORBIT_CONTENT||{};
window.ORBIT_CONTENT.crossword={
 sets:[
  {rows:['BALL','AREA','LEAD','LADY'],across:['圆形玩具','面积的英文','带领','女士'],down:['球类运动器材','某块地域','金属铅（英文）','礼貌称呼女性']},
  {rows:['SAND','AREA','NEAR','DART'],across:['沙子','地区、范围','附近的','飞镖'],down:['沙滩上的颗粒','某块区域','接近的','投掷游戏']},
  {rows:['GATE','AREA','TEAR','EARS'],across:['大门','地区、范围','撕裂','耳朵'],down:['院门','面积','扯破','听觉器官']},
  {rows:['ROSE','OVEN','SEND','ENDS'],across:['玫瑰','烤箱','发送','结束'],down:['花朵','烤炉','寄出','终点']},
  {rows:['HEART','EMBER','ABUSE','RESIN','TREND'],across:['心脏','余烬','滥用','树脂','趋势'],down:['身体的泵','将熄的炭火','不当使用','植物黏性分泌物','流行方向']},
  {rows:['ARENA','RABID','EBBED','NIECE','ADDED'],across:['竞技场','患狂犬病的','退潮（过去式）','侄女','添加（过去式）'],down:['比赛场地','狂躁的','衰退（过去式）','外甥女','增加的']},
  {rows:['BLESS','LABEL','EBONY','SENSE','SLYER'],across:['祝福','标签','乌木、乌黑色','感觉','更狡猾的'],down:['保佑','商标纸','黑色木材','感官','更机灵的']},
  {rows:['ELECT','LABOR','EBONY','CONES','TRYST'],across:['选举','劳动','乌木、乌黑色','圆锥体（复数）','约会'],down:['推选','劳工','黑色木材','松果（复数）','幽会']},
  {rows:['CHASED','HUSTLE','ASSAIL','STANCE','ELICIT','DELETE'],across:['追逐（过去式）','匆忙行动','攻击','立场、站姿','引出','删除'],down:['追赶过','催促','抨击','态度','诱出','删去']},
  {rows:['CHASED','HURTLE','ARMADA','STATER','ELDEST','DEARTH'],across:['追逐（过去式）','猛冲','舰队','古希腊金币','最年长的','匮乏'],down:['追赶过','急冲','大型船队','古币','排行最长','短缺']}
 ],
 modes:{
  easy:{label:'入门 · 4×4',from:0,to:4},
  advanced:{label:'进阶 · 5×5',from:4,to:7},
  expert:{label:'专家 · 5×5 / 6×6',from:7,to:10}
 }
};
window.ORBIT_CONTENT_MODES=Object.assign(window.ORBIT_CONTENT_MODES||{},{
 crossword:{default:'easy',options:[{id:'easy',label:'入门 · 4×4'},{id:'advanced',label:'进阶 · 5×5'},{id:'expert',label:'专家 · 5×5 / 6×6'}]}
});
