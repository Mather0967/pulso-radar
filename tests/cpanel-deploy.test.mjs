import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {installRelease,managedPaths,mountedProjectDirs,verifyMountedProjects} from '../scripts/cpanel-deploy.mjs';
const repositoryRoot=fileURLToPath(new URL('..',import.meta.url));
const directories=['src','dist/server','projects/landur/server','projects/landur/public','projects/studio/public','projects/rivect-retail/public','projects/portal-ui/public','projects/pulso-ui/public'];
const mounted=['projects/studio/public','projects/rivect-retail/public','projects/portal-ui/public','projects/pulso-ui/public'];
// Repositorio de origen y destino mínimos. `server/main.mjs` es el real: de ahí salen los montajes.
function prepare(){
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'pulso-deploy-')),repository=path.join(temp,'repo'),target=path.join(temp,'app'),state=path.join(temp,'state');
 const put=(p,s)=>{fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,s)};
 for(const p of ['server/site.mjs','public/index.html','data/users.json','data/pulso/private.json','data/landur/landur.sqlite','public/portal.html','.env'])put(path.join(target,p),'preserve');
 for(const p of managedPaths){const directory=directories.includes(p);put(path.join(target,p,directory?'old.mjs':''),'old');const source=path.join(repository,p.startsWith('server/')||p.startsWith('public/')?'namecheap/'+p:p);put(path.join(source,directory?'new.mjs':''),'new')}
 fs.copyFileSync(path.join(repositoryRoot,'namecheap/server/main.mjs'),path.join(repository,'namecheap/server/main.mjs'));
 for(const dir of mounted){
  put(path.join(repository,dir,'index.html'),'<!doctype html><script type="module" src="/portal/assets/app.js"></script>');
  put(path.join(repository,dir,'assets/app.js'),'console.log(1)');
 }
 return {temp,repository,target,state,put};
}
test('deployment replaces only code, preserves portal and data, and records a recoverable backup',()=>{
 const {temp,repository,target,state}=prepare();
 try{
  const result=installRelease({repository,target,state,revision:'a'.repeat(40)});
  assert.equal(result.status,'deployed');assert.ok(fs.existsSync(path.join(target,'tmp/restart.txt')));
  for(const p of ['server/site.mjs','public/index.html','data/users.json','data/pulso/private.json','data/landur/landur.sqlite','public/portal.html','.env'])assert.equal(fs.readFileSync(path.join(target,p),'utf8'),'preserve');
  assert.equal(fs.readFileSync(path.join(target,'src/new.mjs'),'utf8'),'new');assert.ok(!fs.existsSync(path.join(target,'src/old.mjs')));assert.equal(fs.readFileSync(path.join(result.backup,'src/old.mjs'),'utf8'),'old');
  assert.equal(fs.readFileSync(path.join(target,'projects/rivect-retail/public/index.html'),'utf8'),fs.readFileSync(path.join(repository,'projects/rivect-retail/public/index.html'),'utf8'));
  assert.ok(fs.existsSync(path.join(target,'projects/rivect-retail/public/assets/app.js')));
  assert.equal(JSON.parse(fs.readFileSync(path.join(state,'status.json'))).revision,'a'.repeat(40));
 }finally{fs.rmSync(temp,{recursive:true,force:true})}
});
test('los estáticos que sirve el servidor web quedan legibles aunque el cron corra con umask 077',t=>{
 // Regresión: el portal perdía los estilos y los logos (403) cada vez que se desplegaba un estático modificado.
 const {temp,repository,target,state}=prepare();
 const real=fs.chmodSync,calls=[];
 t.mock.method(fs,'chmodSync',(p,mode)=>{calls.push([p,mode]);return real(p,mode)});
 try{
  installRelease({repository,target,state,revision:'c'.repeat(40)});
  for(const f of managedPaths.filter(p=>p.startsWith('public/')))assert.ok(calls.some(([p,mode])=>p===path.join(target,f)&&mode===0o644),'sin 644: '+f);
  assert.ok(calls.length>0&&calls.every(([p])=>p.startsWith(path.join(target,'public'))),'solo se toca lo que sirve el servidor web');
  if(process.platform!=='win32')for(const f of managedPaths.filter(p=>p.startsWith('public/')))assert.equal(fs.statSync(path.join(target,f)).mode&0o777,0o644,f);
 }finally{fs.rmSync(temp,{recursive:true,force:true})}
});
test('cada proyecto montado en el portal viaja en el despliegue',()=>{
 // Regresión: /retail quedó montado sin sus estáticos y la web respondía 404 sin que el
 // despliegue lo detectara.
 const dirs=mountedProjectDirs(repositoryRoot);
 assert.ok(dirs.includes('projects/rivect-retail/public'));
 assert.ok(dirs.includes('projects/studio/public'));
 for(const dir of dirs)assert.ok(managedPaths.includes(dir),`${dir} no está en managedPaths`);
 assert.doesNotThrow(()=>verifyMountedProjects({repository:repositoryRoot}));
});
test('el despliegue falla si un proyecto montado no tiene su build estático',()=>{
 const {temp,repository,target}=prepare();
 try{
  fs.rmSync(path.join(repository,'projects/rivect-retail/public/index.html'));
  assert.throws(()=>installRelease({repository,target,state:path.join(temp,'state'),revision:'b'.repeat(40)}),/Mounted project has no static build: projects\/rivect-retail\/public\/index\.html/);
  assert.ok(!fs.existsSync(path.join(target,'src/new.mjs')),'no debe copiar nada antes de validar');
 }finally{fs.rmSync(temp,{recursive:true,force:true})}
});
test('el despliegue falla si un proyecto montado no está en managedPaths o le falta un recurso',()=>{
 const {temp,repository}=prepare();
 try{
  assert.throws(()=>verifyMountedProjects({repository,paths:managedPaths.filter(p=>p!=='projects/studio/public')}),/Mounted project missing from managedPaths: projects\/studio\/public/);
  fs.rmSync(path.join(repository,'projects/studio/public/assets/app.js'));
  assert.throws(()=>verifyMountedProjects({repository}),/Mounted project references a missing asset: projects\/studio\/public\/assets\/app\.js/);
 }finally{fs.rmSync(temp,{recursive:true,force:true})}
});

test('deploy: todo módulo que importa server/main.mjs viaja en managedPaths',async()=>{
  const {managedPaths}=await import('../scripts/cpanel-deploy.mjs');
  const main=(await import('node:fs')).readFileSync(new URL('../namecheap/server/main.mjs',import.meta.url),'utf8');
  // site.mjs lo provee el hosting y el deploy exige que ya exista allá.
  const local=[...main.matchAll(/from '\.\/([\w-]+\.mjs)'/g)].map(m=>'server/'+m[1]).filter(f=>f!=='server/site.mjs');
  assert.ok(local.length>0);
  for(const file of local)assert.ok(managedPaths.includes(file),`${file} falta en managedPaths`);
});
