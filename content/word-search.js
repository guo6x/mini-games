/* Three themed word-search banks with larger grids and more words per theme. */
window.ORBIT_CONTENT=window.ORBIT_CONTENT||{};
window.ORBIT_CONTENT['word-search']={
 modes:{
  space:{label:'太空 · 11×11',size:11,count:9,seconds:150,words:['ROCKET','ORBIT','MOON','EARTH','LASER','SPACE','COMET','SOLAR','GALAXY','PLASMA','NEBULA','METEOR','CRATER','SHUTTLE','STATION','PHOTON']},
  ocean:{label:'海洋 · 12×12',size:12,count:10,seconds:150,words:['OCEAN','CORAL','WHALE','SHARK','TIDE','WAVE','REEF','DOLPHIN','OCTOPUS','SEAWEED','CURRENT','HARBOR','ISLAND','PLANKTON','LAGOON','ANCHOR']},
  city:{label:'城市 · 13×13',size:13,count:11,seconds:150,words:['STREET','AVENUE','SUBWAY','TOWER','PLAZA','MARKET','BRIDGE','TUNNEL','TRAFFIC','PARK','MUSEUM','THEATER','LIBRARY','SKYLINE','TRANSIT','METRO']}
 }
};
window.ORBIT_CONTENT_MODES=Object.assign(window.ORBIT_CONTENT_MODES||{},{
 'word-search':{default:'ocean',options:[{id:'space',label:'太空 · 11×11'},{id:'ocean',label:'海洋 · 12×12'},{id:'city',label:'城市 · 13×13'}]}
});
