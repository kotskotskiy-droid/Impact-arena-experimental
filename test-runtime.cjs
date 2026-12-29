const fs=require('fs'),vm=require('vm'),{createCanvas,Path2D,ImageData,DOMMatrix}=require('@napi-rs/canvas');
function make(opt,dir){
 const html=fs.readFileSync(dir+'/index.html','utf8');let nodeMap=new Map();
 const canvasIds=new Set([...html.matchAll(/<canvas\b[^>]*\bid="([^"]+)"/g)].map(m=>m[1]));
 const noop=()=>{},style=()=>({setProperty(k,v){this[k]=String(v)},removeProperty(k){delete this[k]},getPropertyValue(k){return this[k]||''}});
 function node(tag='div',id='',w=300,h=150){
  const n=tag==='canvas'?createCanvas(w,h):{};let nid=id;
  Object.defineProperty(n,'id',{get:()=>nid,set(v){nid=v;nodeMap.set(v,n)},configurable:true});if(id)nodeMap.set(id,n);
  Object.assign(n,{tagName:tag.toUpperCase(),style:style(),classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},children:[],childNodes:[],dataset:{},textContent:'',innerHTML:'',hidden:false,checked:false,value:'',selectedIndex:0,options:[],offsetWidth:100,offsetHeight:50,clientWidth:100,clientHeight:50,parentElement:null,
   addEventListener:noop,removeEventListener:noop,setAttribute(k,v){this[k]=v},getAttribute(k){return this[k]||null},removeAttribute(k){delete this[k]},toggleAttribute:noop,append(...a){for(const x of a)if(x&&typeof x==='object'){this.children.push(x);x.parentElement=this;}},prepend(...a){this.append(...a)},appendChild(x){this.append(x);return x},replaceChildren(...a){this.children=[];this.append(...a)},insertBefore(x){this.append(x);return x},before:noop,after:noop,remove:noop,querySelector:s=>query(s),querySelectorAll:()=>[],closest:()=>node("label"),matches:()=>false,getBoundingClientRect(){return {left:0,top:0,width:100,height:50,right:100,bottom:50}},focus:noop,blur:noop,click:noop,setPointerCapture:noop,releasePointerCapture:noop,scrollIntoView:noop});
  Object.defineProperties(n,{previousElementSibling:{get(){return this.parentElement?.children[this.parentElement.children.indexOf(this)-1]||null}},nextElementSibling:{get(){return this.parentElement?.children[this.parentElement.children.indexOf(this)+1]||null}},firstElementChild:{get(){return this.children[0]||null}}});if(tag!=='canvas')Object.defineProperty(n,'getContext',{value:()=>createCanvas(300,150).getContext('2d')});return n;
 }
 function get(id){if(!nodeMap.has(id))node(canvasIds.has(id)||['game','minimap','tachometer','meCanvas','homeCar'].includes(id)?'canvas':'div',id);return nodeMap.get(id);}
 function query(s){const a=s.match(/^#([\w-]+)/);if(a)return get(a[1]);return get('query-'+s)}
 const doc={getElementById:get,createElement:t=>node(t),createTextNode:t=>({textContent:t}),querySelector:query,querySelectorAll:()=>[],documentElement:node('html'),body:node('body'),hidden:false,addEventListener:noop,removeEventListener:noop};
 const store=new Map([['impact-arena-settings-v2',JSON.stringify({soundEnabled:false,qualityShadows:3,qualityReflections:3,qualityShaders:3,renderScale:100,gameSpeed:1.2,cameraZoom:60,cameraSafeEdges:false,survWeather:'clear',weatherV25:true})]]);
 const math=Object.create(Math);math.random=()=>.314159265;
 const env={console,document:doc,localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},navigator:{getGamepads:()=>[],maxTouchPoints:0},location:{search:'?perf6='+opt},URL,URLSearchParams,Blob,Path2D,ImageData,DOMMatrix,performance:{now:()=>env.testNow||1000},innerWidth:683,innerHeight:307,devicePixelRatio:2,Date,Math:math,requestAnimationFrame:noop,cancelAnimationFrame:noop,addEventListener:noop,removeEventListener:noop,setTimeout:()=>0,clearTimeout:noop,setInterval:()=>0,clearInterval:noop,confirm:()=>true,alert:noop,getComputedStyle:()=>({getPropertyValue:()=>'',display:'block'}),ResizeObserver:class{observe(){}disconnect(){}}};
 env.window=env;const ctx=vm.createContext(env),run=s=>vm.runInContext(s,ctx);
 for(const [,file] of html.matchAll(/<script src="([^"?]+)(?:\?[^"]*)?"/g)){try{vm.runInContext(fs.readFileSync(dir+'/'+file,'utf8'),ctx,{filename:file})}catch(e){console.error('LOAD ERROR',file);throw e}}
 return {run,ctx,doc,store};
}
module.exports={make};
