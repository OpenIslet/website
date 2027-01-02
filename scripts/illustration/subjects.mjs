// The plates share a key: endocrine tissue in indigo, immune cells in teal,
// capillaries in red. Oxygen is a pair of dots. Gold denotes a local stimulus.
import { save, pi, tau, rnd, pt, q, blue, green, grey, rose, g, end, path, oval, wash, trace, clip, grain, cell, vessel } from './ink.mjs';
const {cos,sin}=Math;
export const amber=['#893d13','#bc571f','#e99345','#ffda9a','#fffaf0'];
export const publish=(name,w=936)=>save(name,w,'public/research-art');
export const place=(x,y,scale=1,angle=0)=>g('translate('+pt(x,y)+') rotate('+q(angle)+') scale('+q(scale)+')');

export function cluster(x,y,r) {
  // Same orientation makes it possible to track the graft between plates.
  place(x,y,r/62);
  const tissue=[[2,-37,24],[-29,-25,22],[31,-20,25],[-32,12,25],[25,24,25],[-6,36,21],[0,-5,28]];
  for(const [i,[u,v,size]] of tissue.entries())
    cell(u,v,size,i===0||i===3?grey:blue,{rotate:72*i,irreg:.8,ry:1.03});
  end();
}
export function lymphocyte(x,y,r,rotate=0){
  cell(x,y,r,green,{T:true,rotate,irreg:.65});
}
export function oxygen(x,y,s=1) {
  place(x,y,s,-33);
  oval(-3.4,0,5.1,5.1,'#90d7d4',green[0],1.35);
  oval(3.4,0,5.1,5.1,'#d5f6ef',green[0],1.35);
  oval(2,-1.6,1.75,1.3,'white');end();
}
export function capillary(x,y,height=148) {
  place(x,y,height/148);
  vessel('M3 -63 C-26 -8 30 8 2 63',25,[[-2,-48,106],[-5,-21,78],[4,1,68],[10,28,96],[6,52,116]]);
  end();
}
export function spark(x,y,r=5) {
  path(trace(t=>{const v=r*(1+.34*cos(5*t));return [x+v*cos(t),y+v*sin(t)]},35),amber[3],amber[0],1.2);
  oval(x-.18*r,y-.31*r,.4*r,.19*r,'white');
}
export function antibody(x,y,angle=0,size=1) {
  place(x,y,size,angle);
  const yShape='M-13 -16L0 -1L13 -16M0 -1V17';
  path(yShape,'none',green[0],6.6);
  path(yShape,'none','#97dcca',2.7);
  path('M-11 -16L-14 -19M11 -16L14 -19','none',green[0],5);
  end();
}
export function marker(x,y,angle,signal=false){
  place(x,y,1,angle);
  path('M-3 0H10','none',blue[0],4);
  path('M-3 -.5H11','none',blue[3],1.5);
  if(signal) {
    path('M7 0Q5 -10 14 -10Q14 -4 19 0Q14 4 14 10Q5 10 7 0Z',blue[3],blue[0],1.6);
    oval(15,0,2.8,3,blue[1]);
  } else {
    path('M8 -7Q17 -10 18 0Q17 10 8 7Z',rose[3],rose[0],1.9);
    path('M11 -4Q14 -3 14 2','none','#fff7ee',1.7);
  }
  end();
}
export function pill(x,y,size,angle){
  place(x,y,size,angle);
  const body='M-16 -10H16A10 10 0 0 1 16 10H-16A10 10 0 0 1 -16 -10Z';
  path(body,'white',blue[0],1.8);
  clip(body);
  path('M0 -11Q5 0 0 11H28V-11Z',blue[2],blue[0],1.1);
  for(let i=-27;i<27;i+=1.5)
    path('M'+pt(i,11)+'l5 '+(-6-2*rnd()),'none',blue[0],.65,.65);
  path('M-19 -5H19','none','#fff',2,.8);
  end();end();
}
export function dish(x,y,scale=1) {
  place(x,y,scale);
  path('M-92 -9V16C-92 57 92 57 92 16V-9Z',wash(['white','#d5e6fb','white','#deeafb']),blue[0],2);
  for(let i=0;i<4;i++)path('M-91 '+(8+2*i)+'c2 39 180 39 182 0','none',blue[i%3],.85,.74);
  for(let i=-90;i<=90;i+=2){
    const dy=32*Math.sqrt(1-(i/92)**2);
    path('M'+pt(i,dy-8)+'v21','none',blue[1],.6,(.24+.2*Math.abs(i/92))*rnd());
  }
  oval(0,-9,92,31,blue[4],blue[0],1.8);
  oval(0,-8,88,28,wash(['white','#ecf5ff','#beceec']),blue[1],1.1);
  for(const [u,v,r] of [[-58,-13,8],[5,-22,8],[-26,-7,12],[42,-10,14],[1,4,10],[-54,3,6],[68,-13,7]]){
    for(let a=0;a<6;a++){
      const dx=u+cos(a*1.26)*r*.54,dy=v+sin(a*1.26)*r*.43;
      oval(dx,dy,.4*r,.32*r,blue[3],blue[0],.92);oval(dx,dy,.15*r,.13*r,blue[2]);
    }
  }
  path('M-68 19Q-59 23 -29 25M64 19Q83 16 85 7','none','white',3);
  end();
}
export function arrow(x,y,dx,dy=0,col=blue[0]) {
  place(x,y,1,Math.atan2(dy,dx)*180/pi);
  const n=Math.hypot(dx,dy);
  path('M0 0H'+q(n-4),'none',col,1.9,1,'stroke-dasharray="4 5"');
  path('M'+pt(n-8,-5)+'l8 5l-8 5','none',col,2.3);end();
}

// An irregular, ruffled silhouette and eccentric kidney-shaped nucleus
// distinguish a phagocyte from the round lymphocytes even in greyscale.
export function phagocyte(x,y,scale=1){
  place(x,y,scale);
  const wall=trace(t=>{
    const r=51+7*sin(4*t)+4*cos(9*t)+9*Math.pow(Math.max(0,cos(7*t+.4)),5)+1.4*sin(40*t);
    return [r*cos(t),r*sin(t)];
  },290);
  path(wall,wash([green[4],'#fff',green[3],'#8bc9ca']),green[0],2.35);
  clip(wall);
  grain(66,6600,(u,v,s)=>.14+.45*s+.2*v,green,1.1);
  for(let i=0;i<22;i++){
    const t=tau*rnd(),r=31+13*rnd(),w=1.2+4*rnd();
    oval(r*cos(t),r*sin(t),w,w,green[4],green[1],.9,.96);
    oval(r*cos(t)+.4,r*sin(t)+.4,w*.55,w*.5,green[i%3],'none',0,.5);
  }
  const n='M-23 0C-21 -21 3 -29 19 -12C30 -1 21 8 10 5C-5 0 5 24 -13 23Q-30 19 -23 0Z';
  path(n,wash([green[3],green[2]]),green[0],1.65);
  clip(n);grain(34,2900,()=>.77,green);end();
  end();end();
}
