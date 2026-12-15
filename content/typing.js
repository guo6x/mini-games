window.ORBIT_CONTENT=window.ORBIT_CONTENT||{};
window.ORBIT_CONTENT.typing={
  modes:{
    easy:{label:'轻松 · 3–5 字母',seconds:60,words:[
      'sky','sun','map','run','bit','bus','cup','day','ear','eye',
      'fan','fog','gum','hat','ice','jam','key','lab','log','mud',
      'net','oak','pad','red','rod','sap','top','van','wax','web',
      'zip','arc','bay','cap','dot','elm','jar','kit','lid','nut',
      'flux','grid','haze','iris','jolt','kiln','lens','mint','node','oval',
      'pump','quiz','ramp','silk','tile','veil','weld','yolk','zinc','zoom',
      'atlas','cargo','delta','ember','fiber','gauge','laser','metal','niche','pixel'
    ]},
    normal:{label:'标准 · 6–8 字母',seconds:60,words:[
      'absorb','binary','buffer','camera','canvas','cement','cipher','colony','cosmic','degree',
      'device','diesel','engine','fabric','factor','fusion','galaxy','garden','hammer','helmet',
      'hidden','indoor','kernel','ladder','magnet',
      'antenna','barrier','calcium','capsule','ceramic','circuit','cluster','crystal','decoder','density',
      'digital','droplet','elastic','element','embrace','equator','fission','gravity','horizon','imagery',
      'journey','kingdom','lantern','machine','neutron',
      'asteroid','boundary','computer','database','diameter','download','electric','electron','fragment','hardware',
      'hydrogen','infinite','keyboard','lifetime','magnetic','molecule','momentum','nitrogen','observer','particle'
    ]},
    hard:{label:'挑战 · 9+ 字母',seconds:60,words:[
      'adventure','algorithm','amplitude','astronaut','astronomy','blueprint','broadcast','calculate','cellphone','chemistry',
      'chocolate','collector','community','component','conductor','satellite','dimension','direction','discovery','education',
      'endurance','equipment','evolution','exception','formation',
      'atmosphere','calculator','comparison','connection','controller','dictionary','electrical','experiment','foundation','generation',
      'helicopter','imagination','impression','industrial','ingredient','innovation','instrument','laboratory','lighthouse','literature',
      'microscope','navigation','percentage','philosophy','production',
      'acceleration','architecture','astronomical','calculation','celebration','communication','composition','concentration','constellation','construction',
      'contribution','conversation','declaration','demonstration','distribution','electricity','engineering','entertainment','environment','examination'
    ]}
  }
};
window.ORBIT_CONTENT_MODES=Object.assign(window.ORBIT_CONTENT_MODES||{},{
  'typing-game':{default:'normal',options:[{id:'easy',label:'轻松 · 短词'},{id:'normal',label:'标准 · 中词'},{id:'hard',label:'挑战 · 长词'}]}
});
