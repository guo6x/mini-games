/* 60 English space words grouped into three length tiers. */
window.ORBIT_CONTENT=window.ORBIT_CONTENT||{};
window.ORBIT_CONTENT.hangman={
 modes:{
  short:{label:'短词 · 3–6 字母',words:[
   ['ORBIT','围绕天体的轨道'],['ROCKET','能够自行推进的飞行器'],['ENGINE','将能量转化为机械动力'],['GALAXY','恒星组成的巨大系统'],
   ['PLANET','绕恒星运行的大型天体'],['THRUST','推动飞行器前进的力'],['VECTOR','有方向和大小的量'],['FLIGHT','在空中航行'],
   ['COMET','拖着长尾的冰质天体'],['LUNAR','与月球有关'],['SOLAR','与太阳有关'],['LASER','高度集中的光束'],
   ['PROBE','用于探测的航天器'],['NEBULA','星际气体与尘埃云'],['COSMOS','宇宙整体'],['METEOR','划过天空的流星体'],
   ['ROCK','构成行星的固体物质'],['MOON','地球的天然卫星'],['STAR','自身发光的天体'],['MARS','被称为红色行星的行星']
  ]},
  medium:{label:'中词 · 7–9 字母',words:[
   ['GRAVITY','物体之间的引力'],['MISSION','需要执行的任务'],['STATION','在轨运行的设施'],['CAPSULE','载人飞船的返回舱'],
   ['LANDING','航天器接触地面'],['ANTENNA','收发信号的装置'],['SHUTTLE','可重复使用的航天飞机'],['UNIVERSE','一切物质与空间'],
   ['ASTEROID','太阳系中的小型岩石天体'],['TELESCOPE','观测天体的仪器'],['SATELLITE','环绕行星运行的天体或装置'],['ASTRONOMY','研究天体的学科'],
   ['MAGNITUDE','亮度或大小的量度'],['LUMINOUS','能够自行发光的'],['ECLIPSE','天体互相遮挡的现象'],['EQUINOX','昼夜平分的时点'],
   ['SOLSTICE','白昼最长或最短的时点'],['MERCURY','最靠近太阳的行星'],['JUPITER','太阳系体积最大的行星'],['NEPTUNE','离太阳最远的行星']
  ]},
  long:{label:'长词 · 10–12 字母',words:[
   ['ASTRONAUTS','进入太空的宇航员'],['SPACECRAFT','在太空中航行的载具'],['PROPULSION','推动飞行器前进的力量'],['TRAJECTORY','飞行物体经过的路径'],
   ['ATMOSPHERE','包裹行星的气体层'],['TEMPERATURE','表示冷热程度的物理量'],['OBSERVATORY','观测天象的场所'],['INTERSTELLAR','恒星与恒星之间的'],
   ['GRAVITATION','质量之间相互吸引的作用'],['NAVIGATION','确定位置与路线的技术'],['COORDINATES','描述位置的数值'],['CALIBRATION','校准测量仪器的过程'],
   ['SIMULATION','用模型重现真实过程'],['INSTRUMENT','用于测量或观测的装置'],['EXPERIMENT','检验假设的操作'],['LABORATORY','进行科学实验的场所'],
   ['SPECTROMETER','把光分解并测量的仪器'],['TRANSMISSION','信号的发送与传递'],['ASTRONOMICAL','与天文学有关的'],['MICROGRAVITY','航天器中的微弱重力状态']
  ]}
 }
};
window.ORBIT_CONTENT_MODES=Object.assign(window.ORBIT_CONTENT_MODES||{},{
 hangman:{default:'medium',options:[{id:'short',label:'短词 · 3–6 字母'},{id:'medium',label:'中词 · 7–9 字母'},{id:'long',label:'长词 · 10–12 字母'}]}
});
