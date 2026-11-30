import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import worker from '../dist/server/index.js';
import {handleGeminiEvidence} from '../src/gemini-evidence.mjs';

test('bootstrap autenticado agrega CSRF antes de guardar sin depender de un archivo estático', async()=>{
 const source=await readFile('namecheap/server/main.mjs','utf8');
 assert.match(source, /src="\/auth\/pulso-session\.js"/);
 assert.match(source, /p==='\/auth\/pulso-session\.js'/);
 const script=await readFile('namecheap/public/pulso-session.js','utf8');
 let sent;
 class Storage {getItem(){} setItem(){} removeItem(){}}
 const sandbox={Storage,localStorage:new Storage(),Headers,URL,location:{origin:'https://rivect.net'},document:{addEventListener(){}},window:{RIVECT:{id:'test-user',csrf:'test-csrf'},fetch:async(input,init)=>{sent=init;return new Response('{}')}}};
 vm.runInNewContext(script,sandbox);
 await sandbox.window.fetch('/api/workspace',{method:'PUT',headers:{'Content-Type':'application/json'},body:'{}'});
 assert.equal(sent.headers.get('X-CSRF-Token'),'test-csrf');
 assert.equal(sent.headers.get('Content-Type'),'application/json');
});

test('estado anuncia conexión compartida sin revelar la clave del servidor',async()=>{
 const secret='fake-server-key-for-tests-only';
 const r=await worker.fetch(new Request('https://rivect.net/api/ai/status'),{GEMINI_API_KEY:secret,GEMINI_MODEL:'configured-model'});
 const data=await r.json();assert.equal(data.configured,true);assert.equal(data.provider,'gemini');assert.equal(data.model,'configured-model');assert.ok(!JSON.stringify(data).includes(secret));
});

test('evidencia admite clave del servidor sin clave en el navegador y conserva validación de citas',async()=>{
 const key='fake-server-key-for-tests-only';
 const body={mode:'query',query:'¿Cómo registran?',records:[{id:'e1',companyId:'c1',title:'Entrevista',body:'Registran citas en una planilla.',source:'Entrevista',date:'2026-01-01',sector:'Panadería / Gastronomía',type:'hecho',reviewed:true,kind:'evidence'}]};
 const req=new Request('https://rivect.net/api/ai/evidence',{method:'POST',headers:{Origin:'https://rivect.net','Content-Type':'application/json'},body:JSON.stringify(body)});
 const r=await handleGeminiEvidence(req,async(url,options)=>{assert.equal(options.headers['x-goog-api-key'],key);assert.ok(!options.body.includes(key));return Response.json({output_text:JSON.stringify({answer:'Usan una planilla.',citations:[{recordId:'e1',quote:'citas en una planilla'}],missing:[]})})},{GEMINI_API_KEY:key});
 assert.equal(r.status,200);assert.ok(!(await r.text()).includes(key));
});

test('radar usa una segunda fuente si falla la primera y rechaza regiones antes de consultar',async()=>{
 const {fetchBusinesses,OVERPASS_FALLBACK}=await import('../src/providers.mjs');let calls=0;
 const data=await fetchBusinesses('frontera',async(url)=>{calls++;if(calls===1)return new Response('Unavailable',{status:503});assert.equal(url,OVERPASS_FALLBACK);return Response.json({elements:[],osm3s:{timestamp_osm_base:'2026-10-21T00:00:00Z'}})});
 assert.equal(calls,2);assert.deepEqual(data.elements,[]);
 await assert.rejects(fetchBusinesses('invalid',async()=>{throw Error('should not fetch')}),/Región no admitida/);
});

test('todos los usuarios del proyecto pueden consultar IA sin dar escritura a viewers',async()=>{
 const {projectMethodAllowed:allowed}=await import('../namecheap/server/access.mjs');
 for(const endpoint of ['/api/ai/analyze','/api/ai/evidence'])assert.equal(allowed('viewer',endpoint,'POST'),true);
 for(const endpoint of ['/api/workspace','/api/agent/import','/api/agent/run','/api/admin/users'])assert.equal(allowed('viewer',endpoint,'PUT'),false);
 assert.equal(allowed('viewer','/api/workspace','GET'),true);
 assert.equal(allowed(null,'/api/ai/analyze','POST'),false);
 assert.equal(allowed('editor','/api/workspace','PUT'),true);
});

test('/pulso sirve la app React compilada sin la interfaz vieja y con el puente de sesión', async()=>{
 const source=await readFile('namecheap/server/main.mjs','utf8');
 assert.match(source,/pulsoUiDir=path\.join\(root,'projects\/pulso-ui\/public'\)/);assert.match(source,/path\.join\(pulsoUiDir,'index\.html'\)/);
 assert.doesNotMatch(source,/src\/index\.html/);
 assert.match(source,/<script src="\/auth\/pulso-session\.js"><\/script>/);
 assert.match(source,/<meta name="pulso-nonce" content="\$\{nonce\}">/);
 assert.match(source,/randomBytes\(16\)\.toString\('base64'\)/);
 assert.match(source,/'nonce-\$\{nonce\}'/);
 assert.doesNotMatch(source,/nonce-\$\{u\.csrf\}/);
 assert.match(source,/startsWith\('\/pulso-app\/assets\/'\)/);
 assert.match(source,/'\.woff2':\s*'font\/woff2'/);
 assert.match(source,/max-age=31536000, immutable/);
 assert.match(source,/X-Content-Type-Options':\s*'nosniff'/);
});

test('el build publica los assets de la app React bajo /pulso-app/assets con su content-type', async()=>{
 const {execFileSync}=await import('node:child_process');
 execFileSync(process.execPath,['scripts/build.mjs'],{stdio:'pipe'});
 const {assets}=await import('../dist/server/assets.mjs');
 const appKeys=Object.keys(assets).filter(k=>k.startsWith('/pulso-app/assets/'));
 const js=appKeys.filter(k=>k.endsWith('.js')),css=appKeys.filter(k=>k.endsWith('.css'));
 assert.ok(js.length>0,'falta un bundle JS de la app');
 assert.ok(css.length>0,'falta un CSS de la app');
 for(const k of js)assert.equal(assets[k].type,'text/javascript; charset=utf-8',k);
 for(const k of css)assert.equal(assets[k].type,'text/css; charset=utf-8',k);
 // Los binarios (woff/woff2/png) no entran al mapa: los sirve namecheap desde disco.
 assert.equal(appKeys.filter(k=>/\.(woff2?|png)$/.test(k)).length,0);
 assert.equal(assets['/index.html'].body,await readFile('projects/pulso-ui/public/index.html','utf8'));
});
