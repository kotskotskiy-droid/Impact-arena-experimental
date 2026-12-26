'use strict';
// Hand-traced proportions from the supplied top & side reference views.
// Coordinates stay in source-image geometry until the car is scaled into game units.
// This is original vector artwork; no watermarks, photographs or background graphics are embedded.
const BP={
 e30:{bounds:[175,430,159,257],left:true,outline:[[175,194],[176,182],[180,169],[186,163],[207,161],[235,160],[260,161],[280,162],[350,160],[382,159],[410,162],[426,165],[429,172],[430,207],[429,243],[426,251],[406,255],[382,256],[350,255],[280,253],[260,255],[234,256],[208,255],[186,251],[180,244],[176,232],[175,220]],
  hood:'M181 174 Q182 166 195 166 L239 167 Q245 178 245 207 Q245 235 239 249 L195 249 Q182 248 181 241 Z',
  cabin:'M242 168 Q266 164 284 166 L370 164 Q380 165 393 178 L395 236 Q381 249 370 250 L284 248 Q264 250 242 246 Q247 226 247 207 Q247 188 242 168 Z',
  front:'M246 170 Q259 168 280 177 L280 237 Q259 246 246 244 Q250 226 250 207 Q250 187 246 170 Z',
  rear:'M373 168 Q385 172 392 179 L392 235 Q385 242 373 246 L370 237 L370 177 Z',
  roof:'M280 177 Q325 173 370 177 L370 237 Q325 241 280 237 Q277 207 280 177 Z',
  sideUpper:'M248 168 Q270 163 284 166 L369 165 L381 171 L369 176 Q325 172 280 176 Z',
  sideLower:'M248 246 Q270 251 284 248 L369 250 L381 242 L369 238 Q325 242 280 238 Z',
  trunk:'M396 168 L422 170 L424 244 L396 247 Q397 207 396 168 Z',mirror:[264,162,10,6],door:[329],style:'classic',roofHeight:25,beltHeight:13},
 focus:{bounds:[187,498,133,256],left:true,outline:[[187,194],[188,178],[193,157],[204,145],[220,138],[242,135],[277,134],[336,134],[393,133],[444,135],[474,140],[488,148],[495,161],[498,184],[498,211],[495,233],[487,246],[470,252],[444,255],[393,256],[336,255],[277,255],[242,254],[220,251],[204,245],[193,233],[188,212],[187,200]],
  hood:'M196 166 Q215 153 246 149 Q252 147 254 153 Q246 194 254 236 Q248 243 238 242 Q213 238 196 225 Q190 194 196 166 Z',
  cabin:'M250 151 Q264 140 287 139 Q327 143 365 143 Q403 143 433 141 Q451 141 463 155 Q472 195 463 236 Q447 250 425 248 Q397 245 365 245 Q329 245 285 248 Q264 249 250 239 Q242 195 250 151 Z',
  front:'M254 153 Q267 145 282 149 Q300 153 315 159 Q309 194 315 232 Q296 238 282 241 Q266 245 254 236 Q246 195 254 153 Z',
  rear:'M414 157 Q437 152 455 157 Q462 195 455 232 Q438 237 414 232 Q419 196 414 157 Z',
  roof:'M315 159 Q364 151 414 157 Q419 194 414 232 Q364 239 315 232 Q309 195 315 159 Z',
  sideUpper:'M260 147 Q281 138 307 143 L418 143 Q444 141 458 151 L414 157 Q364 151 315 159 Q288 149 260 147 Z',
  sideLower:'M260 241 Q281 251 307 247 L418 247 Q444 249 458 239 L414 232 Q364 239 315 232 Q288 240 260 241 Z',
  trunk:'M466 151 Q482 153 488 163 Q496 193 488 226 Q482 237 466 240 Q473 194 466 151 Z',mirror:[283,135,11,9],door:[351,408],style:'round',roofHeight:26,beltHeight:14},
 caprice:{bounds:[2,359,174,305],left:true,outline:[[2,197],[5,180],[11,176],[95,175],[137,174],[189,174],[254,174],[348,176],[356,179],[359,240],[356,300],[348,304],[254,305],[189,305],[137,305],[95,304],[11,303],[5,298],[2,283]],
  hood:'M15 184 L110 184 Q104 207 104 239 Q104 269 110 296 L15 296 Q12 239 15 184 Z',
  cabin:'M110 181 L131 177 L248 177 L273 183 L276 297 L248 302 L131 302 L110 296 Q103 239 110 181 Z',
  front:'M113 183 L155 192 L155 287 L113 296 Q105 270 105 239 Q105 207 113 183 Z',
  rear:'M249 192 L273 182 L275 297 L249 287 Z',
  roof:'M155 192 L249 192 L249 287 L155 287 Q152 239 155 192 Z',
  sideUpper:'M117 181 L132 177 L245 177 L268 182 L249 191 L155 191 Z',
  sideLower:'M117 298 L132 302 L245 302 L268 297 L249 288 L155 288 Z',
  trunk:'M276 183 L348 182 L351 298 L276 298 Z',mirror:[128,178,10,7],door:[191,247],style:'box',roofHeight:29,beltHeight:15},
 squire:{bounds:[16,506,50,230],left:false,outline:[[16,64],[21,58],[43,55],[111,53],[210,51],[315,51],[420,52],[489,57],[498,63],[502,102],[506,138],[503,174],[498,218],[489,225],[420,229],[315,230],[210,229],[111,228],[43,226],[21,224],[16,219]],
  hood:'M346 60 L489 61 L498 139 L489 220 L346 223 Q364 185 362 139 Q364 99 346 60 Z',
  cabin:'M25 70 L46 61 L316 57 L346 60 Q362 99 362 139 Q362 181 346 222 L316 226 L46 220 L25 211 Z',
  front:'M298 76 L345 63 Q360 99 360 139 Q360 181 345 219 L298 209 Q305 179 305 139 Q305 100 298 76 Z',
  rear:'M29 83 L45 94 L45 192 L29 204 Z',
  roof:'M45 78 Q172 75 298 76 Q305 100 305 139 Q305 179 298 209 Q172 207 45 211 Z',
  sideUpper:'M28 75 L44 61 L316 57 L344 60 L298 76 L45 78 Z',
  sideLower:'M28 213 L44 220 L316 226 L344 222 L298 209 L45 211 Z',
  trunk:null,mirror:[318,52,15,8],door:[245,173],style:'wagon',roofHeight:32,beltHeight:16}
};
function bpCoordinate(b,x,y){const [x0,x1,y0,y1]=b.bounds;return [(b.left?-1:1)*(2*(x-x0)/(x1-x0)-1),2*(y-y0)/(y1-y0)-1];}
for(const [name,b] of Object.entries(BP)){
 const m=modelShapes[name];m.outline=b.outline.map(([x,y])=>bpCoordinate(b,x,y));
 m.mirrors=bpCoordinate(b,b.mirror[0],b.mirror[1])[0];m.beltHeight=b.beltHeight;m.roofHeight=b.roofHeight;
}
// Exact glazing boundaries and model-specific curves. Commands are ordinary Canvas paths.
function bpPath(g,source){const tokens=source.match(/[MLQCZ]|-?\d+(?:\.\d+)?/g);let i=0;g.beginPath();while(i<tokens.length){const t=tokens[i++],n=()=>+tokens[i++];if(t==='M')g.moveTo(n(),n());else if(t==='L')g.lineTo(n(),n());else if(t==='Q')g.quadraticCurveTo(n(),n(),n(),n());else if(t==='C')g.bezierCurveTo(n(),n(),n(),n(),n(),n());else if(t==='Z')g.closePath();}}
function paintBlueprintVehicle(g,spec,color,hp,alive,flash,shadow,marks,bodyOnly){
 const b=BP[spec.shape],L=spec.length/2,B=spec.width/2,[x0,x1,y0,y1]=b.bounds,cx=(x0+x1)/2,cy=(y0+y1)/2,sy=spec.width/(y1-y0),sx=spec.length/(x1-x0)*(b.left?-1:1),paint=alive?color:'#606468',dark=tint(paint,'black',.40),bright=tint(paint,'white',.38);
 function path(str,fill,stroke,sw=1.8){bpPath(g,str);if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=sw;g.stroke();}}
 function ln(a,b,c,d,col,w=1.4){g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.stroke();}
 function box(x,y,w,h,r,fill,stroke,sw=1.3){g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=sw;g.stroke();}}
 function ell(x,y,rx,ry,fill,stroke){g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=1.4;g.stroke();}}
 function gradient(x,y,xx,yy,stops){let a=g.createLinearGradient(x,y,xx,yy);for(let [t,col]of stops)a.addColorStop(t,col);return a;}
 if(shadow){g.save();g.translate(2.3,3.9);bodyContour(g,spec,marks);g.fillStyle='#0008';g.fill();g.restore();}
 if(!bodyOnly)for(let x of [-L*spec.wheelbase,L*spec.wheelbase])for(let s of [-1,1]){g.beginPath();g.roundRect(x-7.7,s<0?-B+1:B-6.5,15.4,5.6,1.5);g.fillStyle='#11161a';g.fill();}
 g.save();if(marks.length){bodyContour(g,spec,marks);g.clip();}g.transform(sx,0,0,sy,-cx*sx,-cy*sy);
 const body=gradient(0,y0,0,y1,[[0,tint(paint,'black',.36)],[.06,bright],[.17,paint],[.37,tint(paint,'white',.14)],[.72,paint],[.94,dark],[1,tint(paint,'black',.57)]]);
 g.beginPath();b.outline.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=flash?'#fff':body;g.fill();g.strokeStyle='#0d1419';g.lineWidth=3;g.stroke();
 g.save();g.clip();
 const panels=gradient(x0,y0,x1,y1,[[0,tint(paint,'white',.36)],[.36,paint],[.70,tint(paint,'white',.10)],[1,dark]]);
 path(b.hood,panels,'#1c2d34b5',1.65);if(b.trunk)path(b.trunk,panels,'#17262d9a',1.5);
 // Long stamping creases follow the specific hood, never generalized roof rectangles.
 if(spec.shape==='e30'){ln(183,188,239,179,'#d4ebee65',1.5);ln(183,225,239,235,'#142b3478',1.3);ln(181,207,244,207,'#4054584d',1.1);}
 if(spec.shape==='focus'){path('M199 171 Q226 155 250 157',null,'#e5f4f3aa',1.6);path('M199 220 Q226 236 250 233',null,'#142b3477',1.6);}
 if(spec.shape==='caprice'){ln(15,198,108,205,'#d1e8e987',1.5);ln(15,281,108,272,'#1629318f',1.5);ln(15,239,104,239,'#192e355c',1.2);ln(280,188,345,188,'#d9e4e285',1.3);}
 if(spec.shape==='squire'){ln(362,139,493,139,'#9ba8a956',1.7);ln(358,82,490,70,'#d8e3df61',1.5);ln(358,198,490,211,'#101d2399',1.5);}
 const glass=gradient(x0,y0,x1,y1,[[0,'#9eb8c3'],[.18,'#344f5f'],[.38,'#10222d'],[.69,'#152b39'],[1,'#728c97']]);
 const frontglass=gradient(0,y0,0,y1,[[0,'#7896a6'],[.22,'#1b3445'],[.55,'#10232f'],[.82,'#233b4a'],[1,'#8baab7']]);
 path(b.cabin,'#0d1b23','#14222b',2.4);path(b.sideUpper,glass,'#8099a399',1.2);path(b.sideLower,glass,'#718d9b83',1.2);path(b.front,frontglass,'#0a151c',2);path(b.rear,glass,'#0c161c',2);
 const roof=gradient(0,y0,0,y1,[[0,tint(paint,'white',.42)],[.29,tint(paint,'white',.20)],[.54,paint],[.8,tint(paint,'black',.12)],[1,dark]]);
 path(b.roof,roof,'#0f222b',1.8);path(b.roof,null,'#e4f6ff54',.6);
 // Window pillars and side shutlines, as located on the reference.

 if(spec.shape==='squire'){for(let y of [101,128,155,182]){ln(54,y,218,y+1,'#19272b',2.8);ln(54,y-.8,218,y+.2,'#e6edebcf',1.65);}ln(229,78,229,209,'#44565c7a',3.5);}
 // Narrow bumpers, headlight lens assemblies and rear light shapes specific to the view.
 if(spec.shape==='e30'){
  box(176,170,7,73,1.5,'#333b3f','#c9d1d0',1.2);for(let y of [183,197,217,231]){ell(178.8,y,3.4,4.8,'#fff4d3','#879b9d');ell(178.3,y-1,1.5,2.7,'#fffdf1');}box(176,202,5,11,1,'#1b2428','#aab7bb',1);ln(181,171,181,243,'#131b21',1.7);for(let y of [170,232])box(422,y,6,17,1,'#b73430','#6c312e');box(427,168,2,78,1,'#b6c2c5'); 
 }else if(spec.shape==='focus'){
  path('M192 159 Q201 147 224 141 L242 139 Q225 154 199 171 Z','#fff5dc','#9caba8',1.4);path('M192 231 Q201 243 224 249 L242 251 Q225 236 199 219 Z','#fff5dc','#9caba8',1.4);path('M190 178 Q187 194 190 213 L196 207 L196 184 Z','#263035','#7c8e94',1.2);path('M488 149 Q496 156 496 171 L490 167 L479 145 Z','#dc4039','#652d2e',1.2);path('M488 242 Q496 235 496 220 L490 224 L479 246 Z','#dc4039','#652d2e',1.2);
 }else if(spec.shape==='caprice'){
  box(3,179,8,121,1.5,'#b5bdbe','#27343a',1.6);for(let y of [194,207,272,285])box(7,y-5,8,11,1,'#fff5d1','#697a7f');box(7,217,7,45,1,'#263438','#bfc9ca');for(let y=222;y<262;y+=5)ln(8,y,13,y,'#aeb9b9',1.1);for(let y of [181,264])box(348,y,8,33,1,'#cd3c33','#70312d',1.2);box(355,181,3,117,1,'#bec8c9');
 }else{box(493,62,8,157,2,'#88969a','#19262b');for(let y of [78,99,178,199])box(490,y,9,16,1,'#fff3d0','#6d8385');box(492,114,7,50,1,'#1a292f','#929da0');for(let y of [67,190])box(19,y,7,25,1,'#e3493c','#7d3331');box(16,62,7,157,1.5,'#aebbbc','#253238');}
 g.restore();g.restore();g.save();g.transform(sx,0,0,sy,-cx*sx,-cy*sy);
 // Door mirrors outside trace; body-coloured housing with thin reflected glass.
 let [mx,my,mw,mh]=b.mirror;for(let side of [-1,1]){let y=side<0?my-mh:2*cy-my;box(mx-mw/2,y,mw,mh+3,2.5,paint,'#16252d');ln(mx-mw*.3,y+2,mx+mw*.32,y+2,'#bbd1da',1.1);}
 g.restore();
 g.save();bodyContour(g,spec,marks);g.clip();drawDamage(g,marks);drawGlassCracks(g,spec,marks);if(!alive){g.fillStyle='#161e2440';g.fillRect(-L,-B,spec.length,spec.width);}g.restore();if(marks.length){bodyContour(g,spec,marks);g.lineWidth=.65;g.strokeStyle='#1a252a';g.stroke();}
}
