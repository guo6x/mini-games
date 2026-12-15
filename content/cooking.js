/* 20 recipes built from a shared 12-ingredient pantry. */
window.ORBIT_CONTENT=window.ORBIT_CONTENT||{};
window.ORBIT_CONTENT.cooking={
 ingredients:['🥩','🥬','🍞','🧀','🍅','🍚','🐟','🥒','🥚','🥔','🍤','🍄'],
 recipes:[
  {name:'太空汉堡',items:['🥩','🥬','🍞']},
  {name:'银河披萨',items:['🧀','🍅','🍞']},
  {name:'新星寿司',items:['🍚','🐟','🥒']},
  {name:'星港沙拉',items:['🥬','🍅','🥒']},
  {name:'星际蛋包饭',items:['🍚','🥚','🧀']},
  {name:'船员热汤',items:['🥔','🥩','🥚']},
  {name:'云端三明治',items:['🍞','🥚','🥬']},
  {name:'彗星炒饭',items:['🍚','🥚','🥒']},
  {name:'陨石肉丸',items:['🥩','🍄','🥔']},
  {name:'轨道拉面',items:['🍚','🍤','🥚']},
  {name:'月面薯饼',items:['🥔','🧀','🥚']},
  {name:'深空咖喱',items:['🥔','🥩','🍚']},
  {name:'极光卷',items:['🍚','🐟','🍄']},
  {name:'星尘煎饼',items:['🍞','🥚','🍅']},
  {name:'黑洞炖锅',items:['🥔','🍄','🥬']},
  {name:'卫星便当',items:['🍚','🍤','🥬']},
  {name:'流星汤面',items:['🍚','🥬','🥚']},
  {name:'太阳蛋堡',items:['🍞','🥚','🥩']},
  {name:'太空火锅',items:['🥬','🍄','🍤']},
  {name:'归航早餐',items:['🍞','🥚','🍄']}
 ],
 modes:{
  lunch:{label:'午间档 · 6 单',orders:6,seconds:90},
  dinner:{label:'晚餐档 · 8 单',orders:8,seconds:105},
  feast:{label:'星宴 · 10 单',orders:10,seconds:125}
 }
};
window.ORBIT_CONTENT_MODES=Object.assign(window.ORBIT_CONTENT_MODES||{},{
 cooking:{default:'dinner',options:[{id:'lunch',label:'午间档 · 6 单'},{id:'dinner',label:'晚餐档 · 8 单'},{id:'feast',label:'星宴 · 10 单'}]}
});
