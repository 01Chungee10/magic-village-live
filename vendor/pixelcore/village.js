/*! Pixelcore 0.2.0 · Copyright (c) 2026 Shikhar · MIT · see LICENSE.txt */
var P=new WeakMap;function Et(t){let e=P.get(t);if(e)return e.bytes=0,e.sizes=new WeakMap,e.kinds.clear(),e;let r=e={bytes:0,sizes:new WeakMap,kinds:new Map};P.set(t,r);let n=i=>{let s=t[i].bind(t);try{t[i]=a=>{if(a){let o=r.sizes.get(a);if(o){r.bytes-=o.b,r.sizes.delete(a);let l=r.kinds.get(o.k);l&&(l.n--,l.bytes-=o.b,l.n<=0&&r.kinds.delete(o.k))}}s(a)}}catch{}};return n("deleteTexture"),n("deleteRenderbuffer"),r}function gt(t,e){switch(e){case t.RGBA16F:case t.RGBA16UI:case t.RGBA16I:return 8;case t.RGBA32F:return 16;case t.R8:return 1;case t.RG8:case t.R16F:return 2;case t.RGB8:return 3;default:return 4}}function rt(t,e,r,n){let i=P.get(t)||Et(t);i.sizes.set(e,{b:r,k:n}),i.bytes+=r;let s=i.kinds.get(n);s?(s.n++,s.bytes+=r):i.kinds.set(n,{n:1,bytes:r})}function wt(t,e){switch(e){case t.RGBA8:return"RGBA8";case t.RGBA16F:return"RGBA16F";case t.RGBA16UI:return"RGBA16UI";case t.RG8:return"RG8";case t.R8:return"R8";case t.RG16F:return"RG16F";case t.R16F:return"R16F";case t.RGBA32F:return"RGBA32F";case t.R11F_G11F_B10F:return"R11F_G11F_B10F";case t.RGB8:return"RGB8";default:return"0x"+e.toString(16)}}var Tt=`#version 300 es
precision highp float;
out vec2 v_uv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  v_uv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;function U(t,e,r,n="program"){let i=nt(t,t.VERTEX_SHADER,e,n+".vs"),s=nt(t,t.FRAGMENT_SHADER,r,n+".fs"),a=t.createProgram();if(t.attachShader(a,i),t.attachShader(a,s),t.linkProgram(a),!t.getProgramParameter(a,t.LINK_STATUS)){let x=t.getProgramInfoLog(a);throw t.deleteProgram(a),new Error(`[gl] link failed for ${n}: ${x}`)}t.deleteShader(i),t.deleteShader(s);let o={},l={},c=t.getProgramParameter(a,t.ACTIVE_UNIFORMS);for(let x=0;x<c;x++){let y=t.getActiveUniform(a,x);if(!y)continue;let m=y.name.replace(/\[0\]$/,""),b=t.getUniformLocation(a,y.name);o[m]=b,l[m]=St(t,y.type,y.size,b)}let f={},u=t.getProgramParameter(a,t.ACTIVE_ATTRIBUTES);for(let x=0;x<u;x++){let y=t.getActiveAttrib(a,x);y&&(f[y.name]=t.getAttribLocation(a,y.name))}return{program:a,loc:o,attr:f,use(){t.useProgram(a)},set(x){for(let y in x){let m=l[y];m&&m(x[y])}}}}var Rt=new WeakMap;function nt(t,e,r,n){let i=t.createShader(e),s=Rt.get(t);if(s){let a=/^\s*#version[^\n]*\n/.exec(r);a&&(r=a[0]+s+(s.endsWith(`
`)?"":`
`)+r.slice(a[0].length))}if(t.shaderSource(i,r),t.compileShader(i),!t.getShaderParameter(i,t.COMPILE_STATUS)){let a=t.getShaderInfoLog(i)||"",o=r.split(`
`).map((l,c)=>String(c+1).padStart(4)+": "+l).join(`
`);throw t.deleteShader(i),new Error(`[gl] compile failed for ${n}:
${a}
${o}`)}return i}function St(t,e,r,n){let i=r>1;switch(e){case t.FLOAT:return i?s=>t.uniform1fv(n,s):s=>t.uniform1f(n,s);case t.FLOAT_VEC2:return s=>t.uniform2fv(n,s);case t.FLOAT_VEC3:return s=>t.uniform3fv(n,s);case t.FLOAT_VEC4:return s=>t.uniform4fv(n,s);case t.INT:case t.BOOL:return i?s=>t.uniform1iv(n,s):s=>t.uniform1i(n,s);case t.INT_VEC2:case t.BOOL_VEC2:return s=>t.uniform2iv(n,s);case t.INT_VEC3:case t.BOOL_VEC3:return s=>t.uniform3iv(n,s);case t.INT_VEC4:case t.BOOL_VEC4:return s=>t.uniform4iv(n,s);case t.FLOAT_MAT2:return s=>t.uniformMatrix2fv(n,!1,s);case t.FLOAT_MAT3:return s=>t.uniformMatrix3fv(n,!1,s);case t.FLOAT_MAT4:return s=>t.uniformMatrix4fv(n,!1,s);case t.SAMPLER_2D:case t.SAMPLER_3D:case t.SAMPLER_2D_ARRAY:case t.INT_SAMPLER_2D:case t.UNSIGNED_INT_SAMPLER_2D:{let s=e===t.SAMPLER_3D?t.TEXTURE_3D:e===t.SAMPLER_2D_ARRAY?t.TEXTURE_2D_ARRAY:t.TEXTURE_2D;return a=>{if(typeof a=="number"){t.uniform1i(n,a);return}t.activeTexture(t.TEXTURE0+a.unit),t.bindTexture(a.target||s,a.tex),t.uniform1i(n,a.unit)}}default:return()=>{throw new Error("[gl] unsupported uniform type 0x"+e.toString(16))}}}function X(t,e){let r=t.createTexture(),n=e.depth?t.TEXTURE_3D:t.TEXTURE_2D,i=e.internalFormat??t.RGBA8,s=e.format??t.RGBA,a=e.type??t.UNSIGNED_BYTE,o=e.filter??t.NEAREST,l=e.wrap??t.CLAMP_TO_EDGE;return t.bindTexture(n,r),e.depth?(t.texImage3D(n,0,i,e.width,e.height,e.depth,0,s,a,e.data??null),t.texParameteri(n,t.TEXTURE_WRAP_R,l)):t.texImage2D(n,0,i,e.width,e.height,0,s,a,e.data??null),t.texParameteri(n,t.TEXTURE_MIN_FILTER,o),t.texParameteri(n,t.TEXTURE_MAG_FILTER,o),t.texParameteri(n,t.TEXTURE_WRAP_S,l),t.texParameteri(n,t.TEXTURE_WRAP_T,l),rt(t,r,e.width*e.height*(e.depth||1)*gt(t,i),`${e.width}x${e.height}${e.depth?"x"+e.depth:""} ${wt(t,i)}`),r}function it(t,e){let r=e.attachments??[{}],n=t.createFramebuffer();t.bindFramebuffer(t.FRAMEBUFFER,n);let i=r.map((l,c)=>{let f=X(t,{width:e.width,height:e.height,...l});return t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0+c,t.TEXTURE_2D,f,0),f}),s=null;e.depth&&(s=t.createRenderbuffer(),t.bindRenderbuffer(t.RENDERBUFFER,s),t.renderbufferStorage(t.RENDERBUFFER,t.DEPTH_COMPONENT24,e.width,e.height),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.RENDERBUFFER,s),s&&rt(t,s,e.width*e.height*4,`${e.width}x${e.height} depth`));let a=t.checkFramebufferStatus(t.FRAMEBUFFER);if(a!==t.FRAMEBUFFER_COMPLETE)throw new Error("[gl] framebuffer incomplete: 0x"+a.toString(16));t.bindFramebuffer(t.FRAMEBUFFER,null);let o=i.map((l,c)=>t.COLOR_ATTACHMENT0+c);return{fbo:n,tex:i,depth:s,width:e.width,height:e.height,bind(){t.bindFramebuffer(t.FRAMEBUFFER,n),t.viewport(0,0,e.width,e.height),t.drawBuffers(o)},dispose(){t.deleteFramebuffer(n),i.forEach(l=>t.deleteTexture(l)),s&&t.deleteRenderbuffer(s)}}}function Ft(t){t.bindFramebuffer(t.FRAMEBUFFER,null),t.viewport(0,0,t.drawingBufferWidth,t.drawingBufferHeight)}function It(t){t.bindVertexArray(null),t.drawArrays(t.TRIANGLES,0,3)}var O=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision mediump sampler3D;
`;var st=`
bool thinLine(vec2 p, vec2 a, vec2 b, bool firstIsB) {
  const float TIE = 1.0 / 1024.0;
  vec2 d = b - a;
  vec2 m = 0.5 * (a + b);
  bool xMajor = abs(d.x) >= abs(d.y);
  // "u" = major axis, "v" = minor axis
  float pu = xMajor ? p.x : p.y, pv = xMajor ? p.y : p.x;
  float au = xMajor ? a.x : a.y, av = xMajor ? a.y : a.x;
  float bu = xMajor ? b.x : b.y, bv = xMajor ? b.y : b.x;
  float du = bu - au, dv = bv - av;
  float mv = xMajor ? m.y : m.x;
  float lo = min(au, bu), hi = max(au, bu);
  if (ceil(lo - 0.5) + 0.5 > hi) return all(equal(floor(p), floor(m)));   // no pixel centre in range
  if (pu < lo || pu > hi) return false;
  float v = du != 0.0 ? av + (pu - au) * (dv / du) : av;
  float vr = floor(v + 0.5);                 // nearest pixel boundary
  float row = floor(v);
  if (abs(v - vr) < TIE) {                   // through a pixel corner: rows vr-1 and vr tie
    float toward = mv - v;
    if (abs(toward) < TIE) toward = (firstIsB ? bv : av) - v;
    if (abs(toward) < TIE) toward = 1.0;
    row = toward > 0.0 ? vr : vr - 1.0;
  }
  return row == floor(pv);
}
float distL1(vec2 p, vec2 a, vec2 b) {
  vec2 d = b - a, q = p - a;
  float best = min(abs(q.x) + abs(q.y), abs(q.x - d.x) + abs(q.y - d.y));
  if (d.x != 0.0) { vec2 e = q - d * clamp(q.x / d.x, 0.0, 1.0); best = min(best, abs(e.x) + abs(e.y)); }
  if (d.y != 0.0) { vec2 e = q - d * clamp(q.y / d.y, 0.0, 1.0); best = min(best, abs(e.x) + abs(e.y)); }
  return best;
}
bool thinChain(vec2 p, vec2 a, vec2 b) {
  // sampled slightly up-left so a segment exactly on a pixel boundary takes the pixel that starts there
  return distL1(p - vec2(1.0 / 256.0, 1.0 / 512.0), a, b) <= 0.5;
}
`;var at=`#version 300 es
precision highp float;
precision highp int;
layout(location = 0) in vec4 a_rect;     // x, y, w, h (view px, integers)
layout(location = 1) in vec4 a_src;      // atlas x, y, bitmap scale (0 = solid rect), unused
layout(location = 2) in vec4 a_clip;     // x0, y0, x1, y1
layout(location = 3) in vec4 a_color;    // sRGB rgb + alpha
uniform vec2 u_viewSize;
flat out vec4 v_rect;
flat out vec4 v_src;
flat out vec4 v_clip;
flat out vec4 v_color;
void main() {
  vec2 c = vec2(float(gl_VertexID & 1), float((gl_VertexID >> 1) & 1));
  vec2 pos = a_rect.xy + a_rect.zw * c;
  v_rect = a_rect;
  v_src = a_src;
  v_clip = a_clip;
  v_color = a_color;
  gl_Position = vec4(pos / u_viewSize * 2.0 - 1.0, 0.0, 1.0);
}
`,ot=`${O}
flat in vec4 v_rect;
flat in vec4 v_src;
flat in vec4 v_clip;
flat in vec4 v_color;
uniform sampler2D u_atlas;   // R8, texel > 0 = set
out vec4 o;
void main() {
  vec2 p = gl_FragCoord.xy;
  if (p.x < v_clip.x || p.y < v_clip.y || p.x >= v_clip.z || p.y >= v_clip.w) discard;
  if (v_src.z > 0.0) {
    ivec2 t = ivec2(floor((p - v_rect.xy) / v_src.z)) + ivec2(v_src.xy);
    if (texelFetch(u_atlas, t, 0).r < 0.5) discard;
  }
  o = vec4(v_color.rgb * v_color.a, v_color.a);
}
`;var H=13,S=H*4,T=1024,V=class{constructor(e,r,n=1024){this.width=e,this.height=r,this._cap=n,this._buf=new ArrayBuffer(n*S),this._f=new Float32Array(this._buf),this._u=new Uint32Array(this._buf),this.count=0,this.lastCount=0,this._cx0=0,this._cy0=0,this._cx1=e,this._cy1=r,this._atlasH=256,this._atlas=new Uint8Array(T*this._atlasH),this._entries=new WeakMap,this._shelfX=0,this._shelfY=0,this._shelfH=0,this._dirty=!0,this._warnedFull=!1,this._gl=null,this._prog=null,this._vao=null,this._vbo=null,this._tex=null,this._texH=0,this.target=null}clear(){return this.count=0,this.unclip(),this}_next(){if(this.count===this._cap){let e=this._cap*2,r=new ArrayBuffer(e*S);new Uint32Array(r).set(this._u),this._buf=r,this._f=new Float32Array(r),this._u=new Uint32Array(r),this._cap=e}return this.count++*H}_put(e,r,n,i,s,a,o,l,c){let f=this._next(),u=this._f;u[f]=e,u[f+1]=r,u[f+2]=n,u[f+3]=i,u[f+4]=s,u[f+5]=a,u[f+6]=o,u[f+7]=0,u[f+8]=this._cx0,u[f+9]=this._cy0,u[f+10]=this._cx1,u[f+11]=this._cy1;let x=c<=0?0:c>=1?255:c*255+.5|0;this._u[f+12]=(l>>16&255|l&65280|(l&255)<<16|x<<24)>>>0}rect(e,r,n,i,s,a=1){n<0&&(e+=n,n=-n),i<0&&(r+=i,i=-i);let o=Math.round(e),l=Math.round(r),c=Math.round(e+n),f=Math.round(r+i);return c>o&&f>l&&a>0&&this._put(o,l,c-o,f-l,0,0,0,s,a),this}px(e,r,n,i=1){return i>0&&this._put(Math.round(e),Math.round(r),1,1,0,0,0,n,i),this}bitmap(e,r,n,i,s,a,o=1,l=1){if(!e||o<=0||r<=0||n<=0)return this;let c=this._entries.get(e);if((!c||c.w!==r||c.h!==n)&&(c=this._add(e,r,n),!c))return this;let f=l<1?1:Math.round(l);return this._put(Math.round(i),Math.round(s),r*f,n*f,c.x,c.y,f,a,o),this}clip(e,r,n,i){return this._cx0=Math.round(e),this._cy0=Math.round(r),this._cx1=Math.round(e+n),this._cy1=Math.round(r+i),this}unclip(){return this._cx0=0,this._cy0=0,this._cx1=this.width,this._cy1=this.height,this}invalidate(e){let r=this._entries.get(e);return r&&this._copy(e,r),this}_add(e,r,n){if(r>T||e.length<r*n)return console.warn("[ui] bitmap too large or shorter than w*h \u2014 skipped"),null;for(this._shelfX+r>T&&(this._shelfY+=this._shelfH,this._shelfX=0,this._shelfH=0);this._shelfY+n>this._atlasH;){if(this._atlasH>=4096)return this._warnedFull||(this._warnedFull=!0,console.warn("[ui] bitmap atlas is full")),null;let s=new Uint8Array(T*this._atlasH*2);s.set(this._atlas),this._atlas=s,this._atlasH*=2,this._dirty=!0}let i={x:this._shelfX,y:this._shelfY,w:r,h:n};return this._shelfX+=r,n>this._shelfH&&(this._shelfH=n),this._entries.set(e,i),this._copy(e,i),i}_copy(e,r){let n=this._atlas;for(let s=0;s<r.h;s++){let a=(r.y+s)*T+r.x;for(let o=0;o<r.w;o++)n[a+o]=e[s*r.w+o]?255:0}let i=this._gl;i&&this._tex&&!this._dirty&&(i.bindTexture(i.TEXTURE_2D,this._tex),i.pixelStorei(i.UNPACK_ROW_LENGTH,T),i.pixelStorei(i.UNPACK_SKIP_PIXELS,r.x),i.pixelStorei(i.UNPACK_SKIP_ROWS,r.y),i.texSubImage2D(i.TEXTURE_2D,0,r.x,r.y,r.w,r.h,i.RED,i.UNSIGNED_BYTE,n),i.pixelStorei(i.UNPACK_ROW_LENGTH,0),i.pixelStorei(i.UNPACK_SKIP_PIXELS,0),i.pixelStorei(i.UNPACK_SKIP_ROWS,0),i.bindTexture(i.TEXTURE_2D,null))}init(e){this._gl=e,this.target=it(e,{width:this.width,height:this.height,attachments:[{filter:e.LINEAR}]});let r=this._prog=U(e,at,ot,"ui");e.useProgram(r.program),e.uniform1i(r.loc.u_atlas,0),e.uniform2f(r.loc.u_viewSize,this.width,this.height),this._vao=e.createVertexArray(),this._vbo=e.createBuffer(),e.bindVertexArray(this._vao),e.bindBuffer(e.ARRAY_BUFFER,this._vbo),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,4,e.FLOAT,!1,S,0),e.vertexAttribDivisor(0,1),e.enableVertexAttribArray(1),e.vertexAttribPointer(1,4,e.FLOAT,!1,S,16),e.vertexAttribDivisor(1,1),e.enableVertexAttribArray(2),e.vertexAttribPointer(2,4,e.FLOAT,!1,S,32),e.vertexAttribDivisor(2,1),e.enableVertexAttribArray(3),e.vertexAttribPointer(3,4,e.UNSIGNED_BYTE,!0,S,48),e.vertexAttribDivisor(3,1),e.bindVertexArray(null),e.bindBuffer(e.ARRAY_BUFFER,null),this._tex=null,this._texH=0,this._dirty=!0}_uploadAtlas(){let e=this._gl;this._tex&&this._texH!==this._atlasH&&(e.deleteTexture(this._tex),this._tex=null),this._tex?(e.bindTexture(e.TEXTURE_2D,this._tex),e.texSubImage2D(e.TEXTURE_2D,0,0,0,T,this._atlasH,e.RED,e.UNSIGNED_BYTE,this._atlas)):(this._tex=X(e,{width:T,height:this._atlasH,internalFormat:e.R8,format:e.RED,data:this._atlas}),this._texH=this._atlasH),this._dirty=!1}flush(){let e=this._gl,r=this._prog,n=this.target,i=this.count;return this.lastCount=i,!e||!r||!n||(n.bind(),e.disable(e.BLEND),e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT),i===0)?0:(this._dirty&&this._uploadAtlas(),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA),e.useProgram(r.program),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,this._tex),e.bindVertexArray(this._vao),e.bindBuffer(e.ARRAY_BUFFER,this._vbo),e.bufferData(e.ARRAY_BUFFER,this._cap*S,e.STREAM_DRAW),e.bufferSubData(e.ARRAY_BUFFER,0,this._u,0,i*H),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,4,i),e.bindVertexArray(null),e.disable(e.BLEND),i)}dispose(){let e=this._gl;e&&(this.target&&this.target.dispose(),this._prog&&e.deleteProgram(this._prog.program),this._vao&&e.deleteVertexArray(this._vao),this._vbo&&e.deleteBuffer(this._vbo),this._tex&&e.deleteTexture(this._tex),this.target=null,this._prog=null,this._vao=null,this._vbo=null,this._tex=null,this._gl=null)}};function lt(t){let e=t>>>0,r=()=>{e=e+1831565813>>>0;let n=e;return n=Math.imul(n^n>>>15,n|1),n^=n+Math.imul(n^n>>>7,n|61),((n^n>>>14)>>>0)/4294967296};return Object.assign(r,{range:(n,i)=>n+(i-n)*r(),int:(n,i)=>n+Math.floor(r()*(i-n+1)),chance:n=>r()<n,pick:n=>n[Math.floor(r()*n.length)],signed:()=>r()*2-1,fork:(n=0)=>lt(Math.imul(e^2654435769,2246822507)+n*3266489909>>>0)})}function D(t,e,r=0){let n=(Math.imul(t|0,668265261)^Math.imul(e|0,374761393)^Math.imul(r|0,2654435761))>>>0;return n=Math.imul(n^n>>>15,739982445)>>>0,n=Math.imul(n^n>>>12,695872825)>>>0,((n^n>>>15)>>>0)/4294967296}var N=new Map;function Lt(t,e,r){t=Math.max(1,Math.round(+t||0)),e=Math.max(1,Math.round(+e||0));let n=r!==void 0&&r>0?+r:Math.min(t,e)/360,i=`${t}x${e}@${n}`,s=N.get(i);if(s)return s;let a=t*e/230400;return s=Object.freeze({w:t,h:e,k:n,area:a,px:(o,l=1)=>o===0?0:Math.sign(o)*Math.max(l,Math.round(Math.abs(o)*n)),len:o=>o*n,count:(o,l=1)=>Math.max(l,Math.round(o*a)),fx:o=>Math.round(o*t),fy:o=>Math.round(o*e)}),N.size>64&&N.clear(),N.set(i,s),s}var k=Lt(640,360),ct=new Int32Array(3);function I(t,e){return!(t>0)||!(e>0)?(ct[1]||ct[0]++,k.k):t===k.w&&e===k.h?k.k:Math.min(t,e)/360}var $=Math.PI*2;function Z(t,e){return!(e>0)||!(t>0)?t:e/Math.max(1,Math.round(e/t))}function Y(t,e,r,n=1){let i=r>0?e/r:0;return n*(Math.sin($*(i+t*.0033))*.55+Math.sin($*(2*i+t*.0071)+1.3)*.28+Math.sin($*(5*i+t*.017))*.1)}function Dt(){return{ax:0,ay:0,len:1,theta:0,omega:0}}function Ct(t,e,r,n,i,s,a){let o=n-e,l=i-r;return t.ax=e,t.ay=r,t.len=Math.max(1,Math.hypot(o,l)),t.theta=Math.atan2(o,l),t.omega=(s*Math.cos(t.theta)-a*Math.sin(t.theta))/t.len,t}function Bt(t,e,r,n=0,i=0){let s=(-r*Math.sin(t.theta)+n)/t.len,a=t.omega+s*e*.5;t.theta+=a*e;let o=(-r*Math.sin(t.theta)+n)/t.len;t.omega=a+o*e*.5,i>0&&(t.omega*=Math.max(0,1-i*e))}function ft(t={}){let e=t.scale??120*I(),r=t.speed??.35,n=t.seed??7,i=8,s=new Float32Array(i*7),a=new Float64Array(4);function o(){let c=a[0],f=a[1],u=l.time,x=u*(l.baseX||20)/e,y=0,m=0;for(let p=0;p<2;p++){let v=p===0?c/e-x:c/(e*.37)-x*2,g=p===0?f/(e*2)+u*r:u*r*2.3,w=Math.floor(v),h=Math.floor(g),d=v-w,M=g-h;d=d*d*(3-2*d),M=M*M*(3-2*M);let R=Math.imul((p===0?n:n+31)|0,2654435761),j=Math.imul(w|0,668265261),K=Math.imul(w+1|0,668265261),Q=Math.imul(h|0,374761393),J=Math.imul(h+1|0,374761393),_=(j^Q^R)>>>0;_=Math.imul(_^_>>>15,739982445)>>>0,_=Math.imul(_^_>>>12,695872825)>>>0;let z=((_^_>>>15)>>>0)/4294967296;_=(K^Q^R)>>>0,_=Math.imul(_^_>>>15,739982445)>>>0,_=Math.imul(_^_>>>12,695872825)>>>0;let W=((_^_>>>15)>>>0)/4294967296;_=(j^J^R)>>>0,_=Math.imul(_^_>>>15,739982445)>>>0,_=Math.imul(_^_>>>12,695872825)>>>0;let tt=((_^_>>>15)>>>0)/4294967296;_=(K^J^R)>>>0,_=Math.imul(_^_>>>15,739982445)>>>0,_=Math.imul(_^_>>>12,695872825)>>>0;let bt=((_^_>>>15)>>>0)/4294967296,et=(z+(W-z)*d+(tt-z)*M+(z-W-tt+bt)*d*M)*2-1;p===0?y=et:m=et}let b=l.baseX+l.gust*(y*.75+m*.25),E=l.baseY+l.gust*.25*m;for(let p=0;p<i;p++){let v=p*7,g=s[v+5];if(g<=0)continue;let w=c-s[v],h=f-s[v+1],d=s[v+2],M=w*w+h*h;if(M>=d*d)continue;let R=(1-M/(d*d))*(g/s[v+6]);b+=s[v+3]*R,E+=s[v+4]*R}a[2]=b,a[3]=E}let l={time:0,baseX:t.x??0,baseY:t.y??0,gust:t.gust??30*I(),update(c){l.time+=c;for(let f=0;f<i;f++)s[f*7+5]>0&&(s[f*7+5]-=c)},sample(c,f,u){a[0]=c,a[1]=f,o(),u[0]=a[2],u[1]=a[3]},at(c,f){a[0]=c,a[1]=f,o();let u=Math.abs(l.baseX)+Math.abs(l.gust);return u>0?Math.min(1.5,Math.max(-1.5,Math.fround(a[2])/u)):0},puff(c,f,u,x,y,m=.4){let b=0,E=1/0;for(let v=0;v<i;v++)s[v*7+5]<E&&(E=s[v*7+5],b=v);let p=b*7;s[p]=c,s[p+1]=f,s[p+2]=u,s[p+3]=x,s[p+4]=y,s[p+5]=m,s[p+6]=m}};return l}var zt=Object.freeze({NEAR:{z:.06,parallax:1.25},FORE:{z:.14,parallax:1.1},FRONT:{z:.3},HERO:{z:.36},ACTOR:{z:.38},SURFACE:{z:.42},PROP:{z:.46},WALL:{z:.56},BG1:{z:.68,parallax:.75},BG2:{z:.8,parallax:.5},BG3:{z:.92,parallax:.25},SKY:{z:1,parallax:.05}}),Ut=["FRONT","HERO","ACTOR","SURFACE","WALL"],A=t=>Number.isInteger(t)?t.toFixed(1):String(t);var C=t=>Math.max(1,Math.min(255,Math.round(t*255))),Ot=t=>t/255;function Nt(t=zt,e={}){let r=[];for(let h of Object.keys(t)){let d=t[h];if(!d||typeof d.z!="number"||!(d.z>0&&d.z<=1))throw new Error(`depth band ${h}: z must be in (0, 1]`);r.push({name:h,z:d.z,parallax:typeof d.parallax=="number"?d.parallax:1})}for(let h of Ut)if(!r.some(d=>d.name===h))throw new Error(`depth model needs a ${h} band`);r.sort((h,d)=>h.z-d.z);let n={},i={};for(let h of r)n[h.name]=h.z,i[h.name]=h.parallax;let s=n.WALL,a=n.FRONT,o=r.filter(h=>h.z>s&&h.parallax!==1&&h.z<.97),l=r.filter(h=>h.z>=.97),c=o.length?o[o.length-1].z:s,f=(h,d)=>(h+d)/2,u=e.bgStart??(o.length?f(s,o[0].z):f(s,1)),x=o.length>1?f(o[0].z,o[1].z):2,y=o.length>2?f(o[1].z,o[2].z):2,m=[];for(let h=0;h<r.length;h++){let d=r[h],M=r[h+1];if(!M){m.push([1/0,d.parallax]);break}M.parallax!==d.parallax&&m.push([f(d.z,M.z),d.parallax])}let b=h=>{for(let[d,M]of m)if(h<d)return M;return m[m.length-1][1]},E=A(m[m.length-1][1]);for(let h=m.length-2;h>=0;h--)E=`(z) < ${A(m[h][0])} ? ${A(m[h][1])} : ${E}`;let p={playMin:e.playMin??a-.05,playMax:e.playMax??s,behind:e.behind??s+.02,frameZ:e.frameZ??.18,fullFg:e.fullFg??a-.02,skyZ:e.skyZ??.97,airZ:e.airZ??.5,tol:e.tol??.045},v=Math.round(n.HERO*255),g=Math.round(n.ACTOR*255),w=[`#define Z_FRONT ${A(a)}`,`#define Z_WALL ${A(s)}`,`#define Z_FAR ${A(c)}`,`#define Z_SURFACE ${A(n.SURFACE)}`,`#define PLAY_Z_MIN ${A(p.playMin)}`,`#define PLAY_Z_MAX ${A(p.playMax)}`,`#define Z_BEHIND ${A(p.behind)}`,`#define Z_FRAME ${A(p.frameZ)}`,`#define Z_FULL_FG ${A(p.fullFg)}`,`#define Z_BG_START ${A(u)}`,`#define Z_BG_SPLIT1 ${A(x)}`,`#define Z_BG_SPLIT2 ${A(y)}`,`#define Z_AIR ${A(p.airZ)}`,`#define CLS_TOL ${A(p.tol)}`,`#define ZB_ACTOR_MIN ${A(v-1)}`,`#define ZB_ACTOR_MAX ${A(g+1)}`,`#define ZB_HERO_MAX ${A(v+1.5)}`,`#define PARALLAX_OF(z) (${E})`].join(`
`)+`
`;return Object.freeze({Z:Object.freeze(n),PARALLAX:Object.freeze(i),bands:Object.freeze(r),...p,bgStart:u,bgSplit1:x,bgSplit2:y,far:c,zToByte:C,byteToZ:Ot,parallaxOf:b,glsl:w,parallaxGlsl:E})}var B=Nt(),ht=B.Z,Ae=B.PARALLAX,Me=B.playMin,be=B.playMax;var L=new Float32Array(256);L[0]=1;var F=16,ut=new Map([[F,0]]),_t=1,kt=1,q=(t,e,r)=>{let n=t==null?e:+t;return Math.max(0,Math.min(r*F,Math.round((n===n?n:e)*F)))};function dt(t){if(typeof t=="number"){if(!(t>=0&&t<32))throw new RangeError(`materialId: id ${t} is outside 0..31`);return t|0}if(!t)return 0;let e=q(t.receive,1,2),r=q(t.gloss,0,1),n=q(t.transl,0,1),i=q(t.reflect,0,1),s=e+r*64+n*64*32+i*64*32*32+(t.unlit?2048*32*32:0),a=ut.get(s);if(a!==void 0)return a;if(_t>=32)throw new RangeError("materialId: more than 32 distinct materials (light props are held in 1/16 steps: merge the ones that differ by less)");let o=_t++,l=o*8;return L[l]=e/F,L[l+1]=r/F,L[l+2]=n/F,L[l+3]=i/F,L[l+4]=t.unlit?1:0,ut.set(s,o),kt++,o}var pt=`
#define T_RECT 0
#define T_RECT_ROT 1
#define T_LINE 2
#define T_CAPSULE 3
#define T_CIRCLE 4
#define T_ELLIPSE 5
#define T_QUAD 6
#define T_TRI 7
`,qt=`#version 300 es
precision highp float;
precision highp int;
${pt}
layout(location = 0) in vec4 a_g0;
layout(location = 1) in vec4 a_g1;
layout(location = 2) in vec4 a_color;
layout(location = 3) in uvec4 a_style;
layout(location = 4) in vec4 a_outline;
layout(location = 5) in float a_param;
uniform vec2 u_origin;    // world px of buffer coordinate (0,0)  (= integer camera - pad)
uniform vec2 u_bufSize;
flat out vec4 v_g0;
flat out vec4 v_g1;
flat out vec4 v_color;
flat out ivec4 v_style;
flat out float v_mat;
flat out vec3 v_outline;
flat out float v_param;

void main() {
  int type = int(a_style.z & 15u);
  vec2 c = vec2(float(gl_VertexID & 1), float((gl_VertexID >> 1) & 1));
  vec2 s = c * 2.0 - 1.0;
  vec4 g0 = a_g0, g1 = a_g1;
  vec2 pos;
  const float PAD = 1.5;
  if (type == T_RECT) {
    g0 -= u_origin.xyxy;
    pos = mix(g0.xy - 0.5, g0.zw + 0.5, c);
  } else if (type == T_RECT_ROT || type == T_ELLIPSE) {
    g0.xy -= u_origin;
    vec2 ax = g1.xy, ay = vec2(-g1.y, g1.x);
    vec2 h = g0.zw + PAD;
    pos = g0.xy + ax * (h.x * s.x) + ay * (h.y * s.y);
  } else if (type == T_LINE || type == T_CAPSULE) {
    g0 -= u_origin.xyxy;
    vec2 a = g0.xy, b = g0.zw;
    vec2 d = b - a;
    float len = length(d);
    vec2 t = len > 1e-5 ? d / len : vec2(1.0, 0.0);
    vec2 n = vec2(-t.y, t.x);
    float r = (type == T_LINE ? 0.5 : max(g1.x, g1.y)) + PAD;
    pos = mix(a - t * r, b + t * r, c.x) + n * (r * s.y);
  } else if (type == T_CIRCLE) {
    g0.xy -= u_origin;
    pos = g0.xy + (g0.z + PAD) * s;
  } else {
    g0 -= u_origin.xyxy;
    g1 -= u_origin.xyxy;
    vec2 lo = min(min(g0.xy, g0.zw), min(g1.xy, g1.zw));
    vec2 hi = max(max(g0.xy, g0.zw), max(g1.xy, g1.zw));
    pos = mix(lo - PAD, hi + PAD, c);
  }
  v_g0 = g0;
  v_g1 = g1;
  v_color = a_color;
  v_style = ivec4(a_style);
  v_outline = a_outline.rgb;
  v_mat = a_outline.a > 0.99 ? 0.0 : a_outline.a;   // 255 = an outline without a material
  v_param = a_param;
  gl_Position = vec4(pos / u_bufSize * 2.0 - 1.0, 0.0, 1.0);
}
`,Gt=`${O}
${pt}
flat in vec4 v_g0;
flat in vec4 v_g1;
flat in vec4 v_color;
flat in ivec4 v_style;
flat in float v_mat;
flat in vec3 v_outline;
flat in float v_param;
layout(location = 0) out vec4 o_albedo;
layout(location = 1) out vec4 o_aux;
layout(location = 2) out vec4 o_mat;   // material id, ao (0 for dynamic primitives)

const vec2 BIAS = vec2(1.0 / 256.0, 1.0 / 512.0);
const float SLACK = 1.0 / 4096.0;
const float BEVEL_W = 2.0;
${st}

// Exact signed distance to a tapered capsule (hull of two discs). g = unit gradient,
// rl = local radius (for the shading dome). Requires |b-a| > |ra-rb| (batch.js guarantees it).
float sdCapsule(vec2 p, vec2 a, vec2 b, float ra, float rb, out vec2 g, out float rl) {
  vec2 ab = b - a;
  float len = length(ab);
  vec2 t = ab / len;
  vec2 n = vec2(-t.y, t.x);
  vec2 q = p - a;
  float y = dot(q, t);
  float xs = dot(q, n);
  float x = abs(xs);
  float sx = xs < 0.0 ? -1.0 : 1.0;
  float s = (ra - rb) / len;
  float c = sqrt(max(0.0, 1.0 - s * s));
  float k = c * y - s * x;
  float d;
  vec2 gl;
  if (k < 0.0) {
    float l = length(vec2(x, y));
    d = l - ra;
    gl = l > 1e-5 ? vec2(x, y) / l : vec2(0.0);
    rl = ra;
  } else if (k > c * len) {
    vec2 e = vec2(x, y - len);
    float l = length(e);
    d = l - rb;
    gl = l > 1e-5 ? e / l : vec2(0.0);
    rl = rb;
  } else {
    d = c * x + s * y - ra;
    gl = vec2(c, s);
    rl = mix(ra, rb, clamp(k / max(c * len, 1e-5), 0.0, 1.0));
  }
  g = n * (gl.x * sx) + t * gl.y;
  return d;
}

float capsuleD(vec2 p) {
  vec2 g; float rl;
  return sdCapsule(p, v_g0.xy, v_g0.zw, v_g1.x, v_g1.y, g, rl);
}

float ellipseF(vec2 q, vec2 r) { vec2 k = q / r; return dot(k, k); }

void main() {
  vec2 p = gl_FragCoord.xy;       // buffer px centre (y down)
  vec2 pb = p + BIAS;
  int flags = v_style.z;
  int type = flags & 15;
  int shade = (flags >> 4) & 3;
  bool wantOutline = (flags & 64) != 0;
  bool assist = (flags & 128) != 0;
  int flags1 = v_style.w;

  float d = 0.0;        // signed distance (<= 0 inside), exact enough for the 1 px bands
  vec2 g = vec2(0.0);   // outward unit gradient
  float R = v_param;    // dome half-width
  bool edge = false;    // pixel has a 4-neighbour outside the shape

  if (type == T_RECT) {
    vec2 lo = v_g0.xy, hi = v_g0.zw;
    if (p.x < lo.x || p.y < lo.y || p.x >= hi.x || p.y >= hi.y) discard;
    vec2 dq = max(lo - p, p - hi);
    vec2 sg = vec2(p.x * 2.0 < lo.x + hi.x ? -1.0 : 1.0, p.y * 2.0 < lo.y + hi.y ? -1.0 : 1.0);
    if (dq.x > dq.y) { d = dq.x; g = vec2(sg.x, 0.0); } else { d = dq.y; g = vec2(0.0, sg.y); }
    edge = p.x - 1.0 < lo.x || p.y - 1.0 < lo.y || p.x + 1.0 >= hi.x || p.y + 1.0 >= hi.y;
  } else if (type == T_RECT_ROT) {
    vec2 ax = v_g1.xy, ay = vec2(-v_g1.y, v_g1.x);
    vec2 q = pb - v_g0.xy;
    vec2 ql = vec2(dot(q, ax), dot(q, ay));
    vec2 dq = abs(ql) - v_g0.zw;
    if (max(dq.x, dq.y) > SLACK) discard;
    if (dq.x > dq.y) { d = dq.x; g = ax * (ql.x < 0.0 ? -1.0 : 1.0); }
    else { d = dq.y; g = ay * (ql.y < 0.0 ? -1.0 : 1.0); }
    float m = max(abs(ax.x), abs(ax.y));
    edge = max(dq.x, dq.y) + m > SLACK;
  } else if (type == T_LINE) {
    if (!((flags1 & 16) != 0 ? thinChain(p, v_g0.xy, v_g0.zw) : thinLine(p, v_g0.xy, v_g0.zw, (flags1 & 32) != 0))) discard;
    wantOutline = false;
  } else if (type == T_CAPSULE) {
    float rl;
    d = sdCapsule(pb, v_g0.xy, v_g0.zw, v_g1.x, v_g1.y, g, rl);
    R = rl;
    if (d > SLACK) {
      if (!(assist && ((flags1 & 16) != 0 ? thinChain(p, v_g0.xy, v_g0.zw) : thinLine(p, v_g0.xy, v_g0.zw, false)))) discard;
      d = 0.0; g = vec2(0.0); edge = true;
    } else if (wantOutline) {
      edge = capsuleD(pb + vec2(1.0, 0.0)) > SLACK || capsuleD(pb - vec2(1.0, 0.0)) > SLACK
          || capsuleD(pb + vec2(0.0, 1.0)) > SLACK || capsuleD(pb - vec2(0.0, 1.0)) > SLACK;
    }
  } else if (type == T_CIRCLE) {
    vec2 q = p - v_g0.xy;
    float r = v_g0.z, r2 = r * r;
    float l2 = dot(q, q);
    if (l2 > r2) discard;
    float l = sqrt(l2);
    d = l - r;
    g = l > 1e-5 ? q / l : vec2(0.0);
    R = r;
    vec2 qa = abs(q) + 1.0;   // the farther of the two neighbours on each axis
    edge = qa.x * qa.x + q.y * q.y > r2 || q.x * q.x + qa.y * qa.y > r2;
  } else if (type == T_ELLIPSE) {
    vec2 ax = v_g1.xy, ay = vec2(-v_g1.y, v_g1.x);
    vec2 q = p - v_g0.xy;
    vec2 ql = vec2(dot(q, ax), dot(q, ay));
    vec2 r = v_g0.zw;
    float f = ellipseF(ql, r);
    if (f > 1.0) discard;
    float k1 = sqrt(f);
    vec2 gq = ql / (r * r);
    float k2 = length(gq);
    d = k2 > 1e-6 ? k1 * (k1 - 1.0) / k2 : -min(r.x, r.y);
    vec2 gl = k2 > 1e-6 ? gq / k2 : vec2(0.0);
    g = ax * gl.x + ay * gl.y;
    R = min(r.x, r.y);
    if (shade == 1) { d = (k1 - 1.0) * R; }   // dome from the implicit function: smooth on any aspect
    // neighbours along world x / y expressed in the ellipse frame
    vec2 ex = vec2(ax.x, ay.x), ey = vec2(ax.y, ay.y);
    edge = ellipseF(ql + ex, r) > 1.0 || ellipseF(ql - ex, r) > 1.0
        || ellipseF(ql + ey, r) > 1.0 || ellipseF(ql - ey, r) > 1.0;
  } else {
    // convex polygon: 3 or 4 half-planes; flags1 bits 0..3 mark edges that are real silhouette
    // edges (fan-internal edges do not outline or bevel)
    vec2 V[4] = vec2[4](v_g0.xy, v_g0.zw, v_g1.xy, v_g1.zw);
    int n = type == T_TRI ? 3 : 4;
    float dmax = -1e9, dext = -1e9, band = -1e9;
    for (int i = 0; i < 4; i++) {
      if (i >= n) break;
      vec2 va = V[i];
      vec2 vb = V[i + 1 == n ? 0 : i + 1];
      vec2 e = vb - va;
      float l = length(e);
      if (l < 1e-6) continue;
      vec2 nn = vec2(e.y, -e.x) / l;
      float di = dot(pb - va, nn);
      dmax = max(dmax, di);
      if (((flags1 >> i) & 1) != 0) {
        if (di > dext) { dext = di; g = nn; }
        band = max(band, di + max(abs(nn.x), abs(nn.y)));
      }
    }
    if (dmax > SLACK) discard;
    d = min(dext, 0.0);
    edge = band > SLACK;
  }

  vec3 col = v_color.rgb;
  float emis = float(v_style.y);
  if (wantOutline && edge) { col = v_outline; emis = 0.0; }

  vec2 nrm = vec2(0.0);
  if (shade == 1) nrm = g * clamp(1.0 + d / max(R, 0.5), 0.0, 1.0);
  else if (shade == 2) nrm = g * clamp(1.0 + d / min(max(R, 0.5), BEVEL_W), 0.0, 1.0);

  float z = float(v_style.x) / 255.0;
  o_albedo = vec4(col, v_color.a);
  o_aux = vec4(z, emis / 255.0, (nrm * 127.0 + 128.0) / 255.0);
  o_mat = vec4(v_mat, 0.0, 0.0, 0.0);
  gl_FragDepth = z;
}
`;var Ne=C(ht.ACTOR),Pt=12,qe=Pt*4,Ge=64<<16;var Pe=16<<24,Xe=32<<24;var xt=t=>t===!0?255:t<0?0:t>255?255:t|0;var He=new Float64Array(2);var Xt=t=>t.emisGI!==void 0?t.emisGI===null||t.emisGI===!1||t.emisGI<0?-1:t.emisGI>255?255:t.emisGI|0:t.noGI!==void 0?t.noGI?0:-1:-2,Ht=1,Vt=2,$t=4,Zt=8,Yt=16,jt=32,Kt=64;function mt(t){let e={...t},r=0;t.z!==void 0&&(r|=Ht,e._zb=C(t.z)),t.occ!==void 0&&(r|=Vt,e._occ=xt(t.occ)),t.emis!==void 0&&(r|=$t,e._emis=xt(t.emis)),t.shade!==void 0&&(r|=Zt,e._shade=t.shade==="round"?1:t.shade==="bevel"?2:0),t.outline!==void 0&&(r|=Yt,e._outline=t.outline===null||t.outline===!1||t.outline<0?-1:t.outline|0);let n=Xt(t);return n!==-2&&(r|=jt,e._egi=n),t.mat!==void 0&&(r|=Kt,e._mat=dt(t.mat)),e._m=r,Object.freeze(e)}var Qe=Math.PI*2;var Je=new Float32Array(2),We=Object.freeze(["wind","wave","ripple","noise","pulse","disturb"]);var Qt=Math.PI*2,yt=new Float32Array(2);function Jt(t,e,r,n=0){if(!(n>0))return .8*Math.sin(t*e+r)+.2*Math.sin(.41*t*e+2.3*r);let i=Qt/n,s=Math.max(1,Math.round(e/i)),a=t-Math.floor(t/n)*n;return .8*Math.sin(a*s*i+r)+.2*Math.sin(a*Math.max(1,Math.round(.41*s))*i+2.3*r)}function Wt(t={}){let e=ft(t),r=(t.loop??0)>0?+t.loop:0;if(e.loopT=r,r>0){let n=120/(t.scale??120*I()),i=D(t.seed??7,119,3)*1024,s=Z(2.1/(t.speed??.35),r),a=(o,l,c)=>{let f=e.time-Math.floor(e.time/r)*r,u=(o+l*.5)*n+i;c[0]=e.baseX+e.gust*Y(u,f,s),c[1]=e.baseY+e.gust*.25*Y(u+211,f,s)};e.sample=a,e.at=(o,l)=>{a(o,l,yt);let c=Math.abs(e.baseX)+Math.abs(e.gust);return c>0?Math.min(1.5,Math.max(-1.5,yt[0]/c)):0},e.puff=()=>{}}return e}var hn=mt({});var dn=Math.PI*2,vt=t=>t<0?0:t>1?1:t,G=t=>t*t*(3-2*t),te=()=>({elev:0,vel:0,fan:.5,bob:0,down:1});function ee(t,e,r=1.05,n=-.95,i=.45){let s=e-Math.floor(e),a=i<.1?.1:i>.9?.9:i;if(s<a){let o=s/a;t.elev=r+(n-r)*G(o),t.vel=-4*o*(1-o),t.fan=.3+.7*G(vt(o/.25)),t.bob=Math.sin(Math.PI*o),t.down=1}else{let o=(s-a)/(1-a);t.elev=n+(r-n)*G(o),t.vel=4*o*(1-o),t.fan=.3+.7*(1-G(vt(o/.35))),t.bob=-.6*Math.sin(Math.PI*o),t.down=0}return t}function ne(t=1024){return{x:new Float64Array(t),y:new Float64Array(t),s:new Float64Array(t),n:0,len:0}}function At(t,e,r){if(t.n>=t.x.length)throw new Error("flight path: out of points (createFlightPath(max) with a larger max)");t.x[t.n]=e,t.y[t.n]=r,t.n++}function re(t,e,r){return t.n=0,t.len=0,At(t,e,r),t}function ie(t,e,r,n,i,s=24){let a=t.x[t.n-1],o=t.y[t.n-1];for(let l=1;l<=s;l++){let c=l/s,f=(1-c)*(1-c),u=2*c*(1-c),x=c*c;At(t,f*a+u*e+x*n,f*o+u*r+x*i)}return t}function se(t){t.s[0]=0;for(let e=1;e<t.n;e++)t.s[e]=t.s[e-1]+Math.hypot(t.x[e]-t.x[e-1],t.y[e]-t.y[e-1]);return t.len=t.s[t.n-1],t.len}var Mt=()=>({x:0,y:0,tx:1,ty:0,curv:0});function ae(t,e,r){let n=e.n;if(n<2)return t.x=e.x[0],t.y=e.y[0],t.tx=1,t.ty=0,t.curv=0,t;r=r<0?0:r>e.len?e.len:r;let i=0,s=n-1;for(;s-i>1;){let g=i+s>>1;e.s[g]<r?i=g:s=g}let a=e.s[s]-e.s[i],o=a>1e-9?(r-e.s[i])/a:0;t.x=e.x[i]+(e.x[s]-e.x[i])*o,t.y=e.y[i]+(e.y[s]-e.y[i])*o;let l=i>2?i-2:0,c=s+2<n?s+2:n-1,f=e.x[c]-e.x[l],u=e.y[c]-e.y[l],x=Math.hypot(f,u)||1;f/=x,u/=x,t.tx=f,t.ty=u;let y=e.x[i]-e.x[l],m=e.y[i]-e.y[l],b=e.x[c]-e.x[i],E=e.y[c]-e.y[i],p=Math.hypot(y,m),v=Math.hypot(b,E);return t.curv=p>1e-6&&v>1e-6?2*(y*E-m*b)/(p*v*(p+v)):0,t}var xn=Mt();export{Tt as FULLSCREEN_VS,V as UiBatch,Ft as bindScreen,te as createFlap,ne as createFlightPath,Mt as createPathSample,Dt as createPendulum,U as createProgram,Wt as createWind,It as drawFullscreen,ee as flapAt,ae as flightAt,D as hash2,lt as makeRng,ie as pathCurve,se as pathEnd,re as pathMove,Ct as pendulumAttach,Bt as pendulumStep,Jt as swing};
