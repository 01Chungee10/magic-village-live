// Static OpenAI speech. Only published clip hashes ever leave the browser.
import {cue,voiceKey} from './voice-text.js?v=66';
const directory=new URL('../assets/audio/voice/',import.meta.url);
const clipCache = new Map();
const cacheLimit = 4 * 1024 * 1024;
let cacheSize = 0;
let current = null;
let context;
let catalog;
async function inventory(){
 if(!catalog)catalog=fetch(new URL('index.json?v=66',directory),{credentials:'omit',signal:AbortSignal.timeout(12000)})
   .then(r=>{if(!r.ok)throw Error('Inventory unavailable');return r.json()}).then(list=>new Set(list)).catch(e=>{catalog=null;throw e});
 return catalog;
}
async function resolveParts(parts) {
 const index=await inventory();
 const cues=(Array.isArray(parts)?parts:[parts]).map(cue).filter(Boolean);
 const list=await Promise.all(cues.map(async part=>{
   const id=await voiceKey(part);
   if(index.has(id))return [id];
   const bits=part.text.split(/(?<=[.?!])\s+|\n+/).map(text=>cue({text,lang:part.lang})).filter(Boolean);
   if(bits.length<2)return [];
   const keys=await Promise.all(bits.map(voiceKey));
   return keys.every(k=>index.has(k))?keys:[];
 }));
 // Never read a numbered option list with a missing label.
 const at=cues.findIndex(c=>c.text==='1번');
 const incomplete=list.some(x=>!x.length);
 if(at>=0&&list.slice(at).some(x=>!x.length))list.splice(at);
 return {ids:list.flat(),incomplete};
}
function emit(state){
 window.dispatchEvent(new CustomEvent('village:narration',{detail:state}));
}
let badge,timer;
function announce(message){
 clearTimeout(timer);
 if(!badge){
   badge=document.createElement('span');
   badge.id='voice-disclosure';
   badge.setAttribute('role','status');
   badge.style.cssText='position:fixed;z-index:2147483600;left:50%;top:max(env(safe-area-inset-top),6px);transform:translateX(-50%);color:white;background:#291f49f5;font:600 14px/1.5 system-ui,sans-serif;padding:5px 13px;border:1px solid #bfb2e9;border-radius:14px;pointer-events:none;text-align:center;max-width:90vw;width:max-content;word-break:keep-all;';
 }
 if(message){
   (document.querySelector('dialog[open]')||document.body).append(badge);
   badge.textContent=message;
   timer=setTimeout(()=>badge.remove(),2600);
 }else badge.remove();
}

function cacheClip(key, bytes) {
  if (bytes.byteLength > cacheLimit || clipCache.has(key)) return;
  clipCache.set(key, bytes);
  cacheSize += bytes.byteLength;
  while (cacheSize > cacheLimit || clipCache.size > 32) {
    const oldest = clipCache.keys().next().value;
    cacheSize -= clipCache.get(oldest).byteLength;
    clipCache.delete(oldest);
  }
}

function cancelled() {
  return new DOMException('Playback stopped', 'AbortError');
}

function playUntilFinished(signal, start) {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(cancelled());
    let release;
    let done = false;
    function finish(error) {
      if (done) return;
      done = true;
      signal.removeEventListener('abort', onAbort);
      release?.();
      error ? reject(error) : resolve();
    }
    function onAbort() { finish(cancelled()); }
    signal.addEventListener('abort', onAbort, { once: true });
    try { release = start(() => finish(), error => finish(error)); }
    catch (error) { finish(error); }
  });
}

function primePlayer() {
  // iOS requires audio to be unlocked by the original button event, before fetching.
  try {
    const AudioContext = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (AudioContext) {
      if (!context || context.state === 'closed') context = new AudioContext();
      void context.resume().catch(() => {});
      return { context };
    }
  } catch { /* HTML audio remains available on some older devices. */ }
  if (!globalThis.Audio) return {};
  const audio = new Audio();
  // A silent one-sample WAV unlocks this element for the subsequent MP3.
  audio.src = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQEAAACA';
  void audio.play().catch(() => {});
  return { audio };
}

async function audioBytes(key,signal){
 if(signal.aborted)throw cancelled();
 if(clipCache.has(key))return clipCache.get(key);
 const request=new AbortController();
 const abort=()=>request.abort();
 signal.addEventListener('abort',abort,{once:true});
 const timer=setTimeout(abort,12000);
 try {
   const response=await fetch(new URL(key+'.mp3',directory),{signal:request.signal,credentials:'omit'});
   if(!response.ok)throw Error('Audio unavailable');
   const bytes=await response.arrayBuffer();
   if(!bytes.byteLength||bytes.byteLength>cacheLimit)throw Error('Invalid clip');
   if(signal.aborted)throw cancelled();
   cacheClip(key,bytes);
   return bytes;
 }finally{
   clearTimeout(timer);signal.removeEventListener('abort',abort);
 }
}

async function playClip(player, bytes, rate, signal, started) {
  if (player.context) {
    const ctx = player.context;
    const buffer = await ctx.decodeAudioData(bytes.slice(0));
    if (ctx.state !== 'running') throw new Error('Audio suspended');
    return playUntilFinished(signal, (end) => {
      const clip = ctx.createBufferSource();
      clip.buffer = buffer;
      clip.playbackRate.value = rate;
      clip.connect(ctx.destination);
      clip.onended = end;
      clip.start();
      started();
      return () => {
        clip.onended = null;
        try { clip.stop(); } catch { /* Naturally ended. */ }
        clip.disconnect();
      };
    });
  }
  if (!player.audio) throw new Error('Audio unavailable');
  return playUntilFinished(signal, (end, fail) => {
    const audio = player.audio;
    const url = URL.createObjectURL(new Blob([bytes], { type: 'audio/mpeg' }));
    audio.onended = end;
    audio.onerror = () => fail(new Error('Audio playback failed'));
    audio.src = url;
    audio.playbackRate = rate;
    void audio.play().then(() => { if (!signal.aborted) started(); }, fail);
    return () => {
      audio.onended = audio.onerror = null;
      audio.pause();
      audio.removeAttribute('src');
      URL.revokeObjectURL(url);
    };
  });
}

export function stopNarration(){
 if(!current)return;
 const previous=current;
 current=null;
 previous.abort();
 announce('');
 emit(false);
}
export async function speakNarration(parts,{onStatus=()=>{},slow=false}={}){
 current?.abort();
 const run=new AbortController(),signal=run.signal;
 current=run;
 emit(true);
 const player=primePlayer();
 const status=text=>{if(current===run)onStatus(text)};
 try {
   announce('AI 음성으로 읽어 드립니다.');
   status('AI 음성을 준비하고 있어요.');
   const {ids,incomplete}=await resolveParts(parts);
   if(signal.aborted)return;
   if(!ids.length)throw Error('No recorded cues');
   let upcoming=null;
   for(const [i,key] of ids.entries()){
     if(signal.aborted)return;
     const bytes=await (upcoming||audioBytes(key,signal));
     if(signal.aborted)return;
     if(!bytes)throw Error('Clip unavailable');
     await playClip(player,bytes,slow ? .88 : 1,signal,()=>{
       if(i===0){
         const text=incomplete?'AI 음성 · 준비된 부분만 읽습니다.':'AI 음성으로 읽고 있어요.';
         status(text);announce(text);
       }
       if(!signal.aborted&&ids[i+1])upcoming=audioBytes(ids[i+1],signal).catch(()=>null);
     });
   }
   status('');
 }catch{
   if(!signal.aborted){
     const message='이 부분은 음성을 재생할 수 없어요. 화면의 글을 확인해 주세요.';
     status(message);announce(message);
   }
 }finally{
   if(current===run){current=null;emit(false)}
 }
}
if(typeof window!=='undefined'){
 window.addEventListener('pagehide',stopNarration);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopNarration()});
}
