import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..'),src=path.join(root,'src'),dist=path.join(root,'dist/server');
const appPublic=path.join(root,'projects/pulso-ui/public');
fs.mkdirSync(dist,{recursive:true});
const files={'/analysis-client.mjs':'text/javascript; charset=utf-8','/analysis-core.mjs':'text/javascript; charset=utf-8','/analysis.css':'text/css; charset=utf-8','/index.html':'text/html; charset=utf-8','/styles.css':'text/css; charset=utf-8','/app.mjs':'text/javascript; charset=utf-8','/core.mjs':'text/javascript; charset=utf-8','/workspace.mjs':'text/javascript; charset=utf-8','/evidence.mjs':'text/javascript; charset=utf-8','/evidence-assistant.mjs':'text/javascript; charset=utf-8','/snapshot.json':'application/json; charset=utf-8','/lab.mjs':'text/javascript; charset=utf-8','/operations.mjs':'text/javascript; charset=utf-8','/sync.mjs':'text/javascript; charset=utf-8','/brand-mark.svg':'image/svg+xml','/product.css':'text/css; charset=utf-8','/rivect-logo.svg':'image/svg+xml'};
// La app React compilada reemplaza la interfaz vieja en /index.html; src/index.html queda de respaldo hasta retirar la vieja.
const pageFile=fs.existsSync(path.join(appPublic,'index.html'))?path.join(appPublic,'index.html'):path.join(src,'index.html');
const assets={};for(const [name,type] of Object.entries(files)) assets[name]={type,body:fs.readFileSync(path.join(src,name.slice(1)),'utf8')};
assets['/index.html']={type:files['/index.html'],body:fs.readFileSync(pageFile,'utf8')};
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
