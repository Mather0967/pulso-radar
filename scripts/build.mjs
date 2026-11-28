import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..'),src=path.join(root,'src'),dist=path.join(root,'dist/server');
const appPublic=path.join(root,'projects/pulso-ui/public');
fs.mkdirSync(dist,{recursive:true});
// La interfaz vieja (src/index.html y sus módulos) se retiró: el Worker sirve sólo la app React compilada.
const pageFile=path.join(appPublic,'index.html');
if(!fs.existsSync(pageFile))throw new Error('Falta projects/pulso-ui/public/index.html: corré npm run build en projects/pulso-ui.');
const assets={'/index.html':{type:'text/html; charset=utf-8',body:fs.readFileSync(pageFile,'utf8')}};
// Assets con hash de la app React: texto (js/css/svg) entra al mapa; binarios (woff/woff2/png) no, porque el Worker
// solo guarda cuerpos utf8 y namecheap/server/main.mjs los sirve desde disco.
const appTypes={'.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml'};
const skipped=[];
const walk=(folder,base)=>{
 if(!fs.existsSync(folder))return;
 for(const entry of fs.readdirSync(folder,{withFileTypes:true})){
  const full=path.join(folder,entry.name);
  if(entry.isDirectory()){walk(full,base+entry.name+'/');continue}
  const ext=path.extname(entry.name);
  if(appTypes[ext]) assets['/pulso-app/assets/'+base+entry.name]={type:appTypes[ext],body:fs.readFileSync(full,'utf8')};
  else if(['.woff','.woff2','.png'].includes(ext)) skipped.push('/pulso-app/assets/'+base+entry.name);
 }
};
walk(path.join(appPublic,'assets'),'');
fs.writeFileSync(path.join(dist,'assets.mjs'),'export const assets='+JSON.stringify(assets)+';\n');
for(const file of ['nvidia.mjs','web-evidence.mjs','research.mjs','analysis-core.mjs','groq.mjs','providers.mjs','monitor.mjs','evidence.mjs','gemini-evidence.mjs','cloud.mjs','lab.mjs']) fs.copyFileSync(path.join(src,file),path.join(dist,file));
fs.copyFileSync(path.join(src,'worker.mjs'),path.join(dist,'index.js'));
if(skipped.length)console.log('Pulso: binarios omitidos del mapa del Worker (los sirve namecheap):\n  '+skipped.join('\n  '));
console.log('Pulso: interfaz y API compiladas para desarrollo local.');
