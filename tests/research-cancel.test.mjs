import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {diskBucket} from '../scripts/storage.mjs';
import {researchAPI} from '../src/research.mjs';
import {projectMethodAllowed} from '../namecheap/server/access.mjs';
const req=(method,pathname,user,body)=>new Request('https://pulso.test'+pathname,{method,headers:{'oai-authenticated-user-id':user,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function setup(){
 const dir=await mkdtemp(path.join(tmpdir(),'research-cancel-'));
 const env={NVIDIA_API_KEY:'nvapi-falsa',TAVILY_API_KEY:'tvly-falsa',BUCKET:diskBucket(dir)};
 const pending=[];const ctx={waitUntil:p=>pending.push(p)};
 let aborted=false;
 const fetcher=(url,options={})=>new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>resolve(Response.json({results:[]})),300);
  options.signal?.addEventListener('abort',()=>{aborted=true;clearTimeout(timer);reject(new DOMException('abort','AbortError'))});
 });
 return {dir,env,ctx,pending,fetcher,wasAborted:()=>aborted};
}
const start=async(s,user)=>{const r=await researchAPI(req('POST','/api/ai/research',user,{company:{name:'Panadería Sol'}}),s.env,s.ctx,s.fetcher);assert.equal(r.status,202);return (await r.json()).jobId};
test('cancelar un trabajo propio responde 200 y el run no lo pisa',async()=>{
 const s=await setup();try{
  const id=await start(s,'u1');
  const r=await researchAPI(req('POST',`/api/ai/research/${id}/cancel`,'u1'),s.env,s.ctx,s.fetcher);
  assert.equal(r.status,200);assert.deepEqual(await r.json(),{id,status:'cancelled'});
  await Promise.all(s.pending.map(p=>p.catch(()=>{})));await wait(400);
  const g=await (await researchAPI(req('GET',`/api/ai/research/${id}`,'u1'),s.env,s.ctx,s.fetcher)).json();
  assert.equal(g.status,'cancelled');assert.ok(g.cancelledAt);assert.ok(s.wasAborted());
  await Promise.all(s.pending.map(p=>p.catch(()=>{})));
  const again=await researchAPI(req('POST','/api/ai/research','u1',{company:{name:'Otra'}}),s.env,s.ctx,s.fetcher);
  assert.equal(again.status,202);
 }finally{await Promise.all(s.pending.map(p=>p.catch(()=>{})));await rm(s.dir,{recursive:true,force:true})}
});
test('el cupo se libera recién cuando el run termina, no al cancelar',async()=>{
 const s=await setup();try{
  const slow=()=>new Promise(r=>setTimeout(()=>r(Response.json({results:[]})),250));
  const id=(await (await researchAPI(req('POST','/api/ai/research','u1',{company:{name:'Sol'}}),s.env,s.ctx,slow)).json()).jobId;
  assert.equal((await researchAPI(req('POST',`/api/ai/research/${id}/cancel`,'u1'),s.env,s.ctx,slow)).status,200);
  assert.equal((await researchAPI(req('POST','/api/ai/research','u1',{company:{name:'Otra'}}),s.env,s.ctx,slow)).status,409);
  await Promise.all(s.pending.map(p=>p.catch(()=>{})));
  assert.equal((await (await researchAPI(req('GET',`/api/ai/research/${id}`,'u1'),s.env,s.ctx,slow)).json()).status,'cancelled');
 }finally{await Promise.all(s.pending.map(p=>p.catch(()=>{})));await rm(s.dir,{recursive:true,force:true})}
});
test('cancelar el trabajo de otro usuario o inexistente da 404',async()=>{
 const s=await setup();try{
  const id=await start(s,'u1');
  assert.equal((await researchAPI(req('POST',`/api/ai/research/${id}/cancel`,'u2'),s.env,s.ctx,s.fetcher)).status,404);
  assert.equal((await researchAPI(req('POST',`/api/ai/research/${crypto.randomUUID()}/cancel`,'u1'),s.env,s.ctx,s.fetcher)).status,404);
  assert.equal((await researchAPI(req('POST','/api/ai/research/xx/cancel','u1'),s.env,s.ctx,s.fetcher)).status,404);
 }finally{await Promise.all(s.pending.map(p=>p.catch(()=>{})));await rm(s.dir,{recursive:true,force:true})}
});
test('un cancel no pisa un informe que se completó entre la lectura y la escritura',async()=>{
 const s=await setup();try{
  const id=crypto.randomUUID(),key=`research/u1/${id}.json`;
  await s.env.BUCKET.put(key,JSON.stringify({id,status:'running',createdAt:new Date().toISOString()}));
  const real=s.env.BUCKET;let raced=false;
  s.env.BUCKET={get:k=>real.get(k),put:async(k,v,o)=>{if(!raced){raced=true;await real.put(k,JSON.stringify({id,status:'complete',createdAt:new Date().toISOString()}))}return real.put(k,v,o)}};
  const r=await researchAPI(req('POST',`/api/ai/research/${id}/cancel`,'u1'),s.env,s.ctx,s.fetcher);
  assert.equal(r.status,409);assert.equal((await r.json()).status,'complete');
  assert.equal((await (await real.get(key)).json()).status,'complete');
 }finally{await rm(s.dir,{recursive:true,force:true})}
});
test('cancelar un trabajo ya terminado da 409',async()=>{
 const s=await setup();try{
  const id=crypto.randomUUID();
  await s.env.BUCKET.put(`research/u1/${id}.json`,JSON.stringify({id,status:'complete',createdAt:new Date().toISOString()}));
  const r=await researchAPI(req('POST',`/api/ai/research/${id}/cancel`,'u1'),s.env,s.ctx,s.fetcher);
  assert.equal(r.status,409);assert.equal((await r.json()).status,'complete');
 }finally{await rm(s.dir,{recursive:true,force:true})}
});
test('access.mjs permite la ruta de cancelar a quien solo ve, y ninguna otra',()=>{
 const id=crypto.randomUUID();
 assert.equal(projectMethodAllowed('viewer',`/api/ai/research/${id}/cancel`,'POST'),true);
 assert.equal(projectMethodAllowed('viewer',`/api/ai/research/${id}`,'POST'),false);
 assert.equal(projectMethodAllowed('viewer',`/api/ai/research/${id}/cancel/x`,'POST'),false);
 assert.equal(projectMethodAllowed('viewer','/api/workspace','POST'),false);
});
