// Original two-ink scientific plates for /problem. Rebuild from the site root with
// node scripts/problem-plates.mjs. Coordinates are for annotation, not measurements.
import {begin,save,pi,tau,pt,blue,green,grey,g,end,path,oval,trace,cell,vessel} from './illustration/ink.mjs';
const {sin,cos}=Math;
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
 begin(seed,240,160,4)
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
