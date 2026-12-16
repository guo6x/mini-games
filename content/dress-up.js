/* Eight styling themes scored on three dimensions instead of one fixed answer.
   Every theme declares a pass line and at least two distinct outfits clear it. */
window.ORBIT_CONTENT=window.ORBIT_CONTENT||{};
window.ORBIT_CONTENT['dress-up']={
 items:[
  [
   {name:'银白短发',family:'clean',tone:'cool',color:'#b8defa'},
   {name:'霓虹挑染',family:'metal',tone:'bold',color:'#ff91c6'},
   {name:'自然长发',family:'nature',tone:'warm',color:'#97cbaa'},
   {name:'星光编发',family:'bold',tone:'pastel',color:'#c2a0fe'}
  ],
  [
   {name:'亚麻衬衫',family:'nature',tone:'warm',color:'#c9b38a'},
   {name:'云感卫衣',family:'clean',tone:'cool',color:'#b0cce9'},
   {name:'金属夹克',family:'metal',tone:'bold',color:'#9e8bee'},
   {name:'亮片披肩',family:'bold',tone:'pastel',color:'#eb92c5'}
  ],
  [
   {name:'工装长裤',family:'nature',tone:'warm',color:'#9fcdad'},
   {name:'皮质短裙',family:'metal',tone:'bold',color:'#654e9b'},
   {name:'轻纱层裙',family:'clean',tone:'pastel',color:'#b3d7ff'},
   {name:'厚织呢裤',family:'clean',tone:'cool',color:'#b3accd'}
  ],
  [
   {name:'霓虹耳环',family:'metal',tone:'bold',color:'#f4d48f'},
   {name:'草木胸针',family:'nature',tone:'warm',color:'#83efc4'},
   {name:'极简腕表',family:'clean',tone:'cool',color:'#d7e3f5'},
   {name:'星尘头饰',family:'bold',tone:'pastel',color:'#eeb2ff'}
  ]
 ],
 themes:[
  {name:'霓虹派对',subtitle:'高亮发色 · 金属服装 · 霓虹鞋',families:['metal','bold'],tones:['bold','pastel'],pass:74},
  {name:'森林漫游',subtitle:'自然松弛 · 草木气息 · 轻便鞋',families:['nature','clean'],tones:['warm','cool'],pass:72},
  {name:'云端旅行',subtitle:'干净清爽 · 轻柔层次 · 白蓝色',families:['clean','nature'],tones:['cool','pastel'],pass:72},
  {name:'宇宙舞台',subtitle:'大胆撞色 · 星光金属 · 未来感',families:['bold','metal'],tones:['pastel','bold'],pass:80},
  {name:'复古磁带',subtitle:'暖色旧调 · 宽松剪裁 · 复古配件',families:['nature','clean'],tones:['warm','pastel'],pass:74},
  {name:'深海潜行',subtitle:'冷色层次 · 机能外套 · 反光细节',families:['metal','clean'],tones:['cool','bold'],pass:76},
  {name:'极地科考',subtitle:'厚重保暖 · 明亮撞色 · 实用装备',families:['clean','nature'],tones:['cool','warm'],pass:70},
  {name:'沙漠商队',subtitle:'大地色系 · 轻盈披挂 · 金属饰品',families:['nature','bold'],tones:['warm','pastel'],pass:74}
 ],
 modes:{
  quick:{label:'入门 · 4 主题',count:4},
  standard:{label:'标准 · 6 主题',count:6},
  master:{label:'大师 · 8 主题',count:8}
 }
};
/* Pure multi-dimension scorer shared by the engine and the tests:
   theme fit 45% + colour harmony 30% + completeness 25%. */
window.ORBIT_CONTENT['dress-up'].scoreOutfit=function(theme,style){
 const slots=window.ORBIT_CONTENT['dress-up'].items;
 const picks=slots.map((options,slot)=>options[(style&&style[slot])||0]);
 let fitHits=0,toneHits=0;
 for(const pick of picks){
  if(theme.families.includes(pick.family))fitHits++;
  if(theme.tones.includes(pick.tone))toneHits++;
 }
 const fit=Math.round(100*fitHits/picks.length);
 const color=Math.round(100*toneHits/picks.length);
 const families=new Set(picks.map(p=>p.family));
 let complete=60;
 if(theme.families.includes(picks[3].family))complete+=20;
 if(families.size>=3)complete+=20;
 complete=Math.min(100,complete);
 const total=Math.round(fit*0.45+color*0.3+complete*0.25);
 return {fit,color,complete,total,pass:theme.pass,passed:total>=theme.pass};
};
window.ORBIT_CONTENT_MODES=Object.assign(window.ORBIT_CONTENT_MODES||{},{
 'dress-up':{default:'standard',options:[{id:'quick',label:'入门 · 4 主题'},{id:'standard',label:'标准 · 6 主题'},{id:'master',label:'大师 · 8 主题'}]}
});
