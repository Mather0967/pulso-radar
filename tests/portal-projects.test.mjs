import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {randomUUID} from 'node:crypto';
import {availableProjects,mergeProjectGrants,projectAccess,renderProjectsPage} from '../namecheap/server/projects.mjs';
import {clientAddress,sessionCookie,SESSION_COOKIES,originAllowed} from '../namecheap/server/auth.mjs';
import {createLandurPortal,storageDiagnosis} from '../namecheap/server/landur.mjs';
import {portalFixture} from './helpers/portal-fixture.mjs';

test('catálogo: permisos independientes y administradores ven ambos proyectos',()=>{
  assert.deepEqual(availableProjects({active:true,role:'admin'}).map(p=>p.id),['pulso','landur','studio','retail']);
  // Studio y Retail son solo para administradores: ni una asignación explícita los habilita para un miembro.
  assert.equal(projectAccess({active:true,role:'member',projects:{studio:'editor'}},'studio'),null);
  assert.equal(projectAccess({active:true,role:'member',projects:{retail:'editor'}},'retail'),null);
  assert.throws(()=>mergeProjectGrants({},{projects:{studio:'viewer'}}));
  assert.throws(()=>mergeProjectGrants({},{projects:{retail:'viewer'}}));
  assert.deepEqual(availableProjects({active:true,role:'member',projects:{pulso:'editor'}}).map(p=>p.id),['pulso']);
  assert.equal(projectAccess({active:false,role:'admin'},'landur'),null);
  assert.equal(projectAccess({active:true,projects:{landur:'admin'}},'landur'),null);
  assert.deepEqual(mergeProjectGrants({pulso:'editor',landur:'viewer'},{access:'viewer'}),{pulso:'viewer',landur:'viewer'});
  assert.deepEqual(mergeProjectGrants({pulso:'editor',landur:'viewer'},{projects:{landur:null}}),{pulso:'editor'});
  assert.throws(()=>mergeProjectGrants({},{projects:{landur:'admin'}}));
  assert.throws(()=>mergeProjectGrants({},{projects:{other:'editor'}}));
  assert.match(renderProjectsPage({active:true,role:'admin',name:'<img src=x>'}),/&lt;img src=x&gt;/);
});
test('sin sesión no se exponen LANDUR ni exportaciones',async()=>{
  const f=await portalFixture();try{
    assert.equal((await f.request('/portal')).headers.get('location'),'/login');
    assert.equal((await f.request('/landur/')).headers.get('location'),'/landur/login');
    for(const route of ['/landur/api/state','/landur/api/export.csv','/api/projects'])assert.equal((await f.request(route)).status,401);
    assert.equal(fs.existsSync(path.join(f.root,'data/landur/landur.sqlite')),false);
  }finally{await f.close();}
});
test('login del portal abre LANDUR sin otra contraseña; Pulso aislado',async()=>{
  const f=await portalFixture();try{
    const pulso=await f.login('pulso'),landur=await f.login('landur'),admin=await f.login('admin');
    assert.equal((await f.request('/pulso',pulso)).status,200);
    assert.equal((await f.request('/landur/api/state',pulso)).status,403);
    assert.equal((await f.request('/pulso',landur)).status,403);
    assert.equal((await f.request('/api/workspace',landur)).status,403);
    // /portal con varios proyectos redirige a la SPA; el catálogo lo pide a /api/projects.
    const multi=await f.request('/portal',admin);assert.equal(multi.status,303);assert.equal(multi.headers.get('location'),'/portal/');
    const adminNames=(await(await f.request('/api/projects',admin)).json()).projects.map(p=>p.name);assert.ok(adminNames.includes('Pulso')&&adminNames.includes('LANDUR'));
    // Con un solo proyecto habilitado no hay selector: se entra directo y no se puede volver a elegir.
    const onlyLandur=await f.request('/portal',landur);assert.equal(onlyLandur.status,303);assert.equal(onlyLandur.headers.get('location'),'/landur/');
    const onlyPulso=await f.request('/portal',pulso);assert.equal(onlyPulso.status,303);assert.equal(onlyPulso.headers.get('location'),'/pulso');
    assert.doesNotMatch(await(await f.request('/portal',pulso)).text(),/Abrir LANDUR/);
    const boot=await(await f.request('/landur/api/session',landur)).json();assert.equal(boot.portal,true);assert.equal(boot.authenticated,true);assert.equal(boot.csrf,landur.csrf);
    const page=await(await f.request('/landur/',landur)).text();assert.match(page,/data-portal="true"/);assert.match(page,/src="\.\/app.js"/);
    assert.equal((await f.request('/landur',landur)).headers.get('location'),'/landur/');
    assert.equal((await f.request('/landur/api/login',{...landur,method:'POST',body:{password:'anything'}})).status,303,'la contraseña sola no entra: se piden las credenciales de la cuenta');
    assert.equal((await f.request('/landur/api/demo',{...landur,method:'POST',body:{}})).status,404);
    for(const route of ['/landur/server/ledger.mjs','/landur/data/landur.sqlite','/landur/.env'])assert.equal((await f.request(route,landur)).status,404);
  }finally{await f.close();}
});
test('viewer lee pero no escribe; editor usa CSRF y actor real; logout invalida ambos',async()=>{
  const f=await portalFixture();try{
    const editor=await f.login('landur'),reader=await f.login('reader');
    const body={kind:'account',name:'Caja QA',accountKind:'cash',currency:'UYU',opening:'100',cutoff:'2026-10-24',verified:true,accessible:true};
    const headers={'Idempotency-Key':randomUUID()};
    assert.equal((await f.request('/landur/api/commands',{...reader,method:'POST',body,headers})).status,403);
    assert.equal((await f.request('/landur/api/commands',{...editor,csrf:'wrong',method:'POST',body,headers})).status,403);
    assert.equal((await f.request('/landur/api/commands',{...editor,origin:'https://evil.test',method:'POST',body,headers})).status,403);
    assert.equal((await f.request('/landur/api/commands',{...editor,method:'POST',body,headers})).status,200);
    const state=await(await f.request('/landur/api/state',reader)).json();assert.equal(state.access,'viewer');assert.equal(state.accounts.length,1);assert.equal(state.audit[0].actor,'landur');
    assert.equal((await f.request('/landur/api/export.csv',reader)).status,200);
    for(const route of ['/landur/api/import/preview','/landur/api/import/commit'])assert.equal((await f.request(route,{...reader,method:'POST',body:{csv:''}})).status,403);
    assert.equal((await f.request('/landur/api/logout',{...reader,method:'POST',body:{}})).status,200);
    assert.equal((await f.request('/auth/me',reader)).status,401);assert.equal((await f.request('/landur/api/state',reader)).status,401);
  }finally{await f.close();}
});
test('admin asigna/revoca LANDUR sin tocar Pulso; UI legacy conserva otros grants',async()=>{
  const f=await portalFixture();try{
    const admin=await f.login('admin'),user=await f.login('pulso');
    assert.equal((await f.request('/api/admin/project-access',{...user,method:'PUT',body:{id:'pulso',projects:{landur:'editor'}}})).status,403);
    const save=await f.request('/api/admin/project-access',{...admin,method:'PUT',body:{id:'pulso',projects:{landur:'viewer'}}});
    assert.deepEqual((await save.json()).projects,{pulso:'editor',landur:'viewer'});
    assert.equal((await f.request('/auth/me',user)).status,401);
    const refreshed=await f.login('pulso');assert.equal((await f.request('/landur/api/state',refreshed)).status,200);
    const legacy=await f.request('/api/admin/users',{...admin,method:'PUT',body:{id:'pulso',access:'viewer',active:true,role:'member'}});assert.equal(legacy.status,200);
    assert.deepEqual(await f.store.transact(db=>db.users.find(u=>u.id==='pulso').projects),{pulso:'viewer',landur:'viewer'});
    assert.equal((await f.request('/api/admin/project-access',{...admin,method:'PUT',body:{id:'pulso',projects:{landur:null}}})).status,200);
    const final=await f.login('pulso');assert.equal((await f.request('/landur/api/state',final)).status,403);assert.equal((await f.request('/pulso',final)).status,200);
  }finally{await f.close();}
});
test('PWA montada: scope limitado y recursos sin datos personales',async()=>{
  const f=await portalFixture();try{
    const auth=await f.login('landur');
    const manifest=await(await f.request('/landur/manifest.webmanifest',auth)).json();
    assert.equal(new URL(manifest.scope,'http://localhost:4180/landur/manifest.webmanifest').pathname,'/landur/');
    assert.equal(new URL(manifest.start_url,'http://localhost:4180/landur/manifest.webmanifest').pathname,'/landur/');
    const sw=await f.request('/landur/sw.js',auth);assert.equal(sw.headers.get('service-worker-allowed'),'/landur/');
    assert.match(await sw.text(),/!SHELL.includes/);
    const js=await(await f.request('/landur/app.js',auth)).text();assert.match(js,/new URL\('\.\/', import.meta.url\)/);assert.match(js,/X-CSRF-Token/);
    assert.equal(fs.existsSync(path.join(f.root,'data/landur/landur.sqlite')),false);
  }finally{await f.close();}
});
test('la galleta de sesión usa __Host- en producción y el nombre simple en local',()=>{
  const prod=sessionCookie('abc',{secure:true});
  assert.match(prod,/^__Host-rivect_session=abc;/,'el prefijo ata la galleta al origen');
  for(const attribute of [/; Secure/,/Path=\//,/HttpOnly/,/SameSite=Strict/,/Max-Age=28800/])assert.match(prod,attribute);
  assert.doesNotMatch(prod,/Domain=/,'__Host- prohíbe Domain');
  assert.match(sessionCookie('abc',{secure:false}),/^rivect_session=abc;/,'en local se omite el prefijo para no exigir Secure');
  assert.match(sessionCookie('',{secure:true,maxAge:0}),/Max-Age=0/,'el cierre vence la galleta');
  assert.deepEqual(SESSION_COOKIES,['__Host-rivect_session','rivect_session'],'se leen ambos nombres durante la transición');
});
test('una sesión abierta antes del cambio a __Host- sigue sirviendo',async()=>{
  const f=await portalFixture();try{
    const {cookie}=await f.login('landur');
    const value=cookie.slice(cookie.indexOf('=')+1);
    assert.equal((await f.request('/landur/api/state',{cookie})).status,200,'el nombre viejo sigue valiendo');
    assert.equal((await f.request('/landur/api/state',{cookie:'__Host-rivect_session='+value})).status,200,'el nombre nuevo se acepta');
    assert.equal((await f.request('/landur/api/state',{cookie:'__Host-rivect_session=basura; rivect_session='+value})).status,200,'una galleta basura delante no anula la válida');
    assert.equal((await f.request('/landur/api/state',{cookie:'__Host-rivect_session=basura'})).status,401,'una galleta inventada no abre sesión');
  }finally{await f.close();}
});
test('el origen de escritura se compara por host, no por la cadena exacta',()=>{
  const post=headers=>({method:'POST',headers:new Headers(headers)});
  assert.equal(originAllowed(post({origin:'https://rivect.net'})),true);
  assert.equal(originAllowed(post({origin:'https://www.rivect.net'})),true,'www es el mismo sitio y el chequeo de Host ya lo admite');
  assert.equal(originAllowed(post({origin:'https://evil.example'})),false,'otro sitio sigue rechazado');
  assert.equal(originAllowed(post({origin:'https://rivect.net.evil.example'})),false,'no alcanza con contener el nombre');
  assert.equal(originAllowed(post({origin:'http://rivect.net'})),false,'en producción se exige https');
  assert.equal(originAllowed(post({origin:'null'})),false,'un origen opaco sin declaración del navegador no sirve');
  assert.equal(originAllowed(post({origin:'null','sec-fetch-site':'same-origin'})),true,'Origin null solo se acepta si el navegador declara same-origin');
  assert.equal(originAllowed(post({origin:'null','sec-fetch-site':'cross-site'})),false,'Origin null con cross-site sigue rechazado');
  assert.equal(originAllowed(post({})),false,'sin Origin ni declaración del navegador se rechaza');
  assert.equal(originAllowed(post({'sec-fetch-site':'cross-site'})),false);
  assert.equal(originAllowed(post({'sec-fetch-site':'same-origin'})),true,'sin Origin, el navegador declara que es del mismo sitio');
  assert.equal(originAllowed(post({origin:'http://127.0.0.1:4321'}),{local:true}),true,'en local cualquier nombre del loopback');
  assert.equal(originAllowed(post({origin:'https://rivect.net'}),{local:true}),false,'en local no entra el sitio real');
  assert.equal(originAllowed(post({origin:'http://localhost:8080'}),{base:'http://localhost:4180'}),true,'el montaje de LANDUR deduce el modo local del origen base');
  assert.equal(originAllowed({method:'GET',headers:new Headers()}),true,'leer nunca se bloquea');
});
test('el rechazo por origen dice cuál llegó y deja una línea en el log',async()=>{
  const f=await portalFixture();const logs=[];const original=console.warn;console.warn=(...args)=>logs.push(args.join(' '));
  try{
    const post=(headers,path='/auth/login')=>fetch(f.base+path,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:'{}'});
    const evil=await post({origin:'https://evil.example','sec-fetch-site':'cross-site'});
    assert.equal(evil.status,403);
    assert.deepEqual(await evil.json(),{error:'Origen no admitido.',origin:'https://evil.example',secFetchSite:'cross-site'},'la respuesta nombra el origen recibido');
    assert.deepEqual(await (await post({})).json(),{error:'Origen no admitido.',origin:'(sin cabecera Origin)'},'sin cabecera el mensaje lo dice');
    const long=await (await post({origin:'https://'+'a'.repeat(400)+'.example'})).json();
    assert.equal(long.origin.length,200,'el origen reflejado se acota');
    const landur=await fetch(f.base+'/landur/api/login',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded',origin:'https://evil.example'},body:'email=a%40b.invalid&password=intento-invalido-largo'});
    assert.equal((await landur.json()).origin,'https://evil.example','LANDUR informa el mismo dato');
  }finally{console.warn=original;await f.close();}
  const parsed=logs.map(line=>{try{return JSON.parse(line)}catch{return null}});
  assert.ok(parsed.some(entry=>entry?.event==='origin-rejected'&&entry.origin==='https://evil.example'&&entry.path==='/auth/login'&&entry.secFetchSite==='cross-site'),'el log identifica el rechazo');
  assert.ok(parsed.some(entry=>entry?.event==='origin-rejected'&&entry.path==='/landur/api/login'),'LANDUR registra su propio rechazo');
});
test('www redirige al ápex conservando método y ruta, y no copia un destino ajeno',async()=>{
  const f=await portalFixture();try{
    const port=f.server.address().port;
    const call=(method,path,host)=>new Promise((resolve,reject)=>{
      const req=http.request({port,host:'127.0.0.1',path,method,headers:{host}},res=>{res.resume();res.on('end',()=>resolve({status:res.statusCode,location:res.headers.location}))});
      req.on('error',reject);req.end();
    });
    assert.deepEqual(await call('GET','/login','www.rivect.net'),{status:308,location:'https://rivect.net/login'},'la página de acceso queda en un solo nombre');
    assert.deepEqual(await call('POST','/auth/login?x=1','www.rivect.net:443'),{status:308,location:'https://rivect.net/auth/login?x=1'},'308 conserva el método y el cuerpo del acceso');
    assert.equal((await call('GET','/login','rivect.net')).status,200,'el ápex no redirige');
    assert.equal((await call('GET','//evil.example/x','www.rivect.net')).location,'https://rivect.net/','un destino absoluto no se copia');
  }finally{await f.close();}
});
test('el acceso no falla por entrar con otro nombre del mismo servidor',async()=>{
  const f=await portalFixture();try{
    const body=JSON.stringify({email:'landur@example.test',password:f.password});
    const post=headers=>fetch(f.base+'/auth/login',{method:'POST',headers:{'Content-Type':'application/json',...headers},body});
    assert.equal((await post({origin:'http://127.0.0.1:4180'})).status,200,'127.0.0.1 y localhost son el mismo servidor');
    assert.equal((await post({'sec-fetch-site':'same-origin'})).status,200,'sin Origin pero del mismo sitio');
    assert.equal((await post({})).status,403,'sin ninguna señal de origen se rechaza');
    assert.equal((await post({origin:'https://evil.example'})).status,403,'un origen ajeno no inicia sesión');
  }finally{await f.close();}
});
test('clave de cliente: X-Forwarded-For solo se confía detrás del proxy local',()=>{
  // El par loopback es el proxy de LiteSpeed/Passenger; ahí el último salto es real.
  assert.equal(clientAddress({peer:'127.0.0.1',forwarded:'203.0.113.10, 198.51.100.7'}),'198.51.100.7');
  assert.equal(clientAddress({peer:'::1',forwarded:'203.0.113.10'}),'203.0.113.10');
  assert.equal(clientAddress({peer:'::ffff:127.0.0.1',forwarded:'203.0.113.10'}),'203.0.113.10');
  // Un par público o de red privada no está detrás de ese proxy: la cabecera no se cree.
  assert.equal(clientAddress({peer:'203.0.113.77',forwarded:'198.51.100.7'}),'203.0.113.77');
  assert.equal(clientAddress({peer:'10.0.0.5',forwarded:'198.51.100.7'}),'10.0.0.5');
  assert.equal(clientAddress({peer:'198.51.100.7',forwarded:''}),'198.51.100.7');
  assert.equal(clientAddress({peer:undefined}),'unknown');
});
test('el límite de intentos es por cliente: diez fallos de una IP no bloquean a otra',async()=>{
  const f=await portalFixture();try{
    const wrong={method:'POST',body:{email:'admin@example.test',password:'contraseña-incorrecta-de-qa'},headers:{'X-Forwarded-For':'203.0.113.10'}};
    let blocked;
    for(let i=0;i<11;i++)blocked=await f.request('/auth/login',wrong);
    assert.equal(blocked.status,429,'la décima falla corta el intento de esa IP');
    const other=await f.request('/auth/login',{...wrong,headers:{'X-Forwarded-For':'198.51.100.7'}});
    assert.equal(other.status,401,'otra IP no hereda el bloqueo de la primera');
    const valid=await f.request('/auth/login',{...wrong,headers:{'X-Forwarded-For':'192.0.2.44'},body:{email:'admin@example.test',password:f.password}});
    assert.equal(valid.status,200,'una IP distinta entra con su contraseña correcta');
    const stillBlocked=await f.request('/auth/login',wrong);
    assert.equal(stillBlocked.status,429,'la IP bloqueada sigue cortada hasta que venza la ventana');
  }finally{await f.close();}
});
test('LANDUR tiene su propio acceso, con las credenciales de la cuenta',async()=>{
  const f=await portalFixture();try{
    const page=await f.request('/landur/login');
    const html=await page.text();
    assert.equal(page.status,200);
    assert.match(html,/action="\/landur\/api\/login"/);
    assert.match(html,/name="email"/);assert.match(html,/type="password"/);
    assert.match(html,/src="\/landur\/wordmark.png"/);
    // Ni el selector de proyectos ni el login del portal: solo el proyecto.
    assert.doesNotMatch(html,/href="\/portal"/);assert.doesNotMatch(html,/href="\/login"/);
    assert.doesNotMatch(html,/Mis proyectos/);
    // Las credenciales son las mismas: el correo y la contraseña del portal entran a LANDUR.
    const form=password=>({method:'POST',raw:new URLSearchParams({email:'landur@example.test',password}).toString(),headers:{'Content-Type':'application/x-www-form-urlencoded'}});
    const enter=await f.request('/landur/api/login',form(f.password));
    assert.equal(enter.status,303);assert.equal(enter.headers.get('location'),'/landur/');
    const setCookie=enter.headers.get('set-cookie')||'';
    assert.match(setCookie,/HttpOnly/);assert.match(setCookie,/SameSite=Strict/);assert.match(setCookie,/Path=\//);
    const cookie=setCookie.split(';')[0];
    const app=await f.request('/landur/',{cookie});assert.equal(app.status,200);assert.match(await app.text(),/data-portal="true"/);
    // Credenciales equivocadas: vuelven al acceso de LANDUR sin abrir sesión.
    const wrong=await f.request('/landur/api/login',form('contraseña-que-no-existe'));
    assert.equal(wrong.status,303);assert.equal(wrong.headers.get('location'),'/landur/login?e=credenciales');
    assert.equal(wrong.headers.get('set-cookie'),null);
    // Un sitio ajeno no puede iniciar sesión en nombre del visitante.
    assert.equal((await f.request('/landur/api/login',{...form(f.password),origin:'https://evil.test'})).status,403);
    // Con sesión y permiso, la pantalla de acceso no se vuelve a mostrar.
    assert.equal((await f.request('/landur/login',{cookie})).headers.get('location'),'/landur/');
  }finally{await f.close();}
});
test('quien entra sin permiso ve el aviso de LANDUR y puede cerrar sesión',async()=>{
  const f=await portalFixture();try{
    const none=await f.login('none');
    const denied=await f.request('/landur/',none);
    assert.equal(denied.status,403);
    const html=await denied.text();
    assert.match(html,/LANDUR no está habilitado/);
    assert.doesNotMatch(html,/Mis proyectos/);assert.doesNotMatch(html,/href="\/portal"/);
    assert.ok(html.includes(`name="csrf" value="${none.csrf}"`),'el aviso ofrece cerrar sesión con su token');
    assert.equal((await f.request('/landur/api/state',none)).status,403);
    const out=await f.request('/landur/api/logout',{...none,method:'POST',raw:`csrf=${encodeURIComponent(none.csrf)}`,headers:{'Content-Type':'application/x-www-form-urlencoded'}});
    assert.equal(out.status,303);assert.equal(out.headers.get('location'),'/landur/login');
    assert.equal((await f.request('/landur/api/state',none)).status,401,'la sesión sin permiso también se cierra en el servidor');
  }finally{await f.close();}
});
test('falla de runtime o ruta LANDUR no derriba el selector de proyectos',async()=>{
  const handler=createLandurPortal({dataDir:'/tmp/unused-landur-test',projectRoot:'/nonexistent-landur-fixture'});
  const user={id:'a',name:'QA',active:true,role:'admin',csrf:'test'};
  assert.equal((await handler(new Request('https://rivect.net/landur/api/state'),user)).status,503);
  assert.equal((await handler(new Request('https://rivect.net/landur/'),user)).status,503);
  assert.equal((await handler(new Request('https://rivect.net/landur/api/session'),user)).status,200);
  // La respuesta de una falla inesperada ya no manda a «revisar el runtime»: dice qué pasó
  // con la referencia que aparece en el log y que el reintento no duplica nada.
  const failed=await handler(new Request('https://rivect.net/landur/api/commands',{method:'POST',
    headers:{'content-type':'application/json','x-landur-request':'1','x-csrf-token':'test','sec-fetch-site':'same-origin'},
    body:JSON.stringify({kind:'account',name:'Banco',accountKind:'bank',currency:'UYU',opening:'100',cutoff:'2026-11-05',verified:true,accessible:true})}),user);
  assert.equal(failed.status,503);
  const {error}=await failed.json();
  assert.doesNotMatch(error,/runtime/i,'el texto que confundía no puede volver');
  assert.match(error,/referencia [0-9a-f]{8}/,'el mensaje se puede cruzar con el log');
  assert.match(error,/no se duplica/,'el reintento seguro queda dicho');
  handler.close();
});
test('el error de almacenamiento se explica según su causa',()=>{
  const typed=(code,message)=>({code,message});
  assert.match(storageDiagnosis(typed('ERR_SQLITE_READONLY','attempt to write a readonly database')),/permisos/i);
  assert.match(storageDiagnosis(Object.assign(Error('disk I/O error'),{code:'ENOSPC'})),/lleno/i);
  assert.match(storageDiagnosis(typed('ERR_SQLITE_ERROR','database is locked')),/Otro proceso/i);
  assert.match(storageDiagnosis(typed('ERR_SQLITE_ERROR','database disk image is malformed')),/dañada/i);
  assert.match(storageDiagnosis(typed('ERR_SQLITE_ERROR','no such table: connections')),/faltan las tablas/i);
  // `node:sqlite` deja el nombre del código solo en el mensaje y el número en `errcode`.
  assert.match(storageDiagnosis({code:'ERR_SQLITE_ERROR',errcode:526,message:'unable to open database file'}),/permisos/i);
  assert.match(storageDiagnosis({code:'ERR_SQLITE_ERROR',errcode:8,message:'attempt to write a readonly database'}),/permisos/i);
  assert.match(storageDiagnosis({code:'ERR_SQLITE_ERROR',errcode:13,message:'database or disk is full'}),/lleno/i);
  assert.match(storageDiagnosis({code:'ERR_SQLITE_ERROR',errcode:5,message:'database is locked'}),/Otro proceso/i);
  assert.match(storageDiagnosis(typed('ERR_SQLITE_ERROR','cannot start a transaction within a transaction')),/No se pudo escribir/i);
  assert.equal(storageDiagnosis(Error('boom')),'','lo desconocido no inventa una causa');
});

test('el micrófono solo se habilita dentro de LANDUR: el portal sigue bloqueándolo', async () => {
  // Con `microphone=()` en todo el portal, el navegador bloquea el dictado de LANDUR sin
  // preguntar; habilitarlo a mano en los ajustes del sitio no cambia nada, porque la política
  // del servidor manda sobre el permiso del usuario.
  const f = await portalFixture();
  try {
    const landur = await f.login('landur');
    const app = await f.request('/landur/', landur);
    const policy = app.headers.get('permissions-policy') || '';
    assert.match(policy, /microphone=\(self\)/);
    assert.doesNotMatch(policy, /microphone=\(\)/);
    const login = await f.request('/login');
    assert.match(login.headers.get('permissions-policy') || '', /microphone=\(\)/);
  } finally { await f.close(); }
});

test('RIVECT Studio: solo administradores con sesión, sin rutas fuera de la lista',async()=>{
  const f=await portalFixture();try{
    assert.equal((await f.request('/studio/')).headers.get('location'),'/login');
    const admin=await f.login('admin'),pulso=await f.login('pulso');
    assert.equal((await f.request('/studio/',pulso)).status,403);
    assert.equal((await f.request('/studio',admin)).headers.get('location'),'/studio/');
    const page=await f.request('/studio/',admin);assert.equal(page.status,200);
    const html=await page.text();assert.match(html,/RIVECT Studio/);
    const asset=html.match(/src="\/studio\/(assets\/[^"]+\.js)"/)[1];
    const js=await f.request('/studio/'+asset,admin);assert.equal(js.status,200);assert.match(js.headers.get('content-type'),/javascript/);
    for(const route of ['/studio/../server/main.mjs','/studio/%2e%2e/server/main.mjs','/studio/package.json','/studio/src/main.tsx'])assert.equal((await f.request(route,admin)).status,404,route);
    assert.equal((await f.request('/studio/',{...admin,method:'POST',body:{}})).status,405);
    const catalog=(await(await f.request('/api/projects',admin)).json()).projects;
    const names=catalog.map(p=>p.name);
    assert.ok(names.includes('RIVECT Studio'),'el catálogo del portal lista Studio');
    // Cada demo de gestión tiene su acceso en la tarjeta de Studio, y cada acceso abre una demo que existe.
    const links=catalog.find(p=>p.id==='studio').links.map(l=>l.url);
    assert.deepEqual(links,['/studio/restaurantes/','/studio/odontologia/','/studio/automotora/']);
    for(const url of links)assert.equal((await f.request(url,admin)).status,200,url);
    assert.ok(names.includes('Rivect Retail Intelligence'),'y Retail');
  }finally{await f.close();}
});

test('RIVECT Studio: la demo de restaurantes vive en /studio/restaurantes/ solo con sesión de administrador',async()=>{
  const f=await portalFixture();try{
    assert.equal((await f.request('/studio/restaurantes/')).headers.get('location'),'/login');
    const admin=await f.login('admin'),pulso=await f.login('pulso');
    assert.equal((await f.request('/studio/restaurantes/',pulso)).status,403);
    assert.equal((await f.request('/studio/restaurantes',admin)).headers.get('location'),'/studio/restaurantes/');
    const page=await f.request('/studio/restaurantes/',admin);assert.equal(page.status,200);
    const html=await page.text();assert.match(html,/<title>Brasero/);
    const js=html.match(/src="\/studio\/restaurantes\/(assets\/[^"]+\.js)"/)[1];
    const script=await f.request('/studio/restaurantes/'+js,admin);
    assert.match(script.headers.get('content-type'),/javascript/);assert.match(script.headers.get('cache-control')||'',/immutable/);
    const photo=await f.request('/studio/restaurantes/photos/ojo-bife.jpg',admin);
    assert.equal(photo.status,200);assert.equal(photo.headers.get('content-type'),'image/jpeg');assert.match(photo.headers.get('cache-control')||'',/private/);
    // El Studio sigue siendo el Studio: su raíz no se confunde con la subcarpeta.
    assert.match(await(await f.request('/studio/',admin)).text(),/RIVECT Studio/);
    for(const route of ['/studio/restaurantes/../../server/main.mjs','/studio/restaurantes/src/main.tsx','/studio/restaurantes/inexistente.jpg','/studio/restaurantes/.env'])assert.equal((await f.request(route,admin)).status,404,route);
  }finally{await f.close();}
});

test('RIVECT Studio: la demo de clínicas odontológicas vive en /studio/odontologia/ solo con sesión de administrador',async()=>{
  const f=await portalFixture();try{
    assert.equal((await f.request('/studio/odontologia/')).headers.get('location'),'/login');
    const admin=await f.login('admin'),pulso=await f.login('pulso');
    assert.equal((await f.request('/studio/odontologia/',pulso)).status,403);
    assert.equal((await f.request('/studio/odontologia',admin)).headers.get('location'),'/studio/odontologia/');
    const html=await(await f.request('/studio/odontologia/',admin)).text();assert.match(html,/<title>Bahía Odontología/);
    for(const kind of ['js','css']){
      const file=html.match(new RegExp(`"/studio/odontologia/(assets/[^"]+\\.${kind})"`))[1];
      const res=await f.request('/studio/odontologia/'+file,admin);assert.equal(res.status,200,file);
    }
    assert.equal((await f.request('/studio/odontologia/favicon.svg',admin)).headers.get('content-type'),'image/svg+xml');
    for(const route of ['/studio/odontologia/../../server/main.mjs','/studio/odontologia/src/main.tsx','/studio/odontologia/.env'])assert.equal((await f.request(route,admin)).status,404,route);
  }finally{await f.close();}
});

test('RIVECT Studio: la demo de automotoras vive en /studio/automotora/ solo con sesión de administrador',async()=>{
  const f=await portalFixture();try{
    assert.equal((await f.request('/studio/automotora/')).headers.get('location'),'/login');
    const admin=await f.login('admin'),pulso=await f.login('pulso');
    assert.equal((await f.request('/studio/automotora/',pulso)).status,403);
    assert.equal((await f.request('/studio/automotora',admin)).headers.get('location'),'/studio/automotora/');
    const html=await(await f.request('/studio/automotora/',admin)).text();assert.match(html,/<title>Costanera Autos/);
    for(const kind of ['js','css']){
      const file=html.match(new RegExp(`"/studio/automotora/(assets/[^"]+\\.${kind})"`))[1];
      const res=await f.request('/studio/automotora/'+file,admin);assert.equal(res.status,200,file);
    }
    const font=html.match(/\/studio\/automotora\/assets\/[^"]+\.css/)[0];
    const woff=(await(await f.request(font,admin)).text()).match(/\/studio\/automotora\/assets\/[^)"']+\.woff2/)[0];
    assert.equal((await f.request(woff,admin)).headers.get('content-type'),'font/woff2');
    assert.equal((await f.request('/studio/automotora/favicon.svg',admin)).headers.get('content-type'),'image/svg+xml');
    for(const route of ['/studio/automotora/../../server/main.mjs','/studio/automotora/src/main.tsx','/studio/automotora/.env'])assert.equal((await f.request(route,admin)).status,404,route);
  }finally{await f.close();}
});

test('Rivect Retail Intelligence: solo administradores, con fallback de SPA',async()=>{
  const f=await portalFixture();try{
    assert.equal((await f.request('/retail/')).headers.get('location'),'/login');
    const admin=await f.login('admin'),pulso=await f.login('pulso');
    assert.equal((await f.request('/retail/',pulso)).status,403);
    assert.equal((await f.request('/retail',admin)).headers.get('location'),'/retail/');
    const page=await f.request('/retail/',admin);assert.equal(page.status,200);
    const html=await page.text();assert.match(html,/Rivect Retail Intelligence/);
    const asset=html.match(/src="\/retail\/(assets\/[^"]+\.js)"/)[1];
    const js=await f.request('/retail/'+asset,admin);assert.equal(js.status,200);assert.match(js.headers.get('content-type'),/javascript/);
    assert.match(js.headers.get('cache-control')||'',/private/);
    // Deep link del router: devuelve el shell y el cliente resuelve la ruta.
    assert.equal((await f.request('/retail/stock',admin)).status,200);
    for(const route of ['/retail/../server/main.mjs','/retail/%2e%2e/server/main.mjs','/retail/package.json','/retail/src/main.tsx','/retail/.gitignore'])assert.equal((await f.request(route,admin)).status,404,route);
    assert.equal((await f.request('/retail/',{...admin,method:'POST',body:{}})).status,405);
  }finally{await f.close();}
});

test('panel de administración: pestañas, escape del nombre y ausencia para miembros',()=>{
  const admin=renderProjectsPage({active:true,role:'admin',name:'<b>"Zoe"</b>'});
  assert.match(admin,/id="admin-panel"/);
  for(const tab of ['tab-users','tab-invite','tab-grants'])assert.match(admin,new RegExp('id="'+tab+'"'));
  assert.doesNotMatch(admin,/<b>"Zoe"<\/b>/);
  assert.match(admin,/&lt;b&gt;&quot;Zoe&quot;&lt;\/b&gt;/);
  const member=renderProjectsPage({active:true,role:'member',name:'Ana',projects:{pulso:'viewer'}});
  assert.doesNotMatch(member,/admin-panel/);
});

test('Retail publicado no incrusta fuentes data: que la CSP (font-src self) bloquea',()=>{
  const dir=path.join('projects','rivect-retail','public','assets');
  const css=fs.readdirSync(dir).filter(f=>f.endsWith('.css'));
  const html=fs.readFileSync(path.join('projects','rivect-retail','public','index.html'),'utf8');
  const used=css.filter(f=>html.includes(f));
  assert.ok(used.length>0,'el index publicado referencia su CSS');
  for(const f of used)assert.doesNotMatch(fs.readFileSync(path.join(dir,f),'utf8'),/url\(\s*["']?data:font/,`${f} trae fuentes incrustadas`);
});

test('invitar desde el panel: el cuerpo que arma el cliente asigna los permisos de Pulso y LANDUR',async()=>{
  const source=fs.readFileSync('namecheap/public/projects.mjs','utf8');
  const expr=source.match(/request\('\/api\/admin\/invite','POST',(\{[^;]*?\})\);/)?.[1];
  assert.ok(expr,'el cliente envía la invitación a /api/admin/invite');
  const fields={role:{value:'member'},pulso:{value:'editor'},landur:{value:'viewer'}};
  const body=new Function('email','fields',`return ${expr};`)('invitado@example.test',fields);
  const f=await portalFixture();
  try{
    const admin=await f.login('admin');
    const invite=await f.request('/api/admin/invite',{...admin,method:'POST',body});
    assert.equal(invite.status,200);
    const token=(await invite.json()).url.split('#')[1];
    assert.equal((await f.request('/auth/activate',{method:'POST',body:{token,name:'Invitado',password:'otra-clave-sintetica-larga'}})).status,200);
    const user=(await f.store.transact(db=>db.users.find(u=>u.email==='invitado@example.test')));
    assert.deepEqual(user.projects,{pulso:'editor',landur:'viewer'});
  }finally{await f.close();}
});

// /portal como SPA (projects/portal-ui/public, montada con createProjectSite en /portal/).
// Las rutas se piden sin normalizar (http crudo): fetch resolvería «..» antes de llegar al servidor.
const rawGet=(f,route,cookie='')=>new Promise((resolve,reject)=>{
  const req=http.request({port:f.server.address().port,host:'127.0.0.1',path:route,method:'GET',headers:{host:'localhost',...(cookie?{cookie}:{})}},res=>{
    const chunks=[];res.on('data',chunk=>chunks.push(chunk));res.on('end',()=>resolve({status:res.statusCode,location:res.headers.location,text:Buffer.concat(chunks).toString('utf8')}));
  });
  req.on('error',reject);req.end();
});

test('portal: /portal lleva a la URL del único proyecto y, con varios, a /portal/',async()=>{
  const f=await portalFixture();try{
    const admin=await f.login('admin'),pulso=await f.login('pulso'),landur=await f.login('landur'),reader=await f.login('reader');
    const expectRedirect=async(user,location)=>{const res=await f.request('/portal',user);assert.equal(res.status,303);assert.equal(res.headers.get('location'),location);};
    await expectRedirect(pulso,'/pulso');
    await expectRedirect(landur,'/landur/');
    await expectRedirect(reader,'/landur/');
    await expectRedirect(admin,'/portal/');
  }finally{await f.close();}
});

test('portal: /calendario redirige a /portal/calendario con sesión y sigue yendo a /login sin ella',async()=>{
  const f=await portalFixture();try{
    const pulso=await f.login('pulso');
    const moved=await f.request('/calendario',pulso);
    assert.equal(moved.status,303);
    assert.equal(moved.headers.get('location'),'/portal/calendario');
    assert.equal((await f.request('/calendario')).headers.get('location'),'/login');
  }finally{await f.close();}
});

test('portal: /portal/ sirve el build de la SPA, con fallback de rutas y sin archivos internos',async(t)=>{
  if(!fs.existsSync(path.join('projects','portal-ui','public','index.html')))return t.skip('falta el build de portal-ui');
  const f=await portalFixture();try{
    const index=fs.readFileSync(path.join('projects','portal-ui','public','index.html'),'utf8');
    const admin=await f.login('admin');
    const home=await f.request('/portal/',admin);
    assert.equal(home.status,200);
    assert.match(home.headers.get('content-type')||'',/text\/html/);
    assert.equal(await home.text(),index,'sirve el index.html del build');
    const deep=await f.request('/portal/cuenta',admin);
    assert.equal(deep.status,200);
    assert.equal(await deep.text(),index,'una ruta del cliente devuelve el shell');
    for(const route of ['/portal/../server/auth.mjs','/portal/%2e%2e/server/auth.mjs','/portal/.env']){
      assert.equal((await rawGet(f,route,admin.cookie)).status,404,route);
    }
  }finally{await f.close();}
});

test('portal: sin sesión, /portal/ y sus rutas van a /login',async()=>{
  const f=await portalFixture();try{
    assert.equal((await f.request('/portal/')).headers.get('location'),'/login');
    assert.equal((await f.request('/portal/cuenta')).headers.get('location'),'/login');
  }finally{await f.close();}
});
