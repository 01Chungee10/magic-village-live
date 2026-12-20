// AudioWorklet. Keep the input device's native rate (including 44.1 kHz on
// Safari) and convert to little-endian, single-channel PCM16 at 24 kHz.
const hz=24000,frames=hz/10,phases=160;

// Windowed sinc, with a cutoff below the lower Nyquist frequency. Filter
// state and the fractional sampling position survive each render quantum.
function filters(rate,radius){
 const cutoff=.9*Math.min(1,hz/rate);
 return Array.from({length:phases+1},(_,phase)=>{
  const row=new Float32Array(2*radius+1);
  let sum=0;
  for(let j=0;j<row.length;j++){
   const x=j-radius-phase/phases;
   const w=.42+.5*Math.cos(Math.PI*x/radius)+.08*Math.cos(2*Math.PI*x/radius);
   row[j]=(x?Math.sin(Math.PI*cutoff*x)/(Math.PI*x):cutoff)*w;
   sum+=row[j];
  }
  for(let j=0;j<row.length;j++)row[j]/=sum;
  return row;
 });
}

export class PCMEncoder{
 constructor(rate,emit){
  this.rate=rate;this.emit=emit;
  this.radius=rate===hz?0:Math.ceil(14*Math.max(1,rate/hz));
  if(this.radius)this.table=filters(rate,this.radius);
  this.ring=new Float32Array(2*this.radius+1);
  this.input=0;this.output=0;
  this.packet=new DataView(new ArrayBuffer(2*frames));
  this.offset=0;
 }
 push(channels){
  if(!channels.length)return;
  for(let i=0;i<channels[0].length;i++){
   let mono=0;
   for(let c=0;c<channels.length;c++)mono+=channels[c][i];
   this.write(mono/channels.length);
  }
 }
 write(sample,until=Infinity){
  const {radius:r,ring}=this;
  ring[this.input++%ring.length]=sample;
  while(this.output<until){
   const pos=this.output*this.rate/hz;
   const center=Math.floor(pos);
   if(center+r>=this.input)break;
   let v=sample;
   if(r){
    const row=this.table[Math.round((pos-center)*phases)];
    let k=(center-r+ring.length)%ring.length;
    v=0;
    for(let j=0;j<row.length;j++){
     v+=row[j]*ring[k];
     if(++k===ring.length)k=0;
    }
   }
   this.output++;
   this.packet.setInt16(this.offset,Math.min(32767,Math.max(-32768,Math.round(v*32768))),true);
   this.offset+=2;
   if(this.offset===2*frames){
    this.emit(new Uint8Array(this.packet.buffer));
    this.packet=new DataView(new ArrayBuffer(2*frames));this.offset=0;
   }
  }
 }
 flush(){
  const count=Math.round(this.input*hz/this.rate);
  while(this.output<count)this.write(0,count);
  if(this.offset)this.emit(new Uint8Array(this.packet.buffer.slice(0,this.offset)));
  this.offset=0;
 }
}

if(typeof registerProcessor==='function'){
 class Capture extends AudioWorkletProcessor{
  constructor(){
   super();
   this.encoder=new PCMEncoder(sampleRate,a=>this.port.postMessage(a,[a.buffer]));
   this.port.onmessage=({data})=>{
    if(!this.encoder||data!=='stop')return;
    this.encoder.flush();this.encoder=null;
    this.port.postMessage('stopped');
   };
  }
  process(inputs){
   if(!this.encoder)return false;
   this.encoder.push(inputs[0]);
   // Never route microphone samples to the output.
   return true;
  }
 }
 registerProcessor('harbor-pcm',Capture);
}
