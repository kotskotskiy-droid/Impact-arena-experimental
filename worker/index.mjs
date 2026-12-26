const models=new Set(['coupe','180sx','neon','sedan','laurel','caprice','wagon','stagea','squire','suv','prado','discovery','pickup','f250','granada','van','vanette','sprinter','206','yaris','pacer','vaz','gaz','moskvich','firetruck','ambulance','schoolbus']);
const colors=new Set(['#39dafa','#ee5f54','#e7b84e','#65d28b','#8d79f6','#f08ab5','#fb913e','#ebf0f7','#626d80','#3373d7']);
const ttl=22000;
const json=(x,status=200)=>new Response(JSON.stringify(x),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
const fail=(message,status=400)=>json({error:message},status);
const nickKey=v=>typeof v==='string'&&/^[\p{L}\p{N}_ -]{1,24}$/u.test(v.trim())?v.trim().replace(/\s+/g,' ').toLowerCase():null;
const roomValid=v=>typeof v==='string'&&/^[A-Z0-9]{6}$/.test(v);
const tokenValid=v=>typeof v==='string'&&/^[a-f0-9-]{36}$/.test(v);
const num=(v,min,max,def=0)=>typeof v==='number'&&Number.isFinite(v)?Math.max(min,Math.min(max,v)):def;
const fieldKeys=['cameraZoom','matchMode','matchSeconds','nick','size','opacity','steering','layout','sensitivity','hideTouch','stick','deadzone','soundEnabled','soundVolume','skidSound','suspension','lastModel','color','vehicle','hud','binds'];
function safeProfile(s){
 if(!s||typeof s!=='object'||Array.isArray(s))return null;
 let o={};for(const k of fieldKeys)if(Object.hasOwn(s,k))o[k]=s[k];
 if(!models.has(o.vehicle))delete o.vehicle;if(!colors.has(o.color))delete o.color;
 for(const key of ['suspension','lastModel','hud','binds'])if(!o[key]||typeof o[key]!=='object'||Array.isArray(o[key]))delete o[key];
 return o;
}
function safePose(p){
 if(!p||typeof p!=='object'||!models.has(p.model)||!colors.has(p.color))return null;
 if(['x','y','a','vx','vy','hp'].some(k=>typeof p[k]!=='number'||!Number.isFinite(p[k])))return null;
 let o={model:p.model,color:p.color,x:num(p.x,30,2082),y:num(p.y,30,1079),a:num(p.a,-100000,100000),vx:num(p.vx,-500,500),vy:num(p.vy,-500,500),hp:num(p.hp,0,100),boost:num(p.boost,0,100),alive:p.alive===true&&p.hp>0,roll:num(p.roll,-1.8,1.8),pitch:num(p.pitch,-1.8,1.8),steerAngle:num(p.steerAngle,-1,1),rpm:num(p.rpm,500,8000,880),redline:num(p.redline,4800,7000,7000),gear:Math.round(num(p.gear,1,6,1)),throttle:num(p.throttle,0,1),brakeLights:num(p.brakeLights,0,1),panels:{}};
 for(let k of ['hood','rear','left','right'])o.panels[k]=Math.floor(num(p.panels?.[k],0,6));
 return o;
}
async function endpoint(path,request,env){
 if(request.method!=='POST')return fail('Используйте POST',405);
 if(!env.DB)return fail('Онлайн-хранилище недоступно',503);
 const raw=await request.text();if(raw.length>24000)return fail('Слишком большой запрос',413);
 let data;try{data=JSON.parse(raw);}catch{return fail('Неверный запрос');}
 if(!data||typeof data!=='object')return fail('Неверный запрос');
 const db=env.DB,now=Date.now();
 if(path==='/api/profile/save'||path==='/api/profile/load'){
  const nick=nickKey(data.nick);if(!nick)return fail('Недопустимый ник');
  if(path.endsWith('/save')){
   const settings=safeProfile(data.settings);if(!settings)return fail('Неверные настройки');
   if(JSON.stringify(settings).length>18000)return fail('Слишком большой профиль');
   await db.prepare('INSERT INTO profiles(nick,settings,updated) VALUES(?,?,?) ON CONFLICT(nick) DO UPDATE SET settings=excluded.settings,updated=excluded.updated').bind(nick,JSON.stringify(settings),now).run();return json({ok:true});
  }
  const row=await db.prepare('SELECT settings FROM profiles WHERE nick=?').bind(nick).first();return json({settings:row?JSON.parse(row.settings):null});
 }
 if(path==='/api/room/join'){
  const nick=nickKey(data.nick);if(!nick)return fail('Недопустимый ник');let code=data.room;
  if(code){if(!roomValid(code))return fail('Неверный код комнаты');const room=await db.prepare('SELECT code FROM rooms WHERE code=?').bind(code).first();if(!room)return fail('Комната не найдена',404);}
  else {for(let i=0;i<4;i++){let candidate=crypto.randomUUID().replaceAll('-','').slice(0,6).toUpperCase();const result=await db.prepare('INSERT OR IGNORE INTO rooms(code,updated) VALUES(?,?)').bind(candidate,now).run();if(result.meta?.changes){code=candidate;break;}}if(!code)return fail('Не удалось создать комнату',503);}
  await db.prepare('DELETE FROM players WHERE room=? AND last_seen<?').bind(code,now-ttl).run();
  for(let i=0;i<4;i++){
   const list=await db.prepare('SELECT slot FROM players WHERE room=?').bind(code).all(),used=new Set(list.results.map(x=>x.slot));let slot=[0,1,2,3,4,5].find(s=>!used.has(s));if(slot===undefined)return fail('Комната заполнена',409);
   const token=crypto.randomUUID();const result=await db.prepare('INSERT OR IGNORE INTO players(room,token,slot,nick,last_seen) VALUES(?,?,?,?,?)').bind(code,token,slot,nick,now).run();
   if(result.meta?.changes){await db.prepare('UPDATE rooms SET updated=? WHERE code=?').bind(now,code).run();return json({room:code,token,slot});}
  }return fail('Попробуйте войти ещё раз',409);
 }
 if(path==='/api/room/leave'||path==='/api/room/tick'){
  const {room,token}=data;if(!roomValid(room)||!tokenValid(token))return fail('Неверная сессия',401);
  if(path.endsWith('/leave')){await db.prepare('DELETE FROM players WHERE room=? AND token=?').bind(room,token).run();return json({ok:true});}
  const pose=safePose(data.pose);if(!pose)return fail('Неверное положение машины');
  const current=await db.prepare('SELECT slot,last_seen FROM players WHERE room=? AND token=?').bind(room,token).first();
  if(!current||current.last_seen<now-ttl)return fail('Сессия истекла',410);
  if(now-current.last_seen>=120)await db.prepare('UPDATE players SET pose=?,last_seen=? WHERE room=? AND token=?').bind(JSON.stringify(pose),now,room,token).run();
  const list=await db.prepare('SELECT slot,pose FROM players WHERE room=? AND slot<>? AND last_seen>=?').bind(room,current.slot,now-ttl).all();
  return json({players:list.results.map(r=>({slot:r.slot,pose:r.pose?JSON.parse(r.pose):null})),count:1+list.results.length});
 }return fail('Не найдено',404);
}
export default {async fetch(request,env,ctx){
 const url=new URL(request.url);if(url.pathname.startsWith('/api/')){try{return await endpoint(url.pathname,request,env);}catch(e){return fail('Ошибка сервера. Попробуйте ещё раз.',503);}}
 if(request.method!=='GET'&&request.method!=='HEAD')return new Response('Method not allowed',{status:405});
 const path=url.pathname==='/'?'/index.html':url.pathname,asset=ASSETS[path];if(!asset)return new Response('Not found',{status:404});
 const bytes=Uint8Array.from(atob(asset[1]),c=>c.charCodeAt(0));return new Response(request.method==='HEAD'?null:bytes,{headers:{'content-type':asset[0],'cache-control':path.endsWith('.html')||path.endsWith('.js')||path.endsWith('.css')?'no-cache':'public, max-age=300','x-content-type-options':'nosniff'}});
}};
