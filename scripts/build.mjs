import {readFile,writeFile,mkdir,rm,readdir,cp} from 'node:fs/promises';
const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',mp3:'audio/mpeg',wav:'audio/wav',ogg:'audio/ogg',webp:'image/webp',png:'image/png'};
const map={};
async function walk(dir,path=''){for(const ent of await readdir(dir,{withFileTypes:true})){const name=path+'/'+ent.name;if(ent.isDirectory())await walk(dir+'/'+ent.name,name);else {const bytes=await readFile(dir+'/'+ent.name);map[name]=[types[ent.name.split('.').pop()]||'application/octet-stream',bytes.toString('base64')];}}}
await walk('public');
const worker=await readFile('worker/index.mjs','utf8');
await rm('dist',{recursive:true,force:true});await mkdir('dist/server',{recursive:true});await mkdir('dist/.openai',{recursive:true});
await writeFile('dist/server/index.js','const ASSETS='+JSON.stringify(map)+';\n'+worker);
await cp('.openai/hosting.json','dist/.openai/hosting.json');await cp('drizzle','dist/drizzle',{recursive:true});
console.log('Built',Object.keys(map).length,'game assets and D1 migrations');
