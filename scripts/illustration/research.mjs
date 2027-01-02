// Small engraved illustrations. All text is set separately in HTML.
import { begin, pi, rnd, q, pt, blue, green, path, oval, clip, wash, end } from './ink.mjs';
import { place, publish, cluster, capillary, oxygen, amber } from './subjects.mjs';
const [navy,pen,ink,light,paper]=blue;

function metal(s,weight=1.7) {
  path(s,wash(['white',paper,light,'#bacbed']),navy,weight);
  clip(s);
  for(let i=-166;i<276;i+=2.2){
    const y=rnd()*135;
    path('M'+pt(i,-50)+'l-64 240M'+pt(i-y*.26-11,y)+'l-3 13','none',ink,.57,.2+.3*rnd());
  }
  end();
}
function button(x,y,r,p=blue){
  oval(x,y,r,r,wash(['white',p[3],p[2]]),p[0],1.3);
  oval(x-r*.21,y-r*.32,r*.33,r*.22,'white','none',0,.72);
}
function document(x,y,angle=0,scale=1,detail='text'){
  place(x,y,scale,angle);
  const s='M-42 -56H26L42 -40V56H-42Z';
  path(s,'white',navy,1.7);
  path('M26 -56V-40H42L26 -56',light,navy,1.15);
  path('M-38 -52V52H37','none',light,1.5);
  path('M-30 -40H12','none',navy,3.4);
  for(let y=-30;y<49;y+=6){
    if(detail==='cells' && y>-25 && y<29)continue;
    if(detail==='excluded' && y>-25)continue;
    path('M-30 '+y+'h'+q(44+15*rnd()),'none',ink,1.33,.86);
  }
  if(detail==='cells')cluster(0,0,26);
  if(detail==='excluded'){
    oval(0,-8,17,17,'white',amber[0],1.9);
    for(const a of [-43,43]){
      place(0,-8,1,a);path('M-10 0H10','none',amber[1],4);end();
    }
  }
  end();
}
function lens(x,y,r=41,angle=-35){
  place(x,y,r/41,angle);
  metal('M-4 41H4V49H-4Z');
  metal('M-6 48H6L8 97Q8 109 0 109T-8 97Z');
  for(let i=0;i<4;i++)path('M-5 '+(50+i*2)+'h10','none',pen,1);
  path('M-4 61V99','none','white',2);
  for(let i=0;i<20;i++)path('M3 '+(61+i*2)+'h3','none',pen,.9,.68);
  oval(0,0,40,40,'none',navy,6.2);
  oval(0,0,40,40,'none',light,3.2);
  path('M-31 -7Q-27 -25 -9 -30','none','white',3.3);
  end();
}

// One claim traced to its exact line, rather than an anonymous pile of sources.
begin(215,276,146);
document(78,78,-11,.93);document(96,72,3);
path('M66 71H135','none','#ffd481',6);
oval(153,63,43,43,'white',navy,1);
for(let i=-2;i<=2;i++){
  const r=i===0?41:i===1||i===-1?37:30;
  if(!i)path('M114 63h78','none','#ffda97',9);
  path('M'+pt(153-r,63+i*10)+'h'+2*r,'none',navy,2.3,.82);
}
lens(153,63,46,-56);
await publish('source',648);

// Card file: the decision stays available to the next reader.
begin(475,276,146);
metal('M44 52L84 28H218L194 71Z');
document(125,73,-14,.89);
document(164,64,9,.98,'excluded');
metal('M185 72L222 43V104L185 132Z');
for(let i=0;i<34;i++)path('M'+pt(187+i,75-i*.74)+'v54','none',ink,1,.56);
metal('M40 72H187V133H40Z');
path('M44 77H183V128H44Z',paper,ink,.94);
for(let i=0;i<55;i++)path('M'+pt(47+i*2.41,125)+'l7 -11','none',pen,.7,.52);
metal('M78 93H151V112H78Z');
path('M84 97H145V108H84Z','white',navy,1);
path('M94 102H133','none',ink,1.5);
for(const x of [51,175])button(x,85,2.6);
await publish('archive',648);

// Balance two proposals without turning symbolic marks into outcome counts.
begin(884,276,146);
for(const x of [62,214]){
  path('M'+pt(x,36)+'l-44 65h88Z','none',pen,1.35);
  document(x-3,79,x===62?-12:12,.46,x===62?'cells':'text');
  metal('M'+pt(x-45,100)+'q45 37 90 0Z');
  path('M'+pt(x-39,103)+'q39 24 78 0','none',ink,1.2);
}
metal('M132 35H144L147 120H129Z');
for(let i=0;i<4;i++)path('M'+pt(134+i*3,47)+'v67','none',pen,.98,.61);
metal('M60 34Q112 33 138 21Q164 33 216 34V38H60Z');
metal('M94 133V127L119 122L126 115H150L157 122L182 127V133Z');
path('M96 129H180','none',pen,1.4);
for(const x of [62,214])button(x,35,4);
button(138,33,10);button(138,14,5);
await publish('weigh',648);

function book(){
  for(let i=6;i>=0;i--){
    for(const side of [-1,1]){
      place(0,i*1.7);
      const s='M0 0q'+pt(34*side,-19)+' '+pt(85*side,-10)+'l'+pt(5*side,80)+'q'+pt(-56*side,-9)+' '+pt(-90*side,7)+'Z';
      path(s,i===0?'white':light,navy,i===6?2.2:1.16);
      if(!i)for(let k=0;k<10;k++){
        const l=53+12*rnd();
        path('M'+pt(10*side,8+k*6.45)+'q'+pt(27*side,-10)+' '+pt(side*l,-6),'none',k===0?navy:ink,k===0?2.6:1.1);
      }
      end();
    }
  }
}
begin(923,276,146);
place(117,41,1.02,-4); book();end();
place(145,103,1,47);
metal('M-5 -34L-11 -23L0 0L11 -23L5 -34Z');
path('M0 -21V-2','none',navy,1.5);
button(0,-20,2.5);
metal('M-7 -33L-10 -99Q-9 -113 0 -115Q9 -113 10 -99L7 -33Z');
for(let i=-3;i<=3;i++)path('M'+pt(2*i,-37)+'l'+pt(.55*i,-67),'none',pen,.96,.85);
for(let i=0;i<4;i++)path('M-8 '+(-39+i*2)+'h16','none',navy,1);
end();
path('M65 106q28 -21 10 0t24 -5q9 -5 1 4t11 -1','none',navy,1.6);
await publish('credit',648);

// The five checks are ways of examining a design, not a progress score.
begin(231,276,146);
document(63,75,-4,.94,'cells');
const links=[[104,70],[147,48],[161,106],[196,23],[193,73],[235,52],[229,119]];
for(const [a,b] of [[0,1],[0,2],[1,3],[1,4],[2,4],[2,6],[3,5],[4,5],[4,6],[5,6]])
  path('M'+pt(...links[a])+'L'+pt(...links[b]),'none',pen,1.7);
links.slice(1).forEach(([x,y],i)=>button(x,y,i===3?13:8,i%2?green:blue));
await publish('studies',624);

begin(251,276,146);
function strand(x,k){return 67+Math.sin(x*.045+k)*32}
for(let x=22;x<=242;x+=6){
  const a=strand(x,0),b=strand(x,pi),c=(a+b)/2;
  path('M'+pt(x,a)+'V'+c,'none',pen,2);
  path('M'+pt(x,c)+'V'+q(b),'none',green[1],2);
}
for(let i=0;i<4;i++){
  for(const j of [0,1]){
    const k=(i+j)%2;
    let s='';
    for(let x=20+i*56;x<=20+(i+1)*56;x++)s+=(s?'L':'M')+pt(x,strand(x,k*pi));
    const p=k?green:blue;
    path(s,'none',p[0],7.5);path(s,'none',p[3],4.8);path(s,'none',p[1],1);
  }
}
lens(137,66,49,-54);
await publish('sequence',624);

begin(857,276,146);
metal('M107 134L115 130H162L169 134ZM128 108H148V131H128Z');
metal('M37 10H237Q242 10 242 15V108Q242 114 236 114H40Q34 114 34 108V15Q34 10 37 10Z');
path('M41 17H235V101H41Z','white',navy,1.5);
for(let i=0;i<14;i++)path('M'+pt(50+i*13.8,18)+'v82','none',ink,.7,.25);
for(let i=0;i<7;i++)path('M42 '+(20+i*13)+'h192','none',ink,.7,.25);
button(138,107,2.1);
capillary(65,58,67);cluster(171,59,41);
for(const [x,y] of [[86,38],[96,65],[108,48],[117,82],[143,72],[120,30]])oxygen(x,y,.73);
await publish('simulation',624);

// Compact plates beside the three commitments.
begin(928,110,100);
place(54,30,.54);book();end();
await publish('open',264);
begin(335,110,100);
metal('M55 5Q72 18 92 19Q93 76 55 94Q16 76 18 19Q41 18 55 5Z');
path('M55 14Q72 25 84 25Q84 69 55 85Q27 68 26 25Q42 24 55 14Z','white',navy,1.5);
cluster(55,47,24);
await publish('safety',264);
begin(533,110,100);
for(let i=0;i<3;i++)document(39+i*16,57-i*6,-12+i*12,.59,i===2?'cells':'text');
await publish('versions',264);
