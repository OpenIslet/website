// Shared pen, washes and biological subjects for the scientific illustrations.
// Only used at the drawing desk. No random numbers or drawing code run on the site.
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';

const pi=Math.PI,tau=pi*2,{cos,sin,abs,sqrt}=Math;
let state=417,uid=0,d='';
function rnd(){state=(1664525*state+1013904223)>>>0;return state/4294967296}
const q=x=>Number(x.toFixed(2)), pt=(x,y)=>q(x)+' '+q(y);
const blue=['#223886','#314eb0','#526fcb','#dfe9ff','#f4f7ff'];
const green=['#095569','#0a6d7f','#2b91a0','#c2e6e7','#ecfbf9'];
const grey=['#53688c','#6f86a1','#819dbc','#e2ebf3','#f2f7f9'];
const rose=['#933d46','#b45458','#c96d66','#f4c3b8','#fff2ea'];
function g(t='',opacity=1){d+='<g transform="'+t+'" opacity="'+q(opacity)+'">'}
function end(){d+='</g>'}
function path(s,fill='none',stroke='none',w=1,opacity=1,other=''){d+='<path d="'+s+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+q(w)+'" opacity="'+q(opacity)+'" '+other+'/>'}
function oval(x,y,r,ry,fill,stroke='none',sw=0,o=1){
 d+='<ellipse cx="'+q(x)+'" cy="'+q(y)+'" rx="'+q(r)+'" ry="'+q(ry)+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+q(sw)+'" opacity="'+q(o)+'"/>'
}
function wash(cols,x=.33,y=.23,r=.9){
 let id='wash'+uid++;d+='<defs><radialGradient id="'+id+'" cx="'+x+'" cy="'+y+'" r="'+r+'">'+cols.map((col,i)=>'<stop offset="'+i/(cols.length-1)+'" stop-color="'+col+'"/>').join('')+'</radialGradient></defs>';return 'url(#'+id+')'
}
function trace(f,n=128){
 let a=''
 for(let i=0;i<n;i++){const t=tau*i/n;let [x,y]=f(t);a+=(i===0?'M':'L')+pt(x,y)}
 return a+'Z'
}
function clip(s){
 const id='clip'+uid++;d+='<defs><clipPath id="'+id+'"><path d="'+s+'"/></clipPath></defs><g clip-path="url(#'+id+')">'
}
// Tiny, directionally weighted deposits of ink. Batching the marks keeps print rendering fast.
function grain(r,n,f,p,weight=1) {
 let a=['','','','','','']
 for(let i=0;i<n;i++){
  let x=rnd()*2-1,y=rnd()*2-1,u=x*x+y*y
  if(u>1.2)continue
  let k=f(x,y,u)
  if(rnd()>k)continue
  let j=Math.floor(rnd()*6),s=(.32+.36*rnd())*weight
  a[j]+='M'+pt(x*r,y*r)+'l'+pt(s*(rnd()-.55),s)+' '
 }
 a.forEach((s,i)=>{if(s)path(s,'none',i>3?'#fff':p[i%3],weight*(.35+.32*(i%3)),[.64,.54,.89,.97,.84,.7][i])})
}
function bean(x,y,r,a,p){
 g('translate('+pt(x,y)+') rotate('+q(a)+') scale('+q(r/10)+')')
 path('M-10 2C-8 -8 8 -9 10 0Q10 7 4 5Q-1 1 -5 6C-7 8 -11 6 -10 2Z',p[3],p[1],1.3,.86)
 path('M-7 3L-5 -2L-3 1L-1 -4L2 0L4 -3L6 2','none',p[1],1.25,.93);end()
}
function cell(x,y,r,p=blue,opts={}){
 const {T=false,rotate=0,rx=1,ry=1,phase=rnd()*tau,irreg=.9}=opts
 const large=r>85,w=large?2:1.53, a=phase
 const R=t=>r*(1+irreg*(.044*sin(3*t+a)+.031*cos(4*t+2*a)+.014*cos(7*t+a)+.008*sin(13*t+a))+(T?.014*cos(27*t+a)+.012*sin(49*t-a):0))
 const ring=(mul,jitter=0)=>trace(t=>{let v=R(t)*mul+jitter*(.4-rnd());return [v*cos(t),v*sin(t)]},T?288:182)
 g('translate('+pt(x,y)+') rotate('+q(rotate)+') scale('+rx+' '+ry+')')
 let frame=ring(1,.55)
 path(frame,wash([p[4],'#ffffff',p[3],p[3]]),p[0],w)
 clip(frame)
 grain(r,Math.round(r*r*(large?1.35:1.48)),(u,v,s)=>.11+.25*(v+1)+.10*u+.13*cos(15*u+5*v)+.31*s,p,large?1.26:.91)
 for(let j=0;j<6;j++){
  g('translate('+pt(r*.7*(rnd()-.5),r*.75*(rnd()-.5))+') rotate('+q(rnd()*90)+')',.4)
  oval(0,0,r*.3,r*.17,p[4],'none',0,.66);end()
 }
 const nx=r*(T?.015:-.05+.18*(rnd()-.5)), ny=r*(T?.04:-.015+.18*(rnd()-.5))
 let nr=r*(T?.687:.39+rnd()*.085)
 // Curved membranes, granules and sparse organelles in the cytoplasm.
 let droplets=[]
 for(let j=0;j<(T?20:Math.floor(.022*r*r+21));j++){
  let t=tau*rnd(),v=(.39+.55*rnd())*R(t),dx=cos(t)*v,dy=sin(t)*v
  if(Math.hypot(dx-nx,dy-ny)<nr+3.6)continue
  let s=(.63+rnd()*1.3)*(large?1.87:.86)
  if(droplets.some(([xx,yy,rr])=>(xx-dx)**2+(yy-dy)**2<(s+rr+1)**2))continue
  droplets.push([dx,dy,s])
  oval(dx,dy,s*1.25,s*1.25,p[4],p[2],large?.7:.34,.93)
  oval(dx,dy+s*.08,s*.76,s*.76,p[j%3],'none',0,.73)
 }
 let m=large?8:4
 for(let i=0;i<m;i++){
  let t=tau*i/m+a,v=(T?.824:.68+.1*rnd())*R(t)
  if(T&&i%2===1)continue
  bean(cos(t)*v,sin(t)*v,(large?.097:.14)*r,t*180/pi+74,p)
 }
 for(let j=0;j<4;j++){
   let v=nr*(1.24+.07*j)
   path('M'+pt(nx-v*.92,ny-v*.37)+'Q'+pt(nx-v*.42,ny-v*1.39)+' '+pt(nx+v*.33,ny-v*.96),'none',p[1],large?1.6:.75,.72)
 }
 // Chromatin shading.
 g('translate('+pt(nx,ny)+') rotate('+q(phase*80)+')')
 const nucleus=(k)=>trace(t=>{let v=k*nr*(1+.027*sin(4*t+a)+(T?.035:.049)*cos(3*t+a)+.012*sin(14*t));return [v*cos(t),.966*v*sin(t)]})
 let core=nucleus(1)
 path(core,wash([p[4],p[3],p[2]]),p[0],large?1.7:1.1)
 clip(core)
 for(let i=0;i<(large?95:29);i++){
  let angle=rnd()*tau,dx=nr*(rnd()*2-1),dy=nr*(rnd()*2-1),w=nr*(.035+.19*rnd())
  path('M'+pt(dx,dy)+'q'+pt(w*sin(angle),w*cos(angle))+' '+pt(1.2*w,-.3*w),'none',i%3===0?'#fff':p[1],large?1.48:.84,.44)
 }
 grain(nr,Math.floor(3.6*nr*nr),(u,v,s)=>.49+.17*v+.2*s+.2*cos(u*13+v*17),p,large?1.18:.9)
 oval(.22*nr,.29*nr,.21*nr,.18*nr,p[1],p[0],.8,.48)
 end();path(nucleus(.935),'none',p[1],.86,.8);end()
 for(let k=1;k<=(large?3:2);k++)path(ring(1-(k+.7)*1.28/r,.87),'none',k===2?'#fff':p[1],k===1?1.2:.9,k===1?.8:.64)
 for(let i=0;i<Math.floor(r*2.6);i++){
  let t=tau*rnd(),s=R(t),dx=cos(t),dy=sin(t)
  path('M'+pt(s*dx,s*dy)+'l'+pt(-dx*3.5,-dy*3.5),'none',p[0],.71,.58)
 }
 end()
 // Irregular contour subtly redrawn as a fine pen line.
 path(ring(.999,1.27),'none',p[0],large?1.73:.89,.81)
 if(T)for(let j=0;j<(large?37:22);j++){
  let angle=tau*(j+.2*rnd())/(large?37:22),w=R(angle)
  if(abs(angle-pi)<.38)continue
  g('rotate('+q(angle*180/pi-90)+') translate(0 '+q(w-1)+') scale('+q(.65+r/208)+')')
  path('M-1.75 0Q-1.2 4 -3.3 8M1.5 0L1.9 5L4 8','none',p[1],2.1)
  if(j%3===0)oval(1,9,1.4,1.4,p[0]);end()
 }
 end()
}
function vessel(s,w,rbc){
 path(s,'none','#9d5557',w+2)
 path(s,'none','#f5d6d2',w)
 path(s,'none','#cf877e',w-6,.88)
 path(s,'none','#ffebe4',w-8)
 path(s,'none','#fffcf8',w*.55,.64)
 path(s,'none','#be7769',w-3,.38,'stroke-dasharray="0.3 4.9" stroke-linecap="butt"')
 rbc.forEach(([x,y,a,r=1])=>{
  g('translate('+pt(x,y)+') rotate('+a+') scale('+q(r*w/35)+')')
  oval(0,0,12.5,7.55,'#f6c1b7','#ab4e48',1)
  oval(0,0,8.9,5.6,'#cb6f68','none',0,.61)
  oval(0,0,5.9,3.2,'#fbd4c4','#a44b3e',.6,.83)
  path('M-8.3 -4.1Q-3 -7 3 -6','none','#fff7ee',1.1);end()
 })
}

// Start a new drawing. Each seed is independent of the order of the plates.
function begin(seed, width=720, height=500, density=3) {
  state=seed;
  uid=0;
  d=`<svg xmlns="http://www.w3.org/2000/svg" width="${width*density}" height="${height*density}" viewBox="0 0 ${width} ${height}" fill="none" stroke-linecap="round" stroke-linejoin="round">`;
}
async function save(name, width=1656, folder='public/problem') {
  mkdirSync(folder,{recursive:true});
  const raw=d+'</svg>';
  await sharp(Buffer.from(raw),{limitInputPixels:false}).resize({width}).webp({quality:91,alphaQuality:96,effort:5}).toFile(folder+'/'+name+'.webp');
  console.log(name, Math.round(raw.length/1024)+'K paths');
}
export { begin,save,pi,tau,rnd,q,pt,blue,green,grey,rose,g,end,path,oval,wash,trace,clip,grain,cell,vessel };
