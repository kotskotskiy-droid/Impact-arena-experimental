'use strict';
// A truncated icosahedron (12 pentagons + 20 hexagons), projected onto a sphere.
// The tile seams follow the surface as the ball actually rolls.
const ballPhi=(1+Math.sqrt(5))/2;
const ballV=[];for(let a of [-1,1])for(let b of [-1,1])ballV.push([0,a,b*ballPhi],[a,b*ballPhi,0],[b*ballPhi,0,a]);
const ballDot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], ballNorm=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)},ballSub=(a,b)=>a.map((v,i)=>v-b[i]),ballCross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const ballEdge=(i,j)=>Math.abs(Math.hypot(...ballSub(ballV[i],ballV[j]))-2)<1e-5;
function ballCorner(i,j){return ballNorm(ballV[i].map((v,k)=>(2*v+ballV[j][k])/3));}
const ballFaces=[];
for(let i=0;i<12;i++){const n=ballNorm(ballV[i]),r=ballNorm(ballCross(n,Math.abs(n[0])<.9?[1,0,0]:[0,1,0])),s=ballCross(n,r),neighbors=ballV.map((v,j)=>j).filter(j=>ballEdge(i,j)).sort((a,b)=>Math.atan2(ballDot(ballV[a],s),ballDot(ballV[a],r))-Math.atan2(ballDot(ballV[b],s),ballDot(ballV[b],r)));ballFaces.push({dark:true,points:neighbors.map(j=>ballCorner(i,j))});}
for(let i=0;i<12;i++)for(let j=i+1;j<12;j++)for(let k=j+1;k<12;k++)if(ballEdge(i,j)&&ballEdge(j,k)&&ballEdge(k,i))ballFaces.push({dark:false,points:[ballCorner(i,j),ballCorner(j,i),ballCorner(j,k),ballCorner(k,j),ballCorner(k,i),ballCorner(i,k)]});
function rotateSoccerBall(b,dt){b.rot||=[[1,0,0],[0,1,0],[0,0,1]];const speed=Math.hypot(b.vx,b.vy);if(speed<1)return;const axis=[-b.vy/speed,b.vx/speed,0],angle=speed*dt/b.r*(b.z>10?.35:1),co=Math.cos(angle),si=Math.sin(angle);b.rot=b.rot.map(v=>{let x=ballCross(axis,v),dot=ballDot(axis,v);return v.map((u,i)=>u*co+x[i]*si+axis[i]*dot*(1-co));});}
function drawSoccerBall(g,b){
 const r=b.r,x=b.x,y=b.y-b.z*.55;
 g.save();g.translate(x,b.y);g.scale(1,.58);const shadow=g.createRadialGradient(3,5,0,3,5,r*1.45);shadow.addColorStop(0,'#0008');shadow.addColorStop(1,'#0000');g.fillStyle=shadow;g.fillRect(-r*1.5,-r*1.5,r*3,r*3);g.restore();
 g.save();g.translate(x,y);g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.clip();
 const base=g.createRadialGradient(-r*.38,-r*.43,r*.05,0,0,r);base.addColorStop(0,'#fff');base.addColorStop(.65,'#dfe7e8');base.addColorStop(1,'#87969e');g.fillStyle=base;g.fillRect(-r,-r,r*2,r*2);
 const rot=b.rot||[[1,0,0],[0,1,0],[0,0,1]],project=v=>[v[0]*rot[0][0]+v[1]*rot[1][0]+v[2]*rot[2][0],v[0]*rot[0][1]+v[1]*rot[1][1]+v[2]*rot[2][1],v[0]*rot[0][2]+v[1]*rot[1][2]+v[2]*rot[2][2]];
 const faces=ballFaces.map(f=>{const pts=f.points.map(project),n=ballNorm(pts.reduce((sum,p)=>sum.map((v,i)=>v+p[i]),[0,0,0]));return {pts,n,dark:f.dark};}).filter(f=>f.n[2]>-.08).sort((a,b)=>a.n[2]-b.n[2]);
 for(let f of faces){const light=clamp(.70+.29*ballDot(f.n,ballNorm([-.45,-.55,1])),.48,1),v=Math.round((f.dark?42:232)*light);g.beginPath();f.pts.forEach((p,i)=>i?g.lineTo(p[0]*r,p[1]*r):g.moveTo(p[0]*r,p[1]*r));g.closePath();g.fillStyle='rgb('+v+','+(v+4)+','+(v+7)+')';g.fill();g.strokeStyle=f.dark?'#273036':'#77818a';g.lineWidth=.55;g.stroke();}
 const shine=g.createRadialGradient(-r*.34,-r*.4,0,-r*.34,-r*.4,r*1.6);shine.addColorStop(0,'#ffffff70');shine.addColorStop(.4,'#ffffff00');shine.addColorStop(1,'#00000070');g.fillStyle=shine;g.fillRect(-r,-r,r*2,r*2);g.restore();
 g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.strokeStyle='#182329';g.lineWidth=.9;g.stroke();
}
