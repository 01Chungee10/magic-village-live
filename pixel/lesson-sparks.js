// Portrait-sized pixel glints for earned effects. No second 3D scene.
import {makeRng} from '../vendor/pixelcore/village.js';
export function initMotion(host){
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  if(!host||!ctx)return {update(){},burst(){},dispose(){}};
  canvas.width=72;canvas.height=72;canvas.style.cssText='display:block;width:100%;height:100%;image-rendering:pixelated;pointer-events:none';
  host.append(canvas);host.dataset.motion='pixels';host.setAttribute('aria-hidden','true');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let state={},raf=0,start=0,was=0,shown=false,stopped=false;
  const rng=makeRng(507),dots=Array.from({length:16},(_,i)=>[i*Math.PI/8,rng.range(15,31),rng.range(.7,1.3)]);
  function draw(time){
    raf=0;
    if(stopped||document.hidden||!shown||host.hidden)return;
    if(time-was>48||!was||reduced.matches){
      was=time;
      const t=reduced.matches?0:time/1000;
      const burst=start&&!reduced.matches?Math.max(0,1-(time-start)/900):0;
      const tint=state.effect?.color;
      const tone=Number.isInteger(tint)?'#'+tint.toString(16).padStart(6,'0'):state.who==='se'?'#b9eafa':'#ffadb8';
      const colors=state.effect?.rainbow?['#f08299','#fbcc63','#98fcb0','#8cbdf6','#ceaaff']:['#ffe179',tone,'#fff1ce'];
      ctx.clearRect(0,0,72,72);
      for(let i=0;i<(burst?16:state.effect?.color?9:5);i++){
        const [phase,r,speed]=dots[i],ang=phase+t*.45;
        const x=Math.round(36+Math.cos(ang)*(burst?14+(1-burst)*r:27));
        const y=Math.round(36+Math.sin(ang)*(burst?14+(1-burst)*r:25));
        ctx.fillStyle=colors[i%colors.length];
        ctx.globalAlpha=burst||.65+.35*Math.cos(t*2*speed+phase);
        ctx.fillRect(x-1,y,3,1);ctx.fillRect(x,y-2,1,5);
        ctx.fillStyle='#fffacd';ctx.fillRect(x,y,1,1);
      }
    }
    if(!reduced.matches)raf=requestAnimationFrame(draw);
  }
  function sync(){cancelAnimationFrame(raf);was=0;raf=requestAnimationFrame(draw)}
  const observer=new IntersectionObserver(([entry])=>{shown=entry.isIntersecting;sync()});
  observer.observe(host);reduced.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);
  return {
    update(next){state=next;sync()},
    burst(){start=performance.now();sync()},
    dispose(){stopped=true;observer.disconnect();reduced.removeEventListener('change',sync);document.removeEventListener('visibilitychange',sync);cancelAnimationFrame(raf);canvas.remove()}
  }
}
