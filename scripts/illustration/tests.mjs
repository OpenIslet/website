import { begin, pi, tau, rnd, q, pt, blue, green, rose, path, oval, cell, trace, clip, grain, vessel, wash, end } from './ink.mjs';
import { place, publish, cluster, lymphocyte, phagocyte, marker, antibody, oxygen, arrow, amber, spark } from './subjects.mjs';
const {cos,sin}=Math;

// The familiar insulin/granule diagram on the chapter heading is paired
// with a live SVG schematic of the two time courses (Test 1).
begin(735,328,172);
cell(80,86,65,blue,{phase:2,irreg:.4});
for(const a of [-.6,0,.6])marker(80+64*cos(a),86+64*sin(a),a*180/pi);
lymphocyte(254,86,55);
antibody(176,56,-74,.91);
antibody(171,121,-116,.91);
path('M163 79L177 86L163 93M177 86H202','none',green[0],4.5);
await publish('donor',720);

begin(731,328,172);
for (const [x,y,r] of [[32,82,15],[58,57,11],[81,93,8],[33,117,7],[64,117,5],[22,44,4],[55,84,5],[90,71,5]]){
  const shape=trace(t=>[x+r*(cos(t)+.15*sin(4*t)),y+r*(sin(t)+.13*cos(3*t))]);
  path(shape,wash([blue[4],blue[3],blue[2]]),blue[0],1.6);
  path('M'+pt(x-.45*r,y+.14*r)+'q'+pt(.17*r,-.59*r)+' '+pt(.69*r,-.46*r),'none',blue[1],1.4);
}
phagocyte(144,86,.82);
lymphocyte(274,86,40);
marker(186,87,0);
path('M205 78L215 87L205 96M215 87H235','none',green[0],4.5);
await publish('debris',720);

// Three separate first-hour risks. A granular lymphocyte, a phagocyte
// reaching around fragments, and a loose fibrin mesh with red cells.
begin(144,180,156);
lymphocyte(86,78,56,-160);
for(let i=0;i<18;i++){
  const a=(i-9)*.111, r=46+3.8*cos(i*8);
  oval(86+r*cos(a),78+r*sin(a),2.7,2.7,green[1],green[4],.8);
}
await publish('killer',450);
begin(387,180,156);
phagocyte(88,78,1.02);
for (let i=0;i<4;i++)oval(141+i*4,50+sin(i*1.8)*11,3,3,blue[2],blue[0],1);
await publish('phagocyte',450);
begin(495,180,156);
const fibre=()=>{
  const a=rnd()*tau, b=a+2.2+rnd()*1.8;
  const [x,y]=[90+cos(a)*77,78+sin(a)*68];
  path('M'+pt(x,y)+'Q'+pt(74+76*rnd(),64+50*rnd())+' '+pt(90+cos(b)*77,78+sin(b)*68),'none',rose[Math.floor(3*rnd())],.6+.72*rnd(),.69);
};
for(let i=0;i<46;i++)fibre();
for(const [x,y,a] of [[67,43,-18],[123,65,48],[89,118,12],[61,88,25]]){
  place(x,y,1,a);
  oval(0,0,24,15,wash([rose[3],rose[4],rose[2]]),rose[0],1.65);
  oval(0,-1,16,9.2,wash(['#f9a49b',rose[2],rose[4]]),rose[1],.92);
  path('M-19 -5Q-14 -10 1 -12','none','#fff',2.4);end();
}
for(let i=0;i<15;i++)fibre();
for(const [x,y] of [[42,58],[89,71],[117,34],[134,101],[61,116],[87,25]])spark(x,y,5.1);
await publish('clot',450);

// Two enlargements of the same beta cell, first within the cytoplasm
// and then at the membrane. The amber and blue shapes are schematic.
function proteinPair(x,y,scale){
  place(x,y,scale,10);
  const shield='M10 8C11 20 -8 24 -15 12C-21 3 -18 -12 -7 -16Q8 -22 12 -9L3 -5Q0 -1 3 5Z';
  path(shield,wash(['white',blue[3],blue[2]]),blue[0],1.05);
  clip(shield);
  grain(22,2000,(u,v,d)=>.15+.55*d,blue,.36);
  for(let i=0;i<5;i++)path('M'+pt(-14+i*.98,-6)+'q-3 15 14 20','none',blue[0],.31,.68);
  end();
  path('M4 -4L11 -7Q13 -14 19 -10Q27 -7 21 0C26 8 16 15 10 7L4 4Q1 0 4 -4Z',wash([amber[4],amber[3],amber[2]]),amber[0],1);
  path('M11 -2Q14 -7 17 -7','none','white',1.3);
  path('M11 3Q14 7 19 5','none',amber[1],.5);
  end();
}
for(const inside of [true,false]){
  begin(481,328,172);
  cell(79,86,68,blue,{irreg:.27,phase:.6});
  const x=inside?119:154, y=86;
  if(inside){
    for(const [u,v] of [[119,86],[103,49],[96,132]]) proteinPair(u-1,v,.47);
  }else{
    for(const a of [-.62,0,.62])marker(79+67*cos(a),86+67*sin(a),a*180/pi,true);
  }
  oval(x,y,16,16,'none',blue[0],1.45);
  path('M'+pt(x+6,y-15)+'L220 23M'+pt(x+6,y+15)+'L220 149','none',blue[1],1.15,.94,'stroke-dasharray="3 4"');
  const lens=trace(t=>[248+68*cos(t),86+68*sin(t)]);
  path(lens,blue[4]);
  clip(lens);
  if(inside){
    place(248,86);grain(70,8800,(u,v,d)=>.09+.37*d,blue,1.12);end();
    proteinPair(242,86,2.55);
  }else{
    cell(126,86,101,blue,{irreg:0,phase:.6});
    cell(364,86,96,green,{T:true,irreg:.25,phase:.8});
    for(const v of [47,86,125]){
      const u=126+Math.sqrt(101**2-(86-v)**2);
      marker(u,v,(v-86)*.54,true);
      path('M'+pt(u+18,v+(v-86)*.16)+'l10 '+(86-v)*.16+'H'+q(273+Math.abs(v-86)*.17),'none',green[0],4.1);
    }
  }
  end();
  path(lens,'none',blue[0],1.65);
  await publish(inside?'inside':'surface',720);
}

begin(716,328,172);
// Cross-section with the oxygen source between the two cell layers.
vessel('M94 13Q128 14 123 54',15,[]);
vessel('M120 27Q142 14 165 26',13,[]);
vessel('M204 108Q170 126 181 155',15,[]);
vessel('M179 129Q151 138 140 123',13,[]);
for(const [x,y,r] of [[52,39,32],[192,43,28],[271,41,32],[64,131,31],[232,130,28],[290,129,24]])cluster(x,y,r);
path('M18 86Q102 78 165 86T310 86','none',blue[0],14);
path('M18 86Q102 78 165 86T310 86','none',blue[3],11.5);
for(let i=0;i<36;i++)oval(20+8*i,86-4*sin(i*pi/18),2.6,2.6,blue[2]);
for(const [x,y] of [[99,61],[151,46],[163,66],[232,31],[226,66],[29,112],[115,112],[118,147],[155,108],[206,153],[267,109],[98,131]])oxygen(x,y,.85);
await publish('supply',720);

begin(793,328,172);
// Keep the proposed switch separate from physical retrieval.
cell(71,86,54,blue,{irreg:.5});
for(const [x,y,a] of [[45,67,48],[99,78,-30],[67,117,5]]){
  place(x,y,.7,a);
  for(const z of [0,180]){
    place(0,0,1,z);
    path('M5 0Q10 -12 17 -7Q26 -2 17 7Q8 12 5 0Z',blue[3],blue[0],2);
    end();
  }
  oval(0,0,5,5,amber[3],amber[0],1.9);end();
}
arrow(144,86,43,0,blue[1]);
// Irregular remnants with a disintegrating edge rather than a fresh colony
// of small intact cells. Fragments thin out from left to right.
for(const [i,[x,y,r]] of [[213,48,19],[225,92,24],[202,122,12],[250,52,10],[250,121,16],[276,88,10],[286,43,7],[270,145,5],[227,142,7],[195,79,6],[249,23,6]].entries()){
  place(x,y,1,39*i);
  const chip=trace(t=>{
    const f=r*(.86+.14*sin(3*t)+.15*sin(5*t+2*i)+.04*sin(13*t));
    return [f*cos(t),.87*f*sin(t)];
  });
  path(chip,wash(['white',blue[3],'#91a8e6']),blue[0],1.55);
  clip(chip);
  grain(r*1.25,r*r*2.5,(u,v,d)=>.26+.63*d,blue,1.04);
  if(r>12)path('M'+pt(-.63*r,.3*r)+'q'+pt(.55*r,-1.1*r)+' '+pt(1.2*r,-.46*r),'none',blue[1],r*.16,.73);
  end();end();
}
for(let i=0;i<95;i++){
  const x=241+74*rnd(),y=17+rnd()*136;
  const r=.55+2.1*rnd();
  oval(x,y,r,r*.85,blue[1+i%3],blue[0],.55,.65);
}
await publish('switch',720);
