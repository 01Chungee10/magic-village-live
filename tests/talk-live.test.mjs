import test from 'node:test';
import assert from 'node:assert/strict';
import {CLOUD_CONFIG} from '../platform/cloud-config.js';
import {connected,followup,liveEnabled} from '../talk/next.js';
import {routes} from '../talk/routes.js';
import {plan} from '../supabase/functions/talk-turn/lessons.mjs';

const code='fake-family-test-code-0123456789';
const codeKey='sparkle-family-pairing-code-v1',stateKey='sparkle-cloud-state-v2';
const {options}=plan('cream','full',[0]);
const cached=options.findIndex(o=>o.id===routes['cream-full-0']);
const other=1-cached;
const live=()=>Response.json({id:options[other].id});
const backup={index:cached,source:'backup'};

function browser(t){
 const values=new Map([[codeKey,code],[stateKey,JSON.stringify({familyId:'local-only',deviceKey:'private'})]]);
 const calls=[];
 const mock={values,calls,reply:live};
 const globals={
  isSecureContext:true,navigator:{onLine:true},localStorage:{getItem:k=>values.get(k)??null},
  fetch:async(url,init)=>{calls.push({url,...init});return mock.reply()}
 };
 for(const [name,value] of Object.entries(globals)){
  const old=Object.getOwnPropertyDescriptor(globalThis,name);
  Object.defineProperty(globalThis,name,{configurable:true,writable:true,value});
  t.after(()=>{if(old)Object.defineProperty(globalThis,name,old);else delete globalThis[name]});
 }
 mock.run=(signal=new AbortController().signal)=>followup('cream','full',[0],options,signal);
 return mock;
}

test('only paired, online, secure devices send the fixed lesson coordinates',async t=>{
 const m=browser(t);
 assert.equal(liveEnabled,true);
 assert.equal(CLOUD_CONFIG.enabled,true);
 assert.equal(connected(),true);
 assert.deepEqual(await m.run(),{index:other,source:'live'});
 assert.equal(m.calls.length,1);
 const r=m.calls[0];
 assert.equal(r.url,'https://'+CLOUD_CONFIG.projectRef+'.supabase.co/functions/v1/talk-turn');
 assert.equal(r.method,'POST');
 assert.deepEqual(r.headers,{apikey:CLOUD_CONFIG.publishableKey,'Content-Type':'application/json'});
 assert.deepEqual(JSON.parse(r.body),{code,scene:'cream',level:'full',path:[0]});
 assert.deepEqual([r.credentials,r.referrerPolicy,r.redirect,r.cache],['omit','no-referrer','error','no-store']);
});

test('no network for offline, insecure, malformed or unpaired state',async t=>{
 const m=browser(t);
 const prepared=async()=>{
  assert.equal(connected(),false);
  assert.deepEqual(await m.run(),{index:cached,source:'prepared'});
 };
 navigator.onLine=false;await prepared();navigator.onLine=true;
 globalThis.isSecureContext=false;await prepared();globalThis.isSecureContext=true;
 m.values.delete(codeKey);await prepared();
 m.values.set(codeKey,'bad code');await prepared();
 m.values.set(codeKey,code);m.values.set(stateKey,'bad json');await prepared();
 m.values.delete(stateKey);await prepared();
 assert.equal(m.calls.length,0);
});

test('quota, invalid IDs, failed transport and malformed responses use the prepared route',async t=>{
 const m=browser(t);
 for(const reply of [()=>new Response(null,{status:403}),()=>new Response(null,{status:503}),
  ()=>Response.json({id:'unpublished'}),()=>new Response('not JSON'),()=>{throw Error('offline')}]){
  m.reply=reply;
  assert.deepEqual(await m.run(),backup);
 }
});

test('aborted turns and pairing changes cannot accept stale live replies',async t=>{
 const m=browser(t);
 assert.deepEqual(await m.run(AbortSignal.abort()),backup);
 assert.equal(m.calls.length,0);
 const controller=new AbortController();
 m.reply=()=>{controller.abort();return live()};
 assert.deepEqual(await m.run(controller.signal),backup);
 assert.equal(m.calls[0].signal.aborted,true);
 m.reply=()=>{m.values.set(codeKey,code+'2');return live()};
 assert.deepEqual(await m.run(),backup);
});
