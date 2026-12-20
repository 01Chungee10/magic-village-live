// An explicitly selected, English-only alternative. Never send these samples
// over the network or silently switch microphone modes after a failure.
export async function openDevice({signal}){
 const local=await import('./offline.js');
 if(signal.aborted)throw new DOMException('Stopped','AbortError');
 let parts=[],size=0,closed=false;
 function clear(){parts=[];size=0}
 function close(){
  if(closed)return;
  closed=true;signal.removeEventListener('abort',close);clear();local.release();
 }
 signal.addEventListener('abort',close,{once:true});
 await local.prepare();
 if(closed)throw new DOMException('Stopped','AbortError');
 return {
  push(chunk){
   if(closed||size+chunk.byteLength>48000*12)return false;
   parts.push(chunk);size+=chunk.byteLength;return true;
  },
  async commit(){
   if(closed)throw new DOMException('Stopped','AbortError');
   // PCM16 mono WAV, little endian. Reuse the existing audited English worker.
   const header=new ArrayBuffer(44),d=new DataView(header);
   const tag=(offset,s)=>{for(let i=0;i<s.length;i++)d.setUint8(offset+i,s.charCodeAt(i))};
   const u16=(at,n)=>d.setUint16(at,n,true),u32=(at,n)=>d.setUint32(at,n,true);
   tag(0,'RIFF');u32(4,36+size);tag(8,'WAVEfmt ');u32(16,16);u16(20,1);u16(22,1);
   u32(24,24000);u32(28,48000);u16(32,2);u16(34,16);tag(36,'data');u32(40,size);
   const clip=new Blob([header,...parts],{type:'audio/wav'});
   clear();
   const text=(await local.transcribe(clip))?.trim();
   if(closed)throw new DOMException('Stopped','AbortError');
   if(!text||text.length>160||!/[a-z]/i.test(text))throw Error('no-speech');
   return text;
  },close
 };
}
