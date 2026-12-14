// Pixelcore's y-down RGBA sprite plane + a low-resolution light pass.
// Keep the DOM and its authored illustrations as the fallback, at full resolution.
import {UiBatch,bindScreen,createProgram,FULLSCREEN_VS,drawFullscreen} from '../vendor/pixelcore/village.js';

const composite = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D layer;
uniform vec2 frame;
uniform vec4 lamps[8];
uniform vec3 tone[8];
uniform int count;
out vec4 outColor;
void main(){
  vec2 uv=vec2(v_uv.x,1.-v_uv.y);
  vec4 ink=texture(layer,uv);
  vec3 glow=vec3(0.);
  for(int i=0;i<8;i++){
    if(i>=count) break;
    vec2 d=(uv*frame-lamps[i].xy)/lamps[i].z;
    float a=max(0.,1.-length(d));
    glow+=tone[i]*lamps[i].w*a*a;
  }
  float g=min(.9,max(glow.r,max(glow.g,glow.b)));
  outColor=vec4(min(ink.rgb+(1.-ink.rgb)*glow,vec3(1.)),ink.a+(1.-ink.a)*g);
}`;

export function paintLayer(canvas,w,h) {
  // The default Pixelcore renderer is opaque. This pass must preserve alpha.
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
  if (!gl) return null;
  canvas.width=w;canvas.height=h;
  const px=new UiBatch(w,h,2048);
  px.init(gl);
  const program=createProgram(gl,FULLSCREEN_VS,composite,'twilight');
  const lamps=new Float32Array(32), tone=new Float32Array(24);
  let count=0;
  return {
    px,
    light(x,y,radius,strength,rgb){
      if(count>=8)return;
      const o=count*4,k=count*3;
      lamps[o]=x;lamps[o+1]=y;lamps[o+2]=radius;lamps[o+3]=strength;
      tone[k]=(rgb>>16)/255;tone[k+1]=((rgb>>8)&255)/255;tone[k+2]=(rgb&255)/255;
      count++;
    },
    render(){
      px.flush();
      bindScreen(gl);
      program.use();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D,px.target.tex[0]);
      gl.uniform1i(program.loc.layer,0);
      gl.uniform2f(program.loc.frame,w,h);
      gl.uniform1i(program.loc.count,count);
      gl.uniform4fv(program.loc.lamps,lamps);
      gl.uniform3fv(program.loc.tone,tone);
      drawFullscreen(gl);
      count=0;px.clear();
    },
    dispose(){px.dispose();gl.deleteProgram(program.program);}
  };
}