// End a single microphone turn using timing only. The detector sees one
// 20 ms PCM frame at a time. No words or audio are saved between turns.
export function endpoint({rate=24000,pauseMs=1150}={}){
 const stride=Math.max(1,Math.floor(rate/6000));
 const frame=new Float32Array(Math.round(rate*.02/stride));
 const frameSamples=frame.length*stride;
 const pauseSamples=Math.round(rate*pauseMs/1000);
 let state='quiet',noise=12,history=0,quiet=0,index=0,sum=0;

 // Look for repeating vowel energy in the speech band. Requiring a dip
 // before a peak rejects slow rumble. A single sharp click has no repeat.
 function periodic(){
  let dipped=false;
  for(let lag=1;lag<=frame.length*.60;lag++){
   let match=0,energy=0;
   for(let i=lag;i<frame.length;i++){
    const x=frame[i],y=frame[i-lag];
    match+=2*x*y;
    energy+=x*x+y*y;
   }
   if(match<=0)dipped=true;
   if(dipped&&lag>=frame.length/14&&match>energy*.56)return true;
  }
  return false;
 }
 function measure(){
  let mean=0,power=0;
  for(const x of frame)mean+=x;
  mean/=frame.length;
  for(let i=0;i<frame.length;i++){
   frame[i]-=mean;
   power+=frame[i]*frame[i];
  }
  const rms=Math.sqrt(power/frame.length);
  const voiced=rms>Math.max(24,noise*(state==='quiet'?1.6:1.25))&&periodic();
  // Estimate the background in the gaps. Limit a loud impulse's influence.
  if(!voiced)noise+=(Math.min(rms,noise*3+20)-noise)*(rms<noise ? .3 : .08);
  if(state==='quiet'){
   // At least three voiced frames out of four, including the current one.
   // A short "yes" should work even when it starts in the first packet.
   history=((history<<1)|Number(voiced))&15;
   if(history===7||history===11||history===13||history===15)state='speech';
  }else if(voiced){
   quiet=0;state='speech';
  }else{
   quiet+=frameSamples;
   state=quiet>=pauseSamples?'end':'pause';
  }
 }

 function push(bytes){
  if(state==='end')return state;
  const pcm=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  for(let i=0;i+1<pcm.byteLength;i+=2){
   sum+=pcm.getInt16(i,true);
   // Average adjacent samples before measuring at about 6 kHz.
   if(++index%stride===0){
    frame[index/stride-1]=sum/stride;sum=0;
    if(index===frameSamples){
     index=0;measure();
     if(state==='end')break;
    }
   }
  }
  return state;
 }
 return {push};
}
