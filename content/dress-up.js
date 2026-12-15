/* Eight styling themes; win arrays map to hair / top / bottom / accessory indexes. */
window.ORBIT_CONTENT=window.ORBIT_CONTENT||{};
window.ORBIT_CONTENT['dress-up']={
 themes:[
  {name:'霓虹派对',subtitle:'高亮发色 · 金属服装 · 霓虹鞋',win:[1,2,1,0]},
  {name:'森林漫游',subtitle:'自然松弛 · 草木气息 · 轻便鞋',win:[2,0,2,1]},
  {name:'云端旅行',subtitle:'干净清爽 · 轻柔层次 · 白蓝色',win:[0,1,3,2]},
  {name:'宇宙舞台',subtitle:'大胆撞色 · 星光金属 · 未来感',win:[3,3,0,3]},
  {name:'复古磁带',subtitle:'暖色旧调 · 宽松剪裁 · 复古配件',win:[1,0,3,1]},
  {name:'深海潜行',subtitle:'冷色层次 · 机能外套 · 反光细节',win:[2,2,1,0]},
  {name:'极地科考',subtitle:'厚重保暖 · 明亮撞色 · 实用装备',win:[0,3,3,1]},
  {name:'沙漠商队',subtitle:'大地色系 · 轻盈披挂 · 金属饰品',win:[3,1,2,2]}
 ],
 modes:{
  quick:{label:'入门 · 4 主题',count:4,pass:75},
  standard:{label:'标准 · 6 主题',count:6,pass:75},
  master:{label:'大师 · 8 主题',count:8,pass:100}
 }
};
window.ORBIT_CONTENT_MODES=Object.assign(window.ORBIT_CONTENT_MODES||{},{
 'dress-up':{default:'standard',options:[{id:'quick',label:'入门 · 4 主题'},{id:'standard',label:'标准 · 6 主题'},{id:'master',label:'大师 · 8 主题'}]}
});
