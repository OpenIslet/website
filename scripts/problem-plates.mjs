// Original two-ink scientific plates for /problem. Rebuild from the site root with
// node scripts/problem-plates.mjs. Coordinates are for annotation, not measurements.
import sharp from 'sharp';
import {mkdirSync} from 'node:fs';
const out = 'public/problem';
mkdirSync(out,{recursive:true});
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
function begin(s){state=s;uid=0;d='<svg xmlns="http://www.w3.org/2000/svg" width="2160" height="1500" viewBox="0 0 720 500" fill="none" stroke-linecap="round" stroke-linejoin="round">'}
async function save(name,width=1656){
 const raw=d+'</svg>'
 const file=out+'/'+name+'.webp'
 await sharp(Buffer.from(raw),{limitInputPixels:false}).resize({width}).webp({quality:91,alphaQuality:96,effort:5}).toFile(file)
 console.log(name, Math.round(raw.length/1024)+'K paths')
}
async function islet(){
 begin(705)
 // A capillary winds in and out of an irregular human islet. Cell ratios are schematic.
 vessel('M49 334 C136 363 176 244 232 170 C291 93 383 171 519 308 Q615 403 681 359',34,[[76,338,-2],[143,300,-41],[183,242,-59],[556,341,34],[622,369,6],[664,365,-12]])
 g('translate(349 246) rotate(-15)')
 const outline=trace(t=>[188*cos(t)*(1+.045*sin(6*t)),179*sin(t)*(1+.04*sin(5*t))])
 path(outline,'#eef4fc','#7797b5',1.4,.83)
 end()
 // Distinct outlines and densities on each plane.
 const cells=[[213,183,39,0],[246,148,42,1],[288,100,32,0],[336,103,38,1],[397,114,41,0],[447,141,31,1],[475,198,47,0],[504,252,36,0],[476,306,44,1],[443,350,38,0],[397,385,34,1],[335,383,48,0],[282,360,42,0],[238,332,37,1],[199,284,43,0],[191,229,34,1],[255,259,42,1],[404,300,49,0],[318,325,41,1],[434,245,44,0],[383,177,44,0],[318,173,39,0],[262,196,51,0],[247,295,40,0],[303,266,42,1],[361,248,49,0]]
 cells.forEach(([x,y,r,m],i)=>cell(x,y,r,m?grey:blue,{rotate:(i*38)%360,rx:i%2?1.02:.95,ry:.91+.15*(i%3),irreg:1.13}))
 vessel('M150 294 C197 218 206 317 280 316 C372 319 362 204 418 180 Q435 170 450 164',25,[[177,271,-15],[217,290,42],[255,314,21],[300,314,-18],[343,280,-49],[367,231,-60],[401,192,-42]])
 cell(541,134,54,green,{T:true,rotate:-33,irreg:.71})
 const moments=[[501,159,504,155],[506,164,510,160],[511,170,516,166]]
 for(let [x,y,u,v]of moments){path('M'+pt(x,y)+'L'+pt(u,v),'none',blue[0],3);path('M'+pt(u,v)+'l4 -4','none',green[0],3)}
 await save('human-islet',1800)
}
async function release(){
 begin(572)
 vessel('M58 107 C216 31 450 154 662 86',51,[[105,88,-13],[160,85,7],[258,95,19],[333,102,-2],[385,110,12],[516,111,6],[614,99,-16]])
 cell(351,318,129,blue,{irreg:.42,phase:3})
 for (let i=0;i<7;i++){
  let x=283+9*sin(i*2.1),y=122+16.5*i
  path(trace(a=>[x+7*cos(a),y+7*sin(a)],6),'#ffdd8f','#985011',1.73)
 }
 for(let j=0;j<4;j++){
  let x=382+j*9,y=193+4*j
  oval(x,y,6.2,6.2,'#fff',blue[0],1.4)
  oval(x,y,3.4,3.4,blue[1])
 }
 for(let i=0;i<24;i++){
  let y=183-i*3.75,x=404+sin(i*.81)*(.31*i+7)+i*3
  oval(x,y,3.8,3.8,blue[i%2],'#fff',.8)
 }
 await save('insulin-release',1440)
}
async function recognise(){
 begin(867)
 cell(199,258,135,blue,{irreg:.3,phase:1.55,ry:.98})
 cell(513,268,125,green,{T:true,phase:.9,irreg:.45})
 // Diagrammatic class-I peptide complex and a cognate T-cell receptor.
 for(let [y,k]of [[201,.66],[313,.72],[258,1]]){
  let x=k===1?333:324,offset=k===1?0:15
  g('translate('+pt(x,y)+')')
  path('M-4 -4L11 -4Q7 -16 20 -17L27 -17Q34 -17 33 -9L26 -5L26 6L33 9Q35 19 24 18Q8 19 11 4H-4Z','#dce5ff',blue[0],2.35)
  path('M30 -10Q41 0 30 11','none','#9e4400',7)
  path('M30 -10Q41 0 30 11','none','#ffbd57',3.5)
  g('translate('+offset+' 0)')
  path('M61 -4H51L45 -18Q38 -20 35 -14L43 -1L35 14Q37 20 44 19L51 4H61Z','#c0e6e5',green[0],2.4)
  end();end()
 }
 await save('recognition',1440)
}
async function barrier(){
 begin(320)
 vessel('M104 79C39 255 182 282 97 427',42,[[91,127,97],[88,185,70],[105,242,78],[119,307,64],[117,378,95]])
 const frame=trace(t=>[443+159*cos(t),253+157*sin(t)],182)
 path(frame,'#edf2ff','#244092',2.3)
 path(frame,'none','#c5cdf4',16)
 path(frame,'none','#2c4b9d',15,.83,'stroke-dasharray="1.5 6" stroke-linecap="butt"')
 for(let i=0;i<6;i++){
  let t=i*pi/3+.26;cell(443+90*cos(t),253+90*sin(t),45,i===3?grey:blue,{irreg:.75,rotate:i*24})
 }
 cell(443,253,48)
 cell(236,130,48,green,{T:true,irreg:.66})
 for(let i=0;i<10;i++){
  let x=139+i*21,y=228+6*sin(i)
  oval(x-4,y,5.5,5.5,'#aedbd7','#076465',1.5)
  oval(x+3,y,5.5,5.5,'#c0e4e6','#076465',1.5)
  let yy=308+sin(i*5)*5
  oval(164+i*18,yy,4.4,4.4,blue[0]);oval(170+i*18,yy-5.4,3.3,3.3,blue[2])
 }
 await save('protection',1440)
}
await islet();await release();await recognise();await barrier();

// Four smaller diagrams keep the same scale and pigments across the paired comparisons.
// Draw at four times the delivery size so fine contours survive downsampling.
function miniature(seed) {
 begin(seed)
 d=d.replace('2160','960').replace('1500','640').replace('720 500','240 160')
}
async function hurdles() {
 miniature(291)
 vessel('M22 39 C78 7 155 60 222 24',32,[[36,32,-12],[80,30,6],[131,38,9],[203,31,-18]])
 cell(117,102,49,blue,{irreg:.64})
 for(const [x,y] of [[56,39],[54,61],[72,82],[42,78]]) {
  path(trace(t=>[x+7*cos(t),y+7*sin(t)],6),'#ffda84','#985011',1.75)
 }
 for(let i=0;i<20;i++){
  const x=158+i*1.36+sin(i*2)*8,y=81-2.46*i
  oval(x,y,3.2,3.2,blue[1],'white',.65)
 }
 path('M184 88Q204 77 199 52M189 61L199 51L209 61','none',blue[0],3.8)
 await save('sugar',480)
 miniature(531)
 // Allorecognition. One possible route is antibodies binding to markers on the donor cells.
 cell(88,82,54,blue,{irreg:.34})
 for(let ang of [-47,-2,44]){
  g('translate(88 82) rotate('+ang+')')
  path('M52 0H65','none','#8f4047',4)
  path('M64 -8H75V8H64Z','#ffb79e','#99333c',2.3)
  g('translate(73 0) rotate(-2)')
  path('M0 -12L19 0L0 12M19 0H40','none',green[0],7)
  path('M0 -12L19 0L0 12M19 0H40','none','#90d8cb',2)
  end();end()
 }
 await save('rejection',480)
 miniature(65)
 cell(66,80,53,blue,{irreg:.26})
 cell(183,80,43,green,{T:true,irreg:.48})
 for(let y of [61,80,99]){
  const trim=y===80?0:4
  g('translate(119 '+y+')')
  path('M'+(-3-trim)+' 0H6M6 -6V6','none',blue[0],5)
  path('M10 -5V5','none','#ae5813',5)
  path('M13 -6L19 0L13 6M19 0H'+(24+trim),'none',green[0],4)
  end()
 }
 await save('autoimmunity',480)
 miniature(122)
 vessel('M26 22 C7 100 63 89 35 140',33,[[23,46,89],[32,85,62],[40,121,90]])
 for (const [x,y] of [[149,44],[190,61],[193,107],[153,121],[153,82],[113,98],[112,57]]) {
   cell(x,y,22,blue,{irreg:.81})
 }
 for (let [x,y] of [[51,31],[58,62],[78,48],[96,72],[67,123],[78,97],[63,86],[98,123],[130,87]]) {
    oval(x-3,y,5.4,5.4,'#a3dedb',green[0],1.5)
    oval(x+3,y-3,5.4,5.4,'#dbf7ef',green[0],1.5)
 }
 await save('oxygen',480)
}
await hurdles();
