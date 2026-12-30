const {make}=require('./test-runtime.cjs'),assert=require('node:assert/strict');
const {run:r}=make('all',__dirname+'/public');
const result=r(`(()=>{
 const poses=[[0,0],[-1.1,0],[1.1,0],[0,-1.1],[0,1.1],[-.95,.7],[.95,-.7]],keys=Object.keys(VEHICLES);
 let renders=0;
 for(const key of keys){
  const c=makeCar(0,0,0,0,key);c.color='#42c3e9';
  for(const [roll,pitch] of poses){
   c.roll=roll;c.pitch=pitch;c.steerAngle=.34;
   const canvas=document.createElement('canvas');canvas.width=420;canvas.height=420;
   const g=canvas.getContext('2d');g.translate(210,210);g.scale(2,2);
   const fill=g.fill.bind(g);let tires=0;g.fill=(...a)=>{if(g.fillStyle==='#080d11')tires++;return fill(...a);};
   const transform=g.transform.bind(g);g.transform=(a,b,c,d,e,f)=>{if(![a,b,c,d,e,f].every(Number.isFinite)||a*d-b*c<=0)throw Error('Bad or back-facing projection '+key);return transform(a,b,c,d,e,f);};
   iaDrawCarBody(g,c);
   if(tires!==4)throw Error(key+': expected four unsprung tyres, got '+tires);
   const pixels=g.getImageData(0,0,420,420).data;let visible=0;for(let i=3;i<pixels.length;i+=4)if(pixels[i])visible++;
   if(visible<400)throw Error(key+': missing body');
   renders++;
  }
 }
 return {models:keys.length,renders};
})()`);
assert.equal(result.models,27);assert.equal(result.renders,189);
console.log('PASS '+result.models+' models / '+result.renders+' rendered poses, four driving wheels, finite front-facing projection');
