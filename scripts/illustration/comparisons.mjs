import { begin, pi, rnd, pt, blue, green, grey, rose, path, oval, cell, trace, clip, wash, end } from './ink.mjs';
import { place, publish, cluster, lymphocyte, marker, oxygen, capillary, pill, dish, amber, spark } from './subjects.mjs';
const {cos,sin}=Math;

// A magnified islet at right stays in place as the scene changes at left.
begin(303,400,152);
dish(107,90,.92);
path('M151 71L271 15M151 87L271 136','none',grey[1],1.4,.94,'stroke-dasharray="3 5"');
oval(151,79,15,11,'none',blue[0],1.6);
cluster(303,76,69);
await publish('culture',800);

begin(303,400,152);
cluster(303,76,69);
lymphocyte(157,78,59,178);
for(const [x,y,a] of [[246,49,173],[239,77,180],[249,101,188]]) {
  marker(x,y,a);
  place(x,y,1,a);
  path('M17 -7L23 0L17 7M23 0H39','none',green[0],3.6);end();
}
await publish('contact',800);

function medicine(){
  // Glass dispensing bottle, ribbed lid and two loose capsules.
  place(99,82,.93);
  const flask='M-25 -38V-30Q-40 -24 -40 -12V50Q-40 65 0 65Q40 65 40 50V-12Q40 -24 25 -30V-38Z';
  path(flask,wash(['white','#f2f6ff','#bac8ee']),blue[0],2);
  clip(flask);
  for(let i=-39;i<40;i+=1.3)
    path('M'+pt(i,-39)+'v103','none',blue[1],.8,.1+.4*(i/40)**4);
  oval(0,54,38,8,'none',blue[1],1);
  path('M-42 -9Q0 3 42 -9V42Q0 55 -42 42Z','#fff',blue[0],1.3);
  for(let y=9;y<=34;y+=6)
    path('M-25 '+y+'q24 4 49 0','none',blue[2],y===9?3:1.25,.75);
  path('M-29 -28V50','none','#fff',5,.75);end();
  path('M-32 -59V-37Q0 -28 32 -37V-59Z',blue[3],blue[0],1.6);
  for(let x=-30;x<=30;x+=2.3) path('M'+pt(x,-56-4*(x/30)**2)+'v21','none',blue[0],.94);
  oval(0,-59,32,6,'white',blue[0],1.7);
  end();
  pill(156,115,1.14,-38);pill(141,141,.97,7);
}

begin(57,456,160);
medicine();
for(const [x,y,r] of [[251,45,28],[246,123,19],[401,100,25]])lymphocyte(x,y,r);
cluster(325,85,56);
for(const [x,y] of [[171,60],[197,49],[211,80],[260,88],[187,105],[300,26],[392,52],[284,132],[367,137],[410,63]])
  oval(x,y,3.1,3.1,blue[2],blue[0],.75);
await publish('medication');

begin(57,456,160);
cluster(325,85,56);
lymphocyte(108,78,59,180);
for(const [x,y,a] of [[279,57,203],[271,85,180],[288,130,152],[322,38,265],[372,68,-20],[367,120,35]])
  marker(x,y,a,true);
// A close-up of a proposed local signal, with no outcome arrow.
path('M191 59L265 80M190 115L265 89','none',grey[1],1.1,1,'stroke-dasharray="2 5"');
oval(207,88,36,36,'white',blue[0],1.35);
place(207,88,1.81);
clip(trace(t=>[19*cos(t),19*sin(t)]));
oval(32,0,23,23,blue[3],blue[0],1.5);
marker(9,0,180,true);
end();end();
await publish('local');

function oxygenTrail(){
  capillary(85,80,131);
  for(const [x,y] of [[105,31],[111,72],[119,109],[139,51],[142,87],[145,129],[171,69],[163,27],[176,110],[207,91],[201,47],[229,65],[235,113]])
    oxygen(x,y,.93);
}
begin(222,456,160);
oxygenTrail();
// Interlacing fibres over a separate, perforated membrane. Fewer pairs
// cross the boundary, without declaring what happened to a particular device.
place(326,80);
for(let n=0;n<17;n++){
  const r=60+rnd()*11;
  const fibre=trace(t=>{const a=r+3.3*sin(8*t+n)+2.3*sin(4*t+n);return [1.27*a*cos(t),a*sin(t)]},214);
  path(fibre,'none',n%2?rose[1]:rose[2],n%3===0?1.65:1,.74);
}
oval(0,0,73,56,blue[4],blue[0],4.3);
oval(0,0,73,56,'none',blue[3],2);
cluster(2,0,48);oxygen(-53,9,.75);end();
await publish('scarring');

begin(222,456,160);
oxygenTrail();
cluster(303,47,38);cluster(277,116,36);cluster(378,85,48);
for (const [x,y] of [[255,32],[279,74],[319,98],[320,122],[355,36],[389,142],[334,62],[256,87]])
  oxygen(x,y,.88);
await publish('diffusion');

for(const active of [false,true]){
  begin(92,456,160);
  lymphocyte(110,81,58,176);
  cell(336,80,65,blue,{phase:2,irreg:.38});
  for(const [x,y,r] of [[178,52,4],[172,96,5],[197,126,5],[198,78,6],[215,40,5],[228,110,6],[237,69,4],[257,88,5],[263,37,4],[278,127,6]])
    spark(x,y,r);
  if(active){
    // The callout shows a change of state, not a barrier around the cell.
    for(let i=0;i<5;i++){
      const a=pi+(i-2)*.33;
      marker(336+63*cos(a),80+63*sin(a),a*180/pi,true);
    }
    for(let i=0;i<7;i++){
      const a=pi+(i-3)*.29;
      const x=336+44*cos(a),y=80+44*sin(a);
      path('M'+pt(x-2,y-5)+'q-7 7 0 10l7 -2l-3 -5Z',blue[2],blue[0],1.25);
    }
  }
  await publish(active?'response':'inflammation');
}

// Keep the recipients identical. The second illustration offers multiple
// starting sources, with no suggestion that an individual match succeeded.
for (const many of [false,true]) {
  begin(118,456,160);
  const recipients=[[305,31,22],[380,80,33],[305,129,22]];
  for(const [x,y] of recipients){
    const from=many ? 456-x : 104;
    path('M'+pt(from,many?y:82)+'L'+pt(x,y),'none',grey[1],1.6,1,'stroke-dasharray="3 5"');
  }
  for(const [x,y,r] of recipients){
    lymphocyte(x,y,r);
    for(let j=-1;j<=1;j++){
      const u=x-(r+11)*cos(j*.59),v=y+(r+11)*sin(j*.59);
      if(y===31)oval(u,v,4.4,4.4,green[3],green[0],1.4);
      else path(trace(t=>[u+5*cos(t),v+5*sin(t)],y===80?3:4),y===80?amber[3]:blue[3],y===80?amber[0]:blue[0],1.3);
    }
    if(many)cluster(456-x,y,1.25*r);
  }
  if(!many)cluster(104,82,71);
  await publish(many?'options':'one-design');
}
